# MungMood 평가 (Data & Evaluation)

학습이 끝나면 강지형 님에게 아래 두 파일을 받아 평가합니다.

| 받을 것 | 쓰는 곳 |
|---|---|
| `mungmood.onnx` (웹에 올릴 그 파일) | `evaluate.py`: 점수, 혼동 행렬, 오답 모음 |
| 최종 checkpoint `best.pt` | `gradcam.py`: 모델이 사진의 어디를 보는지 |

## 강지형 님과 미리 맞출 것

1. **ONNX 입출력:** 입력 float32 `[N 또는 1, 3, 224, 224]`, 출력 logits `[*, 4]`. softmax를 넣지 않은 logits.
2. **출력 순서:** `[sad, angry, relaxed, happy]` = parquet의 label 0, 1, 2, 3 순서 그대로.
3. **전처리:** 짧은 변 256 px로 리사이즈 → 가운데 224×224 자르기 → [0,1] → ImageNet 평균/표준편차. 학습 때 검증/테스트 변환이 이와 같아야 합니다.
4. **checkpoint:** `torch.save(model.state_dict(), "best.pt")`. torchvision 모델에서 마지막 층만 4개 출력으로 바꾼 것.
   - MobileNetV3-Large: `model.classifier[3] = nn.Linear(1280, 4)`
   - ResNet18: `model.fc = nn.Linear(512, 4)`
5. **test는 학습과 모델 선택에 쓰지 않기.** 모델 선택과 조기 종료는 val(467장)로만 합니다.

## 1. 점수 계산 (노트북이나 Colab, PyTorch 없어도 됨)

```bash
pip install onnxruntime pandas pyarrow pillow scikit-learn matplotlib
python evaluate.py --onnx mungmood.onnx \
  --test test-00000-of-00001-5f765590d84050c7.parquet \
  --meta splits/test_meta.csv --out results
```

결과 (`results/`):
- `metrics.json`: 전체 test 800장과 회전 사진을 뺀 692장의 accuracy, macro-F1, 클래스별 precision / recall / F1. 목표 macro-F1 0.65 달성 여부(`meets_target`). 확신도 50% 미만 비율 (서비스에서 "잘 모르겠어요"가 나오는 비율).
- `confusion_matrix.png`: 전체 / 회전 제외 혼동 행렬
- `misclassified.png`: 확신도가 높았는데 틀린 사진 24장
- `predictions.csv`: 사진별 예측과 확률
- `parity_10.csv`: 고정된 test 사진 10장의 확률. **서은빈 님에게 전달**해서 브라우저 결과와 0.01 이내인지 비교합니다.

ResNet18도 ONNX로 받으면 같은 명령으로 평가해서 두 모델을 비교할 수 있습니다 (`--out results_resnet18`).

## 2. Grad-CAM (Colab, PyTorch 필요)

```bash
python gradcam.py --checkpoint best.pt --arch mobilenet_v3_large \
  --test test-00000-of-00001-5f765590d84050c7.parquet \
  --meta splits/test_meta.csv --pred results/predictions.csv --out results
```

`results/gradcam.png`의 6줄:
- 1–4줄: 감정별로 맞힌 사진 3장 + 틀린 사진 3장. 얼굴(입, 눈, 귀)을 보면 좋은 신호입니다.
- 5줄: 회전 사진. **검은 모서리가 빨갛게 표시되면** 모델이 모서리로 맞히고 있다는 뜻입니다.
- 6줄: 회전되지 않은 sad 사진. **철창이 빨갛게 표시되면** 배경을 학습한 것입니다.

## 3. 최수빈 님에게 넘길 결과 표 (예시 형식)

| 모델 | test 정확도 | test macro-F1 | 회전 제외 정확도 | 회전 제외 macro-F1 | 확신도 50% 미만 비율 |
|---|---|---|---|---|---|
| MobileNetV3-Large | | | | | |
| ResNet18 | | | | | |

여기에 `confusion_matrix.png`, `gradcam.png`를 함께 넘깁니다.

**해석할 때 볼 것:** 전체 정확도가 회전 제외 정확도보다 크게 높으면, 모델이 회전 사진의 모서리에 기대고 있다는 뜻입니다.
