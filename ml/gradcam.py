"""MungMood - Grad-CAM for the trained PyTorch model (run in Colab, where torch is installed).

Usage (Colab):
    python gradcam.py --checkpoint best.pt --arch mobilenet_v3_large \
        --test <test parquet> --meta splits/test_meta.csv --pred results/predictions.csv --out results/

Checkpoint format (agree with the training side):
    torch.save(model.state_dict(), "best.pt")  for a torchvision model whose last layer outputs 4 classes:
      mobilenet_v3_large: model.classifier[3] = nn.Linear(1280, 4)
      resnet18:           model.fc            = nn.Linear(512, 4)
    A dict holding the weights under "model_state_dict" or "state_dict" also works.

Output: gradcam.png, rows:
    1-4  one row per class (sad, angry, relaxed, happy): 3 correct + 3 wrong predictions
    5    rotated test images (black corners): does the model look at the corners?
    6    sad test images, to check whether the model looks at cage/fence backgrounds
Each tile: image with the heat map of the predicted class, title "true / pred conf".
"""
import argparse, io, os, random

import numpy as np
import pandas as pd
from PIL import Image

CLASSES = ["sad", "angry", "relaxed", "happy"]
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def preprocess(img):
    """Same as evaluate.py / the browser: shorter side 256 -> center crop 224 -> ImageNet normalisation."""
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
    x = (np.asarray(img, dtype=np.float32) / 255.0 - MEAN) / STD
    return img, x.transpose(2, 0, 1)


def build(arch):
    import torch.nn as nn
    import torchvision
    if arch == "mobilenet_v3_large":
        m = torchvision.models.mobilenet_v3_large(weights=None)
        m.classifier[3] = nn.Linear(m.classifier[3].in_features, 4)
        target = m.features[-1]
    elif arch == "resnet18":
        m = torchvision.models.resnet18(weights=None)
        m.fc = nn.Linear(m.fc.in_features, 4)
        target = m.layer4[-1]
    else:
        raise SystemExit("arch must be mobilenet_v3_large or resnet18")
    return m, target


def load_weights(model, path):
    import torch
    sd = torch.load(path, map_location="cpu")
    if isinstance(sd, dict):
        sd = sd.get("model_state_dict", sd.get("state_dict", sd))
    sd = {k.removeprefix("module."): v for k, v in sd.items()}
    model.load_state_dict(sd)


def gradcam(model, target, x):
    """Returns (cam 224x224 in [0,1], predicted class, confidence)."""
    import torch
    import torch.nn.functional as F
    acts, grads = {}, {}
    h1 = target.register_forward_hook(lambda m, i, o: acts.__setitem__("a", o))
    h2 = target.register_full_backward_hook(lambda m, gi, go: grads.__setitem__("g", go[0]))
    try:
        t = torch.from_numpy(x[None]).requires_grad_(True)
        logits = model(t)
        prob = logits.softmax(1)[0]
        c = int(prob.argmax())
        model.zero_grad()
        logits[0, c].backward()
        w = grads["g"].mean(dim=(2, 3), keepdim=True)
        cam = F.relu((w * acts["a"]).sum(1, keepdim=True))
        cam = F.interpolate(cam, size=(224, 224), mode="bilinear", align_corners=False)[0, 0]
        cam = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)
        return cam.detach().numpy(), c, float(prob[c])
    finally:
        h1.remove(); h2.remove()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--checkpoint", required=True)
    ap.add_argument("--arch", default="mobilenet_v3_large")
    ap.add_argument("--test", required=True)
    ap.add_argument("--meta", required=True)
    ap.add_argument("--pred", help="predictions.csv from evaluate.py (to pick correct / wrong examples)")
    ap.add_argument("--out", default="results")
    ap.add_argument("--seed", type=int, default=0)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    rng = random.Random(a.seed)

    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt

    model, target = build(a.arch)
    load_weights(model, a.checkpoint)
    model.eval()

    test = pd.read_parquet(a.test)
    meta = pd.read_csv(a.meta)
    pred = pd.read_csv(a.pred) if a.pred else None

    rows, names = [], []
    for c in range(4):
        idx = list(meta.idx[meta.label == c])
        if pred is not None:
            p = pred.set_index("idx")
            right = [i for i in idx if p.loc[i, "pred"] == c]
            wrong = [i for i in idx if p.loc[i, "pred"] != c]
            pick = rng.sample(right, min(3, len(right))) + rng.sample(wrong, min(3, len(wrong)))
        else:
            pick = rng.sample(idx, 6)
        rows.append(pick); names.append(f"{CLASSES[c]}: 3 right + 3 wrong" if pred is not None else CLASSES[c])
    rot = list(meta.idx[meta.rotated])
    rows.append(rng.sample(rot, min(6, len(rot)))); names.append("rotated (black corners)")
    sad = list(meta.idx[(meta.label == 0) & (~meta.rotated)])
    rows.append(rng.sample(sad, 6)); names.append("sad, not rotated (cages?)")

    cols = max(len(r) for r in rows)
    fig, axes = plt.subplots(len(rows), cols, figsize=(cols * 2.3, len(rows) * 2.6))
    for ax in np.ravel(axes):
        ax.axis("off")
    for r, (pick, name) in enumerate(zip(rows, names)):
        for k, i in enumerate(pick):
            img, x = preprocess(Image.open(io.BytesIO(test.image[i]["bytes"])))
            cam, c, conf = gradcam(model, target, x.astype(np.float32))
            ax = axes[r][k]
            ax.imshow(img); ax.imshow(cam, cmap="jet", alpha=0.45)
            ax.set_title(f"{CLASSES[int(meta.label[i])]} / {CLASSES[c]} {conf:.2f}", fontsize=8)
        axes[r][0].text(-0.1, 0.5, name, transform=axes[r][0].transAxes, rotation=90, ha="right", va="center", fontsize=9)
    plt.suptitle("Grad-CAM (title: true / predicted confidence)", fontsize=11)
    plt.tight_layout(); plt.savefig(os.path.join(a.out, "gradcam.png"), dpi=110)
    print("saved", os.path.join(a.out, "gradcam.png"))


if __name__ == "__main__":
    main()
