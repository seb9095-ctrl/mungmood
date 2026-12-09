"""Export a trained MungMood checkpoint to ONNX (FP32) and INT8.

Usage:
    python export_onnx.py --ckpt best_resnet18.pt --arch resnet18 --out out/

Writes:
    out/mungmood_fp32.onnx   FP32, opset 17
    out/mungmood_int8.onnx   INT8 dynamic quantization (the file deployed as public/models/mungmood.onnx)

Interface (same as MODEL_SPEC.md section 5):
    input  'input'  float32 [1, 3, 224, 224], ImageNet-normalized RGB
    output 'logits' float32 [1, 4], order [sad, angry, relaxed, happy], no softmax
"""
import argparse
import os

import numpy as np
import onnx
import onnxruntime as ort
import torch
import torch.nn as nn
import torchvision
from onnxruntime.quantization import QuantType, quantize_dynamic


def build_model(arch):
    M = torchvision.models
    if arch == "mobilenet_v3_large":
        m = M.mobilenet_v3_large(weights=None)
        m.classifier[3] = nn.Linear(m.classifier[3].in_features, 4)
    elif arch == "resnet18":
        m = M.resnet18(weights=None)
        m.fc = nn.Linear(m.fc.in_features, 4)
    else:
        raise ValueError(f"unknown arch: {arch}")
    return m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ckpt", required=True, help="state_dict saved by mungmood_train.ipynb (best_<arch>.pt)")
    ap.add_argument("--arch", default="resnet18", choices=["resnet18", "mobilenet_v3_large"])
    ap.add_argument("--out", default="out")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    model = build_model(args.arch)
    model.load_state_dict(torch.load(args.ckpt, map_location="cpu"))
    model.eval()

    fp32 = os.path.join(args.out, "mungmood_fp32.onnx")
    int8 = os.path.join(args.out, "mungmood_int8.onnx")
    torch.onnx.export(model, torch.randn(1, 3, 224, 224), fp32, input_names=["input"],
                      output_names=["logits"], opset_version=17, dynamo=False)
    onnx.checker.check_model(onnx.load(fp32))
    quantize_dynamic(fp32, int8, weight_type=QuantType.QUInt8)

    # check: PyTorch vs ONNX on random inputs
    torch.manual_seed(0)
    x = torch.randn(4, 1, 3, 224, 224)
    with torch.no_grad():
        ref = np.concatenate([model(xi).numpy() for xi in x])
    for path in (fp32, int8):
        s = ort.InferenceSession(path, providers=["CPUExecutionProvider"])
        out = np.concatenate([s.run(["logits"], {"input": xi.numpy()})[0] for xi in x])
        print(f"{os.path.basename(path):22s} {os.path.getsize(path) / 1e6:5.1f} MB | "
              f"max |logit diff| vs PyTorch {np.abs(out - ref).max():.2e} | "
              f"same argmax {int((out.argmax(1) == ref.argmax(1)).sum())}/{len(ref)}")


if __name__ == "__main__":
    main()
