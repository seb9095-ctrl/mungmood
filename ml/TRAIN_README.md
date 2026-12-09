# MungMood 학습과 ONNX 변환 (Model Training & Export)

담당: 강지형. 이명원 님의 split(`splits/`)으로 모델을 학습하고, 웹에서 돌릴 ONNX 파일을 만듭니다.

| 파일 | 내용 |
|---|---|
| `mungmood_train.ipynb` | Colab 학습 notebook: data 로드 → 두 모델 학습 → 모델 선택 → test 예측 → ONNX/INT8 변환 → parity 이미지 |
| `export_onnx.py` | 학습된 checkpoint만으로 ONNX(FP32)와 INT8을 다시 만드는 script |

## 1. 학습 (Google Colab, T4 GPU, 약 20–30분)

1. Colab에서 `mungmood_train.ipynb` 열기 → 런타임 유형 **T4 GPU**
2. 왼쪽 파일 패널에 `mungmood_split.zip` 업로드 (`splits/` 폴더를 zip으로 묶은 것)
3. **런타임 → 모두 실행**. 원본 parquet은 Hugging Face(`Dewa/Dog_Emotion_Dataset_v2`)에서 자동으로 받습니다.

| 설정 | 값 |
|---|---|
| 후보 모델 | ImageNet pretrained MobileNetV3-Large, ResNet18 (마지막 층만 4개 출력으로 교체) |
| Augmentation | RandomResizedCrop(224, 0.6–1.0), 좌우 반전, ColorJitter(0.2), 모든 class에 회전 ±20° |
| Stage 1 | backbone 고정, head만 5 epochs, AdamW lr 1e-3 |
| Stage 2 | 전체 층, 최대 25 epochs, lr 1e-4 cosine, early stopping (val macro-F1, patience 5) |
| 기타 | batch 32, weight decay 1e-4, label smoothing 0.1, seed 42 |
| 모델 선택 | val macro-F1 기준. ResNet18이 0.03 넘게 높을 때만 ResNet18 (test는 선택에 쓰지 않음) |

## 2. ONNX 변환만 다시 할 때

```bash
pip install torch torchvision onnx onnxruntime onnxscript
python export_onnx.py --ckpt best_resnet18.pt --arch resnet18 --out out/
```

- 입력 `input`: float32 `[1, 3, 224, 224]`, 출력 `logits`: float32 `[1, 4]`, 순서 `[sad, angry, relaxed, happy]`, softmax 없음
- 웹 배포 파일(`public/models/mungmood.onnx`)은 Colab에서 만든 INT8 파일입니다. 이 script로 다시 만들면 ONNX Runtime 버전 차이로 logit이 0.01 정도 달라질 수 있습니다.

## 3. 결과 (seed 42)

| | MobileNetV3-Large | ResNet18 (선택) |
|---|---|---|
| Val macro-F1 | 0.811 (epoch 17) | 0.856 (epoch 18) |
| Test accuracy | 0.807 | 0.841 |
| Test macro-F1 | 0.809 | 0.841 |
| Test macro-F1, 회전 사진 제외 (692장) | 0.793 | 0.835 |

| ResNet18 export | FP32 | INT8 (배포) |
|---|---|---|
| 파일 크기 | 44.7 MB | 11.2 MB |
| Test accuracy | 0.841 | 0.848 |
| onnxruntime-web(WASM) parity, test 10장 | | 10/10 같은 예측, 확률 차이 최대 5.6e-7 |

자세한 평가(혼동 행렬, Grad-CAM)는 `EVAL_README.md`와 `results/`를 보세요.
