"""MungMood - test evaluation of the exported ONNX model (Data & Evaluation).

Usage:
    python evaluate.py --onnx mungmood.onnx --test <test parquet> --meta splits/test_meta.csv --out results/

Evaluates the same .onnx file the website will load, with the browser's preprocessing (report Table 5):
    RGB -> resize shorter side to 256 px -> center crop 224x224 -> [0,1] -> ImageNet mean/std -> NCHW float32
Model output: logits [N, 4] in label order [sad, angry, relaxed, happy] (= parquet label 0..3).

Outputs (in --out):
    metrics.json              accuracy, macro-F1, per-class precision/recall/F1 on
                              all 800 test images and on the 692 non-rotated ones; low-confidence rate
    predictions.csv           idx, true/pred label, confidence, rotated, 4 probabilities
    confusion_matrix.png      counts for all test images and for non-rotated test images
    misclassified.png         up to 24 wrong predictions with true/pred labels
    parity_10.csv             probabilities for 10 fixed test images (for the browser parity check < 0.01)
"""
import argparse, io, json, os

import numpy as np
import pandas as pd
from PIL import Image
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_recall_fscore_support

CLASSES = ["sad", "angry", "relaxed", "happy"]          # label 0..3, same as the parquet and the ONNX output
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
LOW_CONF = 0.5                                          # service shows "Not sure" below this
PARITY_IDX = [0, 100, 200, 300, 400, 500, 600, 700, 750, 799]  # fixed images for the JS vs Python check


def preprocess(img: Image.Image) -> np.ndarray:
    img = img.convert("RGB")
    w, h = img.size
    # same arithmetic as torchvision Resize(256) + CenterCrop(224): long side is floored, crop offset rounded
    if w <= h:
        nw, nh = 256, int(256 * h / w)
    else:
        nw, nh = int(256 * w / h), 256
    img = img.resize((nw, nh), Image.BILINEAR)
    left, top = int(round((nw - 224) / 2.0)), int(round((nh - 224) / 2.0))
    img = img.crop((left, top, left + 224, top + 224))
    x = np.asarray(img, dtype=np.float32) / 255.0
    x = (x - MEAN) / STD
    return x.transpose(2, 0, 1)                         # HWC -> CHW


def softmax(z):
    z = z - z.max(axis=1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=1, keepdims=True)


def metrics(y, p):
    pr, rc, f1, n = precision_recall_fscore_support(y, p, labels=range(4), zero_division=0)
    return {
        "n": int(len(y)),
        "accuracy": round(float(accuracy_score(y, p)), 4),
        "macro_f1": round(float(f1_score(y, p, average="macro", labels=range(4), zero_division=0)), 4),
        "per_class": {c: {"precision": round(float(pr[i]), 4), "recall": round(float(rc[i]), 4),
                          "f1": round(float(f1[i]), 4), "support": int(n[i])} for i, c in enumerate(CLASSES)},
    }


def plot_cms(cms, titles, path):
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    fig, axes = plt.subplots(1, len(cms), figsize=(5.2 * len(cms), 4.6))
    for ax, cm, t in zip(np.atleast_1d(axes), cms, titles):
        ax.imshow(cm, cmap="Oranges")
        ax.set_xticks(range(4)); ax.set_xticklabels(CLASSES); ax.set_yticks(range(4)); ax.set_yticklabels(CLASSES)
        ax.set_xlabel("predicted"); ax.set_ylabel("true"); ax.set_title(t)
        for i in range(4):
            for j in range(4):
                ax.text(j, i, int(cm[i, j]), ha="center", va="center",
                        color="white" if cm[i, j] > cm.max() * 0.6 else "black", fontsize=12)
    plt.tight_layout(); plt.savefig(path, dpi=130); plt.close(fig)


def plot_wrong(df, images, path, k=24):
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    wrong = df[df.true != df.pred].sort_values("confidence", ascending=False).head(k)
    if wrong.empty:
        return
    cols = 6; rows = int(np.ceil(len(wrong) / cols))
    fig, axes = plt.subplots(rows, cols, figsize=(cols * 2.2, rows * 2.5))
    for ax in np.ravel(axes):
        ax.axis("off")
    for ax, r in zip(np.ravel(axes), wrong.itertuples()):
        ax.imshow(images[r.idx]); ax.set_title(f"true {CLASSES[r.true]}\npred {CLASSES[r.pred]} {r.confidence:.2f}", fontsize=8)
    plt.tight_layout(); plt.savefig(path, dpi=110); plt.close(fig)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--onnx", required=True)
    ap.add_argument("--test", required=True)
    ap.add_argument("--meta", required=True)
    ap.add_argument("--out", default="results")
    ap.add_argument("--batch", type=int, default=32)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    import onnxruntime as ort
    sess = ort.InferenceSession(a.onnx, providers=["CPUExecutionProvider"])
    inp = sess.get_inputs()[0]
    out_shape = sess.get_outputs()[0].shape
    print(f"model input {inp.name} {inp.shape} {inp.type}, output {out_shape}")

    test = pd.read_parquet(a.test)
    meta = pd.read_csv(a.meta).set_index("idx")
    images = [Image.open(io.BytesIO(b["bytes"])).convert("RGB") for b in test["image"]]
    y = test["label"].to_numpy()

    x_all = np.stack([preprocess(im) for im in images]).astype(np.float32)
    fixed_batch = isinstance(inp.shape[0], int)          # exported with batch fixed to 1?
    step = 1 if fixed_batch else a.batch
    logits = np.concatenate([sess.run(None, {inp.name: x_all[i:i + step]})[0] for i in range(0, len(x_all), step)])
    if logits.shape[1] != 4:
        raise SystemExit(f"expected 4 outputs, got {logits.shape}")
    probs = softmax(logits)
    pred = probs.argmax(1)
    conf = probs.max(1)
    rotated = meta.loc[range(len(test)), "rotated"].to_numpy().astype(bool)

    df = pd.DataFrame({"idx": range(len(test)), "true": y, "pred": pred, "confidence": conf.round(4), "rotated": rotated,
                       **{f"p_{c}": probs[:, i].round(6) for i, c in enumerate(CLASSES)}})
    df.to_csv(os.path.join(a.out, "predictions.csv"), index=False)
    df.loc[PARITY_IDX, ["idx", *[f"p_{c}" for c in CLASSES]]].to_csv(os.path.join(a.out, "parity_10.csv"), index=False)

    keep = ~rotated
    result = {
        "model": os.path.basename(a.onnx),
        "all_test": metrics(y, pred),
        "non_rotated_test": metrics(y[keep], pred[keep]),
        "rotated_only_test": metrics(y[rotated], pred[rotated]) if rotated.any() else None,
        "low_confidence_rate": round(float((conf < LOW_CONF).mean()), 4),
        "accuracy_when_confident": round(float((pred[conf >= LOW_CONF] == y[conf >= LOW_CONF]).mean()), 4)
        if (conf >= LOW_CONF).any() else None,
        "target_macro_f1": 0.65,
    }
    result["meets_target"] = result["all_test"]["macro_f1"] >= 0.65
    with open(os.path.join(a.out, "metrics.json"), "w") as f:
        json.dump(result, f, indent=2)

    cm_all = confusion_matrix(y, pred, labels=range(4))
    cm_nr = confusion_matrix(y[keep], pred[keep], labels=range(4))
    plot_cms([cm_all, cm_nr], [f"all test (n={len(y)})", f"non-rotated test (n={keep.sum()})"],
             os.path.join(a.out, "confusion_matrix.png"))
    plot_wrong(df, images, os.path.join(a.out, "misclassified.png"))

    print(json.dumps({k: result[k] for k in ("all_test", "non_rotated_test", "low_confidence_rate", "meets_target")}, indent=2))


if __name__ == "__main__":
    main()
