'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import ImageInput from '@/components/ImageInput';
import ResultCard from '@/components/ResultCard';
import MentalHealthReport from '@/components/MentalHealthReport';
import MoodQuizTab from '@/components/MoodQuizTab';
import { analyzeDogMood } from '@/lib/model';
import { PredictionResult } from '@/lib/postprocess';
import { MOOD_CONFIG, MOOD_ORDER } from '@/lib/tips';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'analyze' | 'quiz'>('analyze');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const onSelect = (f: File) => {
    setError(null);
    setResult(null);
    if (!['image/jpeg', 'image/png'].includes(f.type)) return setError('JPG 또는 PNG 이미지만 업로드할 수 있습니다.');
    if (f.size > 10 * 1024 * 1024) return setError('파일 용량은 10MB 이하여야 합니다.');
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const onAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    try {
      setResult(await analyzeDogMood(file));
    } catch {
      setError('감정 분석 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  };

  const onReset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
  };

  const emotionProbs = result
    ? ('probs' in result ? (result as any).probs : (result as any).probabilities)
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link href="/" onClick={() => setActiveTab('analyze')} className="font-extrabold text-xl text-indigo-600">
            🐶 멍무드(MungMood)
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '12px' }}>
            <button
              type="button"
              onClick={() => setActiveTab('analyze')}
              style={{
                padding: '6px 14px',
                borderRadius: '9px',
                fontSize: '13px',
                fontWeight: 700,
                border: 'none',
                backgroundColor: activeTab === 'analyze' ? '#ffffff' : 'transparent',
                color: activeTab === 'analyze' ? '#4f46e5' : '#475569',
                boxShadow: activeTab === 'analyze' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                cursor: 'pointer',
              }}
            >
              🔍 감정 분석 & 리포트
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              style={{
                padding: '6px 14px',
                borderRadius: '9px',
                fontSize: '13px',
                fontWeight: 700,
                border: 'none',
                backgroundColor: activeTab === 'quiz' ? '#ffffff' : 'transparent',
                color: activeTab === 'quiz' ? '#4f46e5' : '#475569',
                boxShadow: activeTab === 'quiz' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                cursor: 'pointer',
              }}
            >
              🎯 강아지 표정 퀴즈
            </button>
          </div>
          <Link href="/about" className="text-sm font-semibold text-slate-600 hover:text-indigo-600 hidden sm:inline">
            모델 소개
          </Link>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        {activeTab === 'quiz' ? (
          <MoodQuizTab />
        ) : (
          <>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <h1 className="text-3xl sm:text-4xl font-extrabold mb-3">우리 강아지 기분은 어떨까요?</h1>
              <p className="text-slate-600 text-sm sm:text-base mb-4">
                강아지 사진을 올리면 표정 감정을 분석하고 맞춤형 케어 팁과 스트레스 리포트를 제공합니다.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {MOOD_ORDER.map((m) => (
                  <span key={m} className="px-3 py-1 rounded-full text-xs font-semibold bg-white border border-slate-200">
                    {MOOD_CONFIG[m].emoji} {MOOD_CONFIG[m].label}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ImageInput
                previewUrl={preview}
                error={error}
                isAnalyzing={loading}
                onFileSelect={onSelect}
                onAnalyze={onAnalyze}
              />
              <ResultCard isAnalyzing={loading} result={result} onReset={onReset} />
            </div>

            <MentalHealthReport probs={emotionProbs} />

            <div className="mt-8 p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-500 space-y-1">
              <p className="font-semibold text-slate-700">📸 촬영 안내 및 유의사항</p>
              <p>강아지 한 마리의 얼굴이 정면에서 잘 보이는 선명한 사진을 사용해 주세요. 본 서비스는 참고용이며 수의학적 진단을 대신하지 않습니다.</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
