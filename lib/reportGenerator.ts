export type EmotionLabel = 'sad' | 'angry' | 'relaxed' | 'happy';
export interface EmotionProbs { sad: number; angry: number; relaxed: number; happy: number; }
export type ContextTag = 'after_walk' | 'reunion' | 'stranger_noise' | 'resting' | 'treat_toy';
export type BehaviorTag = 'lip_lick_yawn' | 'look_away' | 'ears_back_tail_low' | 'freeze_crouch' | 'growl_bark' | 'wag_belly';
export type ClassificationStageKey = 'warning' | 'hidden_tension' | 'caution' | 'good';

export interface MentalReport {
  stageKey: ClassificationStageKey;
  stageLabel: string;
  statusTitle: string;
  severity: 'good' | 'caution' | 'warning';
  stressScore: number;
  summary: string;
  behavioralInsight: string;
  careAction: string[];
}

export const CLASSIFICATION_STAGES: {
  key: ClassificationStageKey; order: string; title: string; condition: string; accent: string; bg: string;
}[] = [
  { key: 'warning', order: '1단계', title: '경고 단계 (즉각 안정)', condition: '공격 행동, 화남 ≥ 0.5, 또는 점수 ≥ 75점', accent: '#e11d48', bg: '#fff1f2' },
  { key: 'hidden_tension', order: '2단계', title: '숨은 긴장 감지', condition: '행복·편안 표정 + 카밍 시그널·위축 행동', accent: '#d97706', bg: '#fffbeb' },
  { key: 'caution', order: '3단계', title: '우울·불안 주의', condition: '슬픔 표정, 위축 행동, 또는 점수 ≥ 45점', accent: '#4f46e5', bg: '#eef2ff' },
  { key: 'good', order: '4단계', title: '안정 상태', condition: '경고·긴장·주의 조건에 해당하지 않는 안정', accent: '#059669', bg: '#ecfdf5' },
];

export const CONTEXT_OPTIONS: { id: ContextTag; label: string }[] = [
  { id: 'after_walk', label: '산책 직후' },
  { id: 'reunion', label: '외출 후 귀가' },
  { id: 'stranger_noise', label: '낯선 소리/사람' },
  { id: 'resting', label: '휴식 중' },
  { id: 'treat_toy', label: '간식/장난감 앞' },
];

export const BEHAVIOR_OPTIONS: { id: BehaviorTag; label: string; type: 'calming' | 'fear' | 'aggression' | 'positive' }[] = [
  { id: 'lip_lick_yawn', label: '코 핥기 / 하품', type: 'calming' },
  { id: 'look_away', label: '고개 돌리기 / 눈 피하기', type: 'calming' },
  { id: 'ears_back_tail_low', label: '귀 뒤로 젖힘 / 꼬리 내림', type: 'fear' },
  { id: 'freeze_crouch', label: '몸 웅크림 / 얼어붙음', type: 'fear' },
  { id: 'growl_bark', label: '으르렁거림 / 짖음', type: 'aggression' },
  { id: 'wag_belly', label: '꼬리 흔듦 / 배 보임', type: 'positive' },
];

export function generateMentalHealthReport(probs: EmotionProbs, context: ContextTag | null, behaviors: BehaviorTag[]): MentalReport {
  let stressScore = Math.round((probs.sad * 0.75 + probs.angry * 1.0) * 100);
  const hasCalming = behaviors.some((b) => ['lip_lick_yawn', 'look_away'].includes(b));
  const hasFear = behaviors.some((b) => ['ears_back_tail_low', 'freeze_crouch'].includes(b));
  const hasAggression = behaviors.includes('growl_bark');
  const hasPositive = behaviors.includes('wag_belly');

  if (hasCalming) stressScore += 18;
  if (hasFear) stressScore += 25;
  if (hasAggression) stressScore += 35;
  if (context === 'stranger_noise') stressScore += 10;
  if (hasPositive) stressScore -= 20;
  stressScore = Math.max(5, Math.min(98, stressScore));

  const topEmotion = (Object.entries(probs) as [EmotionLabel, number][]).sort((a, b) => b[1] - a[1])[0][0];

  if (hasAggression || (topEmotion === 'angry' && probs.angry >= 0.5) || stressScore >= 75) {
    return {
      stageKey: 'warning', stageLabel: '1단계 · 경고 단계',
      statusTitle: '즉각적인 안정이 필요한 경계·스트레스 상태', severity: 'warning', stressScore,
      summary: '표정과 행동 모두에서 강한 방어 기제 또는 스트레스 반응이 감지되었습니다. 자극원을 즉시 차단해 주세요.',
      behavioralInsight: hasAggression ? '으르렁거림이나 짖음은 "더 이상 다가오지 말라"는 명확한 경고 신호입니다. 혼내거나 억지로 만지면 입질로 이어질 수 있습니다.' : '얼굴 근육 긴장과 위축 자세가 동반되어 심리적 압박감이 매우 높은 상태입니다.',
      careAction: ['낯선 사람·소리·반려동물 등 자극원과 거리를 두세요.', '눈을 똑바로 보거나 큰 소리로 다그치지 말고 조용히 물러나세요.', '켄넬이나 어두운 방석에서 20분 이상 쉬게 해주세요.'],
    };
  }
  if ((topEmotion === 'relaxed' || topEmotion === 'happy') && (hasCalming || hasFear)) {
    return {
      stageKey: 'hidden_tension', stageLabel: '2단계 · 숨은 긴장 감지',
      statusTitle: '겉으로는 차분하지만 "숨은 긴장(카밍 시그널)" 감지', severity: 'caution', stressScore,
      summary: 'AI는 표정을 평온하게 봤지만, 관찰 행동에서 긴장을 달래려는 스트레스 완화 신호가 확인되었습니다.',
      behavioralInsight: '졸리지 않을 때의 하품, 코 핥기, 고개 돌리기는 긴장이나 갈등을 피하기 위한 대표적인 카밍 시그널입니다.',
      careAction: ['스킨십·사진 촬영·훈련을 잠시 멈추고 압박을 풀어주세요.', '억지로 간식을 주기보다 스스로 진정할 시간을 주세요.', context === 'stranger_noise' ? '창문을 닫거나 백색소음으로 외부 소음을 줄여주세요.' : '조용한 공간에서 편안히 쉴 수 있게 해주세요.'],
    };
  }
  if (topEmotion === 'sad' || hasFear || stressScore >= 45) {
    return {
      stageKey: 'caution', stageLabel: '3단계 · 우울·불안 주의',
      statusTitle: '정서적 위축 및 안심이 필요한 상태', severity: 'caution', stressScore,
      summary: '전반적인 에너지가 낮아져 있거나 주변 환경에 대해 소극적인 불안감을 느끼고 있습니다.',
      behavioralInsight: context === 'reunion' ? '귀가 직후 분리 불안 여운이나 반가움·긴장이 섞인 반응일 수 있습니다.' : '귀 처짐이나 무기력한 표정은 심리적 위축 또는 컨디션 저하 신호입니다.',
      careAction: ['차분하고 낮은 목소리로 이름을 불러 안심시켜 주세요.', '가벼운 노즈워크 놀이로 기분 전환을 도와주세요.', '식욕 저하나 무기력이 이틀 이상 이어지면 건강도 함께 확인해 주세요.'],
    };
  }
  return {
    stageKey: 'good', stageLabel: '4단계 · 안정 상태',
    statusTitle: '정서적 안정감이 매우 높은 최상의 컨디션', severity: 'good', stressScore,
    summary: '표정과 행동 모두에서 스트레스 신호 없이 보호자와의 교감과 현재 환경을 즐기고 있습니다.',
    behavioralInsight: '안면 근육이 이완되고 긍정적인 바디 랭귀지가 나타나 심리적 유대감과 안정감이 높은 상태입니다.',
    careAction: ['지금처럼 편안한 교감과 칭찬으로 긍정적인 기억을 남겨주세요.', context === 'after_walk' ? '산책 후 충분한 수분 섭취와 휴식 공간을 챙겨주세요.' : '짧은 놀이나 간식 칭찬으로 즐거운 시간을 이어가세요.'],
  };
}