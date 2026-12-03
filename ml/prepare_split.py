"""MungMood - data cleaning and train/val split (Data & Evaluation).

Usage:
    python prepare_split.py --train <train parquet> --test <test parquet> --out splits/

Outputs (in --out):
    train_val_split.csv  one row per image of the original train parquet:
                         idx, label, emotion, split (train / val / removed), reason, group, rotated, width, height
    test_meta.csv        one row per test image: idx, label, emotion, rotated, has_copy_in_train
    split_summary.json   counts per split and class, and the settings used

What it does:
    1. Removes from the training pool:
       - images with a side under 128 px,
       - exact duplicates (same bytes) inside train (the first copy is kept),
       - exact duplicates of a test image,
       - rotated copies whose original is in test, and originals whose rotated copy is in test
         (otherwise the test score is inflated by near-copies seen in training).
    2. Groups each rotated copy with its original, so a pair never ends up split between train and val.
    3. Splits the rest 85:15 into train / val, stratified by class, keeping groups together.
The 800 test images are never changed.
"""
import argparse, hashlib, io, json, os, random
from collections import defaultdict

import numpy as np
import pandas as pd
from PIL import Image

SEED = 42
VAL_RATIO = 0.15
MIN_SIDE = 128
MATCH_THRESHOLD = 0.90   # rotated copy <-> original similarity; true pairs score >= 0.95, others <= 0.86
ANGLES = range(-45, 46, 3)


def gray(b):
    return Image.open(io.BytesIO(b)).convert("L")


def is_rotated(g):
    """Rotated copies have black-filled corners."""
    a = np.asarray(g.resize((64, 64)))
    corners = [a[:3, :3], a[:3, -3:], a[-3:, :3], a[-3:, -3:]]
    return sum(c.mean() < 8 for c in corners) >= 3


def center_feat(g):
    """Center 50% crop -> 16x16, zero-mean, unit-norm vector (cosine similarity = dot product)."""
    w, h = g.size
    c = g.crop((w * 0.25, h * 0.25, w * 0.75, h * 0.75)).resize((16, 16), Image.BILINEAR)
    v = np.asarray(c, dtype=np.float32).ravel()
    v -= v.mean()
    return v / (np.linalg.norm(v) + 1e-6)


def load(path, split):
    df = pd.read_parquet(path)
    rows = []
    for i, (im, lab, emo) in enumerate(zip(df["image"], df["label"], df["emotion"])):
        b = im["bytes"]
        g = gray(b)
        rows.append(dict(split0=split, idx=i, label=int(lab), emotion=emo, md5=hashlib.md5(b).hexdigest(),
                         width=g.size[0], height=g.size[1], rotated=is_rotated(g), img=g))
    return rows


def match_rotated(rows):
    """For each rotated image, find its non-rotated original (if any) by undoing the rotation."""
    originals = [r for r in rows if not r["rotated"]]
    F = np.stack([center_feat(r["img"]) for r in originals])
    pairs = []
    for r in rows:
        if not r["rotated"]:
            continue
        best = (-1.0, None)
        for ang in ANGLES:
            s = F @ center_feat(r["img"].rotate(-ang, resample=Image.BILINEAR))
            j = int(s.argmax())
            if s[j] > best[0]:
                best = (float(s[j]), j)
        if best[0] >= MATCH_THRESHOLD:
            pairs.append((r, originals[best[1]], best[0]))
    return pairs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--train", required=True)
    ap.add_argument("--test", required=True)
    ap.add_argument("--out", default="splits")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    train, test = load(a.train, "train"), load(a.test, "test")
    reason = {}  # train idx -> removal reason

    # 1a. tiny images
    for r in train:
        if min(r["width"], r["height"]) < MIN_SIDE:
            reason[r["idx"]] = "tiny_under_128px"
    # 1b. exact duplicates inside train, and of test images
    test_md5 = {r["md5"] for r in test}
    seen = set()
    for r in train:
        if r["md5"] in test_md5:
            reason.setdefault(r["idx"], "exact_duplicate_of_test")
        elif r["md5"] in seen:
            reason.setdefault(r["idx"], "exact_duplicate_in_train")
        seen.add(r["md5"])

    # 1c / 2. rotated copies
    pairs = match_rotated(train + test)
    parent = {r["idx"]: r["idx"] for r in train}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    test_copy_in_train = set()
    for rot, orig, _ in pairs:
        s1, s2 = rot["split0"], orig["split0"]
        if s1 == "train" and s2 == "train":
            parent[find(rot["idx"])] = find(orig["idx"])
        elif s1 == "train" and s2 == "test":
            reason.setdefault(rot["idx"], "rotated_copy_of_test_image")
            test_copy_in_train.add(orig["idx"])
        elif s1 == "test" and s2 == "train":
            reason.setdefault(orig["idx"], "original_of_test_rotated_copy")
            test_copy_in_train.add(rot["idx"])

    # 3. stratified group split of what is left
    groups = defaultdict(list)
    for r in train:
        if r["idx"] not in reason:
            groups[find(r["idx"])].append(r)
    rng = random.Random(SEED)
    by_class = defaultdict(list)
    for gid, members in groups.items():
        by_class[members[0]["emotion"]].append(gid)
    split = {}
    for emo, gids in sorted(by_class.items()):
        rng.shuffle(gids)
        total = sum(len(groups[g]) for g in gids)
        target, n_val = round(total * VAL_RATIO), 0
        for g in gids:
            to_val = n_val < target and n_val + len(groups[g]) <= target + 1
            for r in groups[g]:
                split[r["idx"]] = "val" if to_val else "train"
            if to_val:
                n_val += len(groups[g])

    tv = pd.DataFrame([dict(idx=r["idx"], label=r["label"], emotion=r["emotion"],
                            split=("removed" if r["idx"] in reason else split[r["idx"]]),
                            reason=reason.get(r["idx"], ""), group=find(r["idx"]),
                            rotated=r["rotated"], width=r["width"], height=r["height"]) for r in train])
    te = pd.DataFrame([dict(idx=r["idx"], label=r["label"], emotion=r["emotion"], rotated=r["rotated"],
                            has_copy_in_train=r["idx"] in test_copy_in_train) for r in test])
    tv.to_csv(os.path.join(a.out, "train_val_split.csv"), index=False)
    te.to_csv(os.path.join(a.out, "test_meta.csv"), index=False)

    summary = {
        "settings": dict(seed=SEED, val_ratio=VAL_RATIO, min_side=MIN_SIDE, match_threshold=MATCH_THRESHOLD),
        "counts": tv["split"].value_counts().to_dict(),
        "per_class": {k: v for k, v in tv.groupby(["split", "emotion"]).size().unstack(fill_value=0).to_dict("index").items()},
        "removed_by_reason": tv.loc[tv.split == "removed", "reason"].value_counts().to_dict(),
        "rotated_pairs_found": len(pairs),
        "test": {"total": len(te), "rotated": int(te.rotated.sum()),
                 "with_copy_in_train_before_cleaning": int(te.has_copy_in_train.sum()),
                 "per_class_rotated": te[te.rotated].emotion.value_counts().to_dict()},
    }
    with open(os.path.join(a.out, "split_summary.json"), "w") as f:
        json.dump(summary, f, indent=2, ensure_ascii=False)
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
