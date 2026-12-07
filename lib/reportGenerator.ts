export type EmotionLabel = 'sad' | 'angry' | 'relaxed' | 'happy';

export interface EmotionProbs {
  sad: number;
  angry: number;
  relaxed: number;
  happy: number;
}

export type ContextTag =
  | 'after_walk'
  | 'reunion'
  | 'stranger_noise'
  | 'resting'
  | 'treat_toy';

export type BehaviorTag =
  | 'lip_lick_yawn'
  | 'look_away'
  | 'ears_back_tail_low'
  | 'freeze_crouch'
  | 'growl_bark'
  | 'wag_belly';

export interface MentalReport {
  statusTitle: string;
  severity: 'good' | 'caution' | 'warning';
  stressScore: number; // 0 ~ 100 (낮을수록 안정)
  summary: string;
  behavioralInsight: string;
  careAction: string[];
}

export const CONTEXT_OPTIONS: { id: ContextTag; label: string }[] = [
  { id: 'after_walk', label: '산책 직후' },
  { id: 'reunion', label: '외출 후 귀가' },
  { id: 'stranger_noise', label: '낯선 소리/사람' },
  { id: 'resting', label: '휴식 중' },
  { id: 'treat_toy', label: '간식/장난감 앞' },
];

export const BEHAVIOR_OPTIONS: {
  id: BehaviorTag;
  label: string;
  type: 'calming' | 'fear' | 'aggression' | 'positive';
}[] = [
  { id: 'lip_lick_yawn', label: '코 핥기 / 하품', type: 'calming' },
  { id: 'look_away', label: '고개 돌리기 / 눈 피하기', type: 'calming' },
  { id: 'ears_back_tail_low', label: '귀 뒤로 젖힘 / 꼬리 내림', type: 'fear' },
  { id: 'freeze_crouch', label: '몸 웅크림 / 얼어붙음', type: 'fear' },
  { id: 'growl_bark', label: '으르렁거림 / 짖음', type: 'aggression' },
  { id: 'wag_belly', label: '꼬리 흔듦 / 배 보임', type: 'positive' },
];

export function generateMentalHealthReport(
  probs: EmotionProbs,
  context: ContextTag | null,
  behaviors: BehaviorTag[]
): MentalReport {
  // 1. 기본 스트레스 점수 산출 (부정 감정 확률 기반)
  let stressScore = Math.round((probs.sad * 0.75 + probs.angry * 1.0) * 100);

  const hasCalming = behaviors.some((b) =>
    ['lip_lick_yawn', 'look_away'].includes(b)
  );
  const hasFear = behaviors.some((b) =>
    ['ears_back_tail_low', 'freeze_crouch'].includes(b)
  );
  const hasAggression = behaviors.includes('growl_bark');
  const hasPositive = behaviors.includes('wag_belly');

  // 2. 행동 신호에 따른 스트레스 지수 보정
  if (hasCalming) stressScore += 18;
  if (hasFear) stressScore += 25;
  if (hasAggression) stressScore += 35;
  if (context === 'stranger_noise') stressScore += 10;
  if (hasPositive) stressScore -= 20;

  stressScore = Math.max(5, Math.min(98, stressScore));

  // 최고 확률 감정 추출
  const topEmotion = (Object.entries(probs) as [EmotionLabel, number][]).sort(
    (a, b) => b[1] - a[1]
  )[0][0];

  // 케이스 1: 경고 단계 (공격성 또는 높은 공포/분노)
  if (hasAggression || (topEmotion === 'angry' && probs.angry >= 0.5) || stressScore >= 75) {
    return {
      statusTitle: '즉각적인 안정이 필요한 경계·스트레스 상태',
      severity: 'warning',
      stressScore,
      summary:
        '표정과 행동 모두에서 강한 방어 기제 또는 스트레스 반응이 감지되었습니다. 자극원을 즉시 차단해 주어야 합니다.',
      behavioralInsight:
        hasAggression
          ? '으르렁거림이나 짖음은 "더 이상 다가오지 말라"는 명확한 경고 신호입니다. 이때 혼내거나 억지로 만지면 방어적 입질로 이어질 수 있습니다.'
          : '얼굴 근육의 긴장도와 위축된 자세가 동반되어 심리적 압박감이 매우 높은 상태입니다.',
      careAction: [
        '낯선 사람, 소리, 다른 반려동물 등 자극 요인과 즉시 거리를 두세요.',
        '눈을 똑바로 쳐다보거나 큰 소리로 다그치지 말고 조용히 자리를 피해 주세요.',
        '강아지가 스스로 숨을 수 있는 켄넬이나 어두운 방석에서 20분 이상 휴식하게 해주세요.',
      ],
    };
  }

  // 케이스 2: 숨은 스트레스 감지 (표정은 평온/행복하지만 카밍 시그널·위축 동반)
  if (
    (topEmotion === 'relaxed' || topEmotion === 'happy') &&
    (hasCalming || hasFear)
  ) {
    return {
      statusTitle: '겉으로는 차분하지만 "숨은 긴장(카밍 시그널)" 감지',
      severity: 'caution',
      stressScore,
      summary:
        'AI는 표정을 평온하게 분석했으나, 견주가 관찰한 행동에서 불편함을 스스로 달래려는 스트레스 완화 신호가 확인되었습니다.',
      behavioralInsight:
        '졸리지 않은 상황에서의 하품, 코 핥기, 고개 돌리기는 반려견이 갈등이나 긴장을 피하기 위해 보내는 대표적인 카밍 시그널(Calming Signal)입니다.',
      careAction: [
        '현재 진행 중인 스킨십, 사진 촬영, 훈련 등을 잠시 멈추고 압박을 풀어주세요.',
        '억지로 간식을 먹이기보다 강아지가 스스로 냄새를 맡으며 진정할 시간을 주세요.',
        context === 'stranger_noise'
          ? '창문을 닫거나 백색소음을 틀어 외부 소음 자극을 줄여주세요.'
          : '조용한 공간에서 편안히 쉴 수 있도록 환경을 조성해 주세요.',
      ],
    };
  }

  // 케이스 3: 우울·불안 주의 (표정이 Sad이거나 위축 행동 동반)
  if (topEmotion === 'sad' || hasFear || stressScore >= 45) {
    return {
      statusTitle: '정서적 위축 및 안심이 필요한 상태',
      severity: 'caution',
      stressScore,
      summary:
        '전반적인 에너지가 낮아져 있거나 주변 환경에 대해 소극적인 불안감을 느끼고 있습니다.',
      behavioralInsight:
        context === 'reunion'
          ? '보호자 부재 후 분리 불안의 여운이 남아 있거나, 반가움과 긴장이 섞인 반응일 수 있습니다.'
          : '귀가 뒤로 젖혀지거나 표정이 처진 것은 심리적 위축 또는 컨디션 저하의 신호입니다.',
      careAction: [
        '차분하고 낮은 목소리로 이름을 불러주며 안정감을 전달하세요.',
        '가벼운 노즈워크 놀이로 성취감과 기분 전환을 유도해 보세요.',
        '식욕 저하나 무기력이 2일 이상 지속된다면 건강 이상 여부도 함께 체크해 주세요.',
      ],
    };
  }

  // 케이스 4: 최상의 심리적 안정 상태
  return {
    statusTitle: '정서적 안정감이 매우 높은 최상의 컨디션',
    severity: 'good',
    stressScore,
    summary:
      '표정과 신체 언어 모두에서 스트레스 신호 없이 보호자와의 교감과 현재 환경을 온전히 즐기고 있습니다.',
    behavioralInsight:
      '안면 근육이 이완되어 있고 긍정적인 바디 랭귀지가 나타나고 있어 심리적 유대감과 행복도가 매우 높은 상태입니다.',
    careAction: [
      '지금처럼 편안한 교감과 칭찬을 이어가며 긍정적인 기억을 강화해 주세요.',
      context === 'after_walk'
        ? '산책 후 충분한 수분 섭취와 푹신한 휴식 공간을 제공하면 완벽합니다.'
        : '짧은 터그 놀이나 간식 칭찬으로 즐거운 에너지를 함께 나누어 보세요.',
    ],
  };
}