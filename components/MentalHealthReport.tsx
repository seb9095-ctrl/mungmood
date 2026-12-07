'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  dateKey: string; // YYYY-MM-DD
  displayDate: string;
  statusTitle: string;
  summary: string;
  stressScore: number;
  severity: MentalReport['severity'];
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function MentalHealthReport({ probs }: Props) {
  const [selectedContext, setSelectedContext] = useState<ContextTag | null>(null);
  const [selectedBehaviors, setSelectedBehaviors] = useState<BehaviorTag[]>([]);
  const [report, setReport] = useState<MentalReport | null>(null);
  const [history, setHistory] = useState<SavedLog[]>([]);

  // 캘린더 상태
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0 ~ 11
  const [selectedDateKey, setSelectedDateKey] = useState<string>(toDateKey(today));

  useEffect(() => {
    try {
      const raw = localStorage.getItem('mungmood_mental_logs_v2');
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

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
    const generated = generateMentalHealthReport(probs, selectedContext, selectedBehaviors);
    setReport(generated);

    const now = new Date();
    const dateKey = toDateKey(now);
    const newLog: SavedLog = {
      id: Date.now().toString(),
      dateKey,
      displayDate: now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      statusTitle: generated.statusTitle,
      summary: generated.summary,
      stressScore: generated.stressScore,
      severity: generated.severity,
    };

    const updated = [newLog, ...history].slice(0, 100);
    setHistory(updated);
    setSelectedDateKey(dateKey);
    try {
      localStorage.setItem('mungmood_mental_logs_v2', JSON.stringify(updated));
    } catch {}
  };

  // 날짜별 그룹핑
  const logsByDate = useMemo(() => {
    const map: Record<string, SavedLog[]> = {};
    for (const log of history) {
      if (!map[log.dateKey]) map[log.dateKey] = [];
      map[log.dateKey].push(log);
    }
    return map;
  }, [history]);

  // 월별 평균 스트레스 계산 (viewYear 기준 1~12월)
  const monthlyStats = useMemo(() => {
    return Array.from({ length: 12 }, (_, mIdx) => {
      const prefix = `${viewYear}-${String(mIdx + 1).padStart(2, '0')}`;
      const matched = history.filter((h) => h.dateKey.startsWith(prefix));
      if (matched.length === 0) return { month: mIdx + 1, avg: 0, count: 0 };
      const avg = Math.round(
        matched.reduce((acc, cur) => acc + cur.stressScore, 0) / matched.length
      );
      return { month: mIdx + 1, avg, count: matched.length };
    });
  }, [history, viewYear]);

  // 캘린더 날짜 배열 계산
  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const moveMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const selectedDayLogs = logsByDate[selectedDateKey] || [];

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

  const dotColor = {
    good: 'bg-emerald-500',
    caution: 'bg-amber-500',
    warning: 'bg-rose-500',
  };

  return (
    <div className="mt-6 space-y-6">
      {/* 기존 진단 입력 및 리포트 생성 카드 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
            AI 표정 + 행동 맥락 결합
          </span>
          <h3 className="mt-1 text-lg font-bold text-slate-900">심층 정신건강 리포트 만들기</h3>
          <p className="text-xs text-slate-500">
            사진 촬영 당시 상황과 강아지의 행동을 선택하면 숨은 스트레스 신호까지 정밀 분석해 캘린더에 기록합니다.
          </p>
        </div>

        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold text-slate-700">1. 촬영 당시 어떤 상황이었나요? (선택)</p>
          <div className="flex flex-wrap gap-2">
            {CONTEXT_OPTIONS.map((item) => {
              const active = selectedContext === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedContext(active ? null : item.id)}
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

        <div className="mb-5">
          <p className="mb-2 text-xs font-semibold text-slate-700">2. 함께 보인 행동이 있다면 모두 골라주세요 (다중 선택)</p>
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
          종합 정신건강 리포트 생성 및 캘린더 저장
        </button>

        {report && (
          <div className="mt-5 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-bold ${badgeStyle[report.severity]}`}>
                {report.statusTitle}
              </span>
              <span className="text-xs font-semibold text-slate-600">
                추정 스트레스 지수: <strong className="text-slate-900">{report.stressScore}</strong> / 100
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full transition-all duration-500 ${barColor[report.severity]}`}