export type MoodType = 'sad' | 'angry' | 'relaxed' | 'happy';
export interface MoodInfo {
  id: MoodType;
  label: string;
  emoji: string;
  hexColor: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  tip: string;
}
export const MOOD_ORDER: MoodType[] = ['sad', 'angry', 'relaxed', 'happy'];
export const MOOD_CONFIG: Record<MoodType, MoodInfo> = {
  sad: {
    id: 'sad',
    label: '슬픔',
    emoji: '😢',
    hexColor: '#3b82f6',
    colorClass: 'bg-blue-500',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    tip: '조용히 함께 시간을 보내며 좋아하는 장난감을 챙겨주고, 최근 산책·사료·생활 루틴 변화가 있었는지 살펴보세요. 무기력이나 우울함이 며칠 이상 이어지면 동물병원 상담을 권장합니다.',
  },
  angry: {
    id: 'angry',
    label: '화남·경계',
    emoji: '😠',
    hexColor: '#ef4444',
    colorClass: 'bg-red-500',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200',
    tip: '강아지에게 충분한 거리를 두고 얼굴 쪽으로 손을 뻗지 마세요. 낯선 소리, 다른 반려동물, 사람 등 자극 요인을 치우고 스스로 진정할 시간을 주세요.',
  },
  relaxed: {
    id: 'relaxed',
    label: '편안함',
    emoji: '😌',
    hexColor: '#10b981',
    colorClass: 'bg-emerald-500',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    tip: '몸과 표정이 차분하고 안정된 상태입니다. 주변을 조용히 유지해 편히 쉬게 해주고, 원할 때 부드럽게 쓰다듬어 주세요.',
  },
  happy: {
    id: 'happy',
    label: '행복',
    emoji: '😊',
    hexColor: '#f59e0b',
    colorClass: 'bg-amber-500',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    tip: '기분이 좋고 교감할 준비가 된 상태입니다. 가벼운 놀이, 짧은 훈련, 산책으로 즐거운 에너지를 나눠보세요!',
  },
};
