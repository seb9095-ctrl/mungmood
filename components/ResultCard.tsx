'use client';
import React from 'react';
import { PredictionResult } from '@/lib/postprocess';
import { MOOD_CONFIG } from '@/lib/tips';
import ProbBars from './ProbBars';

export default function ResultCard({
  isAnalyzing,
  result,
  onReset,
}: {
  isAnalyzing: boolean;
  result: PredictionResult | null;
  onReset: () => void;
}) {
  if (isAnalyzing) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col items-center justify-center min-h-[380px]">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <p className="font-semibold text-slate-700">강아지의 표정을 분석하고 있습니다...</p>
      </section>
    );
  }
  if (!result) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col items-center justify-center text-center min-h-[380px]">
        <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-2xl mb-3">🐾</div>
        <h2 className="text-lg font-bold text-slate-800">2. 감정 분석 결과</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-xs">
          사진을 선택한 뒤 [감정 분석하기]를 누르면 이곳에 결과가 표시됩니다.
        </p>
      </section>
    );
  }
  const info = MOOD_CONFIG[result.mood];
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-3">2. 감정 분석 결과</h2>
        {result.confident ? (
          <div className={`p-4 rounded-xl border ${info.bgClass} ${info.borderClass} flex items-center gap-4`}>
            <span className="text-4xl">{info.emoji}</span>
            <div>
              <p className="text-xs font-semibold text-slate-500">예측된 대표 감정</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {info.label} ({(result.maxProb * 100).toFixed(1)}%)
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl border bg-slate-100 border-slate-300">
            <p className="font-bold text-slate-800">🤔 판별 확신도가 낮아요</p>
            <p className="text-xs text-slate-600 mt-1">
              최고 확률이 50% 미만입니다. 강아지 얼굴이 정면에서 잘 보이는 사진으로 다시 시도해 보세요.
            </p>
          </div>
        )}
        <ProbBars probs={result.probs} />
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mt-4">
          <p className="text-xs font-bold text-slate-700 mb-1">💡 맞춤 케어 팁</p>
          <p className="text-sm text-slate-700 leading-relaxed">
            {result.confident ? info.tip : '밝은 조명에서 강아지 한 마리의 얼굴이 선명하게 나온 사진으로 찍어보세요.'}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 w-full py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm"
      >
        ↻ 다른 사진으로 다시 하기
      </button>
    </section>
  );
}
