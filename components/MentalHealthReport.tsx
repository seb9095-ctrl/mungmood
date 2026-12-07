'use client';

import React, { useState, useEffect } from 'react';
import {
  EmotionProbs,
  ContextTag,
  BehaviorTag,
  CONTEXT_OPTIONS,
  BEHAVIOR_OPTIONS,
  generateMentalHealthReport,
  MentalReport,
} from '@/lib/reportGenerator';

interface Props {
  probs: EmotionProbs;
}

interface SavedLog {
  id: string;
  date: string;
  statusTitle: string;
  stressScore: number;
  severity: MentalReport['severity'];
}

export default function MentalHealthReport({ probs }: Props) {
  const [selectedContext, setSelectedContext] = useState<ContextTag | null>(null);
  const [selectedBehaviors, setSelectedBehaviors] = useState<BehaviorTag[]>([]);
  const [report, setReport] = useState<MentalReport | null>(null);
  const [history, setHistory] = useState<SavedLog[]>([]);

  // 기존 저장된 리포트 히스토리 불러오기
  useEffect(() => {
    try {
      const raw = localStorage.getItem('mungmood_mental_logs');
      if (raw) setHistory(JSON.parse(raw));
    } catch {
      // localStorage 접근 불가 시 무시
    }
  }, []);

  // 확률값이 바뀌면(새 사진 업로드 시) 리포트 초기화
  useEffect(() => {
    setSelectedContext(null);
    setSelectedBehaviors([]);
    setReport(null);
  }, [probs]);

  const toggleBehavior = (id: BehaviorTag) => {
    setSelectedBehaviors((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerateReport = () => {
    const generated = generateMentalHealthReport(
      probs,
      selectedContext,
      selectedBehaviors
    );
    setReport(generated);

    // localStorage에 최근 5건 기록 저장
    const newLog: SavedLog = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString('ko-KR', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      statusTitle: generated.statusTitle,
      stressScore: generated.stressScore,
      severity: generated.severity,
    };

    const updated = [newLog, ...history].slice(0, 5);
    setHistory(updated);
    try {
      localStorage.setItem('mungmood_mental_logs', JSON.stringify(updated));
    } catch {
      // 무시
    }
  };

  const badgeStyle = {
    good: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    caution: 'bg-amber-100 text-amber-800 border-amber-200',
    warning: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  const barColor = {
    good: 'bg-emerald-500',
    caution: 'bg-amber-500',
    warning: 'bg-rose-500',
  };

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
          AI 표정 + 행동 맥락 결합
        </span>
        <h3 className="mt-1 text-lg font-bold text-slate-900">
          심층 정신건강 리포트 만들기
        </h3>
        <p className="text-xs text-slate-500">
          사진 촬영 당시 상황과 강아지의 행동을 선택하면 숨은 스트레스 신호까지 정밀 분석해 드립니다.
        </p>
      </div>

      {/* 1. 촬영 상황 선택 */}
      <div className="mb-4">
        <p className="mb-2 text-xs font-semibold text-slate-700">
          1. 촬영 당시 어떤 상황이었나요? (선택)
        </p>
        <div className="flex flex-wrap gap-2">
          {CONTEXT_OPTIONS.map((item) => {
            const active = selectedContext === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setSelectedContext(active ? null : item.id)
                }
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 행동 신호 다중 선택 */}
      <div className="mb-5">
        <p className="mb-2 text-xs font-semibold text-slate-700">
          2. 함께 보인 행동이 있다면 모두 골라주세요 (다중 선택)
        </p>
        <div className="flex flex-wrap gap-2">
          {BEHAVIOR_OPTIONS.map((item) => {
            const active = selectedBehaviors.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleBehavior(item.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {active ? '✓ ' : '+ '}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={handleGenerateReport}
        className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
      >
        종합 정신건강 리포트 생성하기
      </button>

      {/* 3. 생성된 리포트 카드 */}
      {report && (
        <div className="mt-5 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${
                badgeStyle[report.severity]
              }`}
            >
              {report.statusTitle}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              추정 스트레스 지수:{' '}
              <strong className="text-slate-900">{report.stressScore}</strong> / 100
            </span>
          </div>

          {/* 스트레스 게이지 바 */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all duration-500 ${
                barColor[report.severity]
              }`}
              style={{ width: `${report.stressScore}%` }}
            />
          </div>

          <p className="text-sm leading-relaxed text-slate-800">
            {report.summary}
          </p>

          <div className="rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-700 shadow-2xs">
            <strong className="mb-1 block text-slate-900">
              행동학적 교차 분석
            </strong>
            {report.behavioralInsight}
          </div>

          <div className="rounded-lg bg-white p-3 text-xs text-slate-700 shadow-2xs">
            <strong className="mb-1.5 block text-slate-900">
              오늘의 맞춤 케어 가이드
            </strong>
            <ul className="list-disc space-y-1 pl-4">
              {report.careAction.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 4. 최근 진단 기록 (localStorage) */}
      {history.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-semibold text-slate-500">
            최근 마음 건강 기록 ({history.length})
          </p>
          <div className="space-y-1.5">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
              >
                <span className="truncate pr-2 font-medium text-slate-700">
                  {item.statusTitle}
                </span>
                <span className="shrink-0 text-slate-400">
                  스트레스 {item.stressScore} · {item.date}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}