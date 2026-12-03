# MungMood 데이터 split (Data & Evaluation → Model Training)

`prepare_split.py`가 원본 parquet 2개에서 학습에 쓸 이미지를 고르고 train / val로 나눈 결과입니다.
seed 42로 고정되어 있어서 누가 다시 돌려도 같은 결과가 나옵니다.

## 결과

| split | angry | happy | relaxed | sad | 합계 |
|---|---|---|---|---|---|
| train | 646 | 678 | 677 | 639 | **2,640** |
| val | 115 | 120 | 119 | 113 | **467** |
| removed | 40 | 0 | 2 | 51 | 93 |
| test (변경 없음) | 199 | 202 | 202 | 197 | **800** |

보고서에 적은 2,720 / 480은 정리 전 숫자입니다. 정리 후에는 2,640 / 467입니다.

## 뺀 이미지 (93장, 원본 train 3,200장 기준)

| 이유 | 장수 |
|---|---|
| test 사진의 회전 사본이 있는 train 원본 | 52 |
| 원본이 test에 있는 train 회전 사본 | 28 |
| 한 변이 128 px 미만 | 9 |
| test 사진과 완전히 같은 이미지 | 2 |
| train 안의 완전 중복 | 2 |

**test 누수:** 데이터셋에는 같은 사진을 회전시킨 사본이 들어 있습니다. test 사진 79장은 그 사본이나 원본이 train에도 있었습니다.
그대로 학습하면 test 점수가 실제보다 높게 나오므로 train 쪽 사진을 뺐습니다. test 800장은 그대로입니다.

**train/val 누수:** 회전 사본과 원본은 같은 `group` 값을 가지며, 항상 같은 split에 들어갑니다 (158개 그룹).

## 파일

- `splits/train_val_split.csv`: 원본 train parquet의 행 번호(`idx`)마다 `split` (train / val / removed), `reason`, `group`, `rotated`
- `splits/test_meta.csv`: test parquet의 행마다 `rotated` (회전 사진 여부, 108장), `has_copy_in_train`
- `splits/split_summary.json`: 위 숫자 요약

## 학습 코드에서 쓰는 법 (강지형)

```python
import io, pandas as pd
from PIL import Image

train_pq = pd.read_parquet("train-00000-of-00001-999efa237e92733e.parquet")
split = pd.read_csv("splits/train_val_split.csv")

train_df = train_pq.iloc[split.loc[split.split == "train", "idx"]]
val_df   = train_pq.iloc[split.loc[split.split == "val", "idx"]]

def to_pil(row):
    return Image.open(io.BytesIO(row["image"]["bytes"])).convert("RGB")
# label: 0 sad, 1 angry, 2 relaxed, 3 happy (parquet의 label 컬럼 그대로)
```

## 평가에서 쓰는 법 (이명원)

- 전체 test 800장: accuracy, macro-F1, confusion matrix
- 회전 사진을 뺀 test 692장: `test_meta.csv`에서 `rotated == False`인 행만 골라 같은 지표 계산

## 다시 만들기

```bash
pip install pandas pyarrow pillow numpy
python prepare_split.py --train <train parquet> --test <test parquet> --out splits
```

회전 사본 찾기: 회전 사진(검은 모서리)을 -45°~45°로 되돌려 보면서 가운데 부분이 가장 비슷한 원본 사진을 찾습니다.
진짜 쌍은 유사도 0.95 이상, 다른 사진은 0.86 이하로 뚜렷하게 갈려서 기준값을 0.90으로 잡았습니다.
회전 사진 519장 중 261장의 원본을 찾았고, 나머지는 원본이 데이터셋에 없는 사진입니다.
