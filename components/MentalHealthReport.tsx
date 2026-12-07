"use client";
import React, { useState, useEffect, useMemo } from "react";
import { EmotionProbs, ContextTag, BehaviorTag, CONTEXT_OPTIONS, BEHAVIOR_OPTIONS, generateMentalHealthReport, MentalReport } from "@/lib/reportGenerator";

interface Props { probs?: EmotionProbs | null; }
interface SavedLog { id: string; dateKey: string; displayDate: string; statusTitle: string; summary: string; stressScore: number; severity: MentalReport["severity"]; }
const toDateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function MentalHealthReport({ probs }: Props) {
  const [selectedContext, setSelectedContext] = useState<ContextTag | null>(null);
  const [selectedBehaviors, setSelectedBehaviors] = useState<BehaviorTag[]>([]);
  const [report, setReport] = useState<MentalReport | null>(null);
  const [history, setHistory] = useState<SavedLog[]>([]);
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(toDateKey(today));

  useEffect(() => { try { const r = localStorage.getItem("mungmood_mental_logs_v2"); if (r) setHistory(JSON.parse(r)); } catch {} }, []);
  useEffect(() => { setSelectedContext(null); setSelectedBehaviors([]); setReport(null); }, [probs]);
  const toggleBehavior = (id: BehaviorTag) => setSelectedBehaviors((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const handleGenerateReport = () => {
    if (!probs) return;
    const gen = generateMentalHealthReport(probs, selectedContext, selectedBehaviors);
    setReport(gen);
    const now = new Date(); const dateKey = toDateKey(now);
    const newLog: SavedLog = { id: Date.now().toString(), dateKey, displayDate: now.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }), statusTitle: gen.statusTitle, summary: gen.summary, stressScore: gen.stressScore, severity: gen.severity };
    const updated = [newLog, ...history].slice(0, 100);
    setHistory(updated); setSelectedDateKey(dateKey);
    try { localStorage.setItem("mungmood_mental_logs_v2", JSON.stringify(updated)); } catch {}
  };

  const logsByDate = useMemo(() => { const m: Record<string, SavedLog[]> = {}; history.forEach((l) => (m[l.dateKey] ||= []).push(l)); return m; }, [history]);
  const monthlyStats = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const p = `${viewYear}-${String(i + 1).padStart(2, "0")}`; const m = history.filter((h) => h.dateKey.startsWith(p));
    return { month: i + 1, avg: m.length ? Math.round(m.reduce((a, c) => a + c.stressScore, 0) / m.length) : 0, count: m.length };
  }), [history, viewYear]);
  const calendarDays = useMemo(() => [...Array(new Date(viewYear, viewMonth, 1).getDay()).fill(null), ...Array.from({ length: new Date(viewYear, viewMonth + 1, 0).getDate() }, (_, i) => i + 1)], [viewYear, viewMonth]);
  const moveMonth = (d: number) => { const n = new Date(viewYear, viewMonth + d, 1); setViewYear(n.getFullYear()); setViewMonth(n.getMonth()); };
  const selectedDayLogs = logsByDate[selectedDateKey] || [];
  const badgeStyle = { good: "bg-emerald-100 text-emerald-800 border-emerald-200", caution: "bg-amber-100 text-amber-800 border-amber-200", warning: "bg-rose-100 text-rose-800 border-rose-200" };
  const barColor = { good: "bg-emerald-500", caution: "bg-amber-500", warning: "bg-rose-500" };

  return (
    <div className="mt-6 space-y-6">
      {probs && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">심층 정신건강 리포트 만들기</h3>
          <div className="my-3 flex flex-wrap gap-2">
            {CONTEXT_OPTIONS.map((i) => <button key={i.id} type="button" onClick={() => setSelectedContext(selectedContext === i.id ? null : i.id)} className={`rounded-full border px-3 py-1 text-xs ${selectedContext === i.id ? "bg-indigo-600 text-white" : "bg-slate-50 text-slate-700"}`}>{i.label}</button>)}
          </div>
          <div className="mb-4 flex flex-wrap gap-2">
            {BEHAVIOR_OPTIONS.map((i) => { const a = selectedBehaviors.includes(i.id); return <button key={i.id} type="button" onClick={() => toggleBehavior(i.id)} className={`rounded-full border px-3 py-1 text-xs ${a ? "bg-slate-900 text-white" : "bg-white text-slate-700"}`}>{a ? "✓ " : "+ "}{i.label}</button>; })}
          </div>
          <button type="button" onClick={handleGenerateReport} className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white">리포트 생성 및 캘린더 저장</button>
          {report && (
            <div className="mt-4 space-y-3 rounded-xl border bg-slate-50 p-4">
              <div className="flex justify-between"><span className={`rounded-full border px-3 py-1 text-xs font-bold ${badgeStyle[report.severity]}`}>{report.statusTitle}</span><span className="text-xs font-bold">스트레스 {report.stressScore}/100</span></div>
              <p className="text-sm text-slate-800">{report.summary}</p>
              <div className="rounded bg-white p-2.5 text-xs text-slate-700"><strong>교차 분석:</strong> {report.behavioralInsight}</div>
            </div>
          )}
        </div>
      )}<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-base font-bold text-slate-900">📅 반려견 마음 캘린더</h4>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => moveMonth(-1)} className="rounded border px-2 py-0.5 text-xs">◀</button>
            <span className="text-sm font-bold">{viewYear}.{String(viewMonth + 1).padStart(2, "0")}</span>
            <button type="button" onClick={() => moveMonth(1)} className="rounded border px-2 py-0.5 text-xs">▶</button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, idx) => {
            if (!day) return <div key={`e-${idx}`} className="h-11" />;
            const dKey = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const latest = (logsByDate[dKey] || [])[0];
            return (
              <button key={dKey} type="button" onClick={() => setSelectedDateKey(dKey)} className={`flex h-11 flex-col items-center justify-between rounded-lg border p-1 text-xs ${selectedDateKey === dKey ? "border-indigo-600 bg-indigo-50 font-bold" : "border-slate-100"}`}>
                <span>{day}</span>
                {latest ? <span className={`h-2 w-2 rounded-full ${barColor[latest.severity]}`} /> : <span className="h-2" />}
              </button>
            );
          })}
        </div>
        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs">
          <p className="mb-1.5 font-bold">{selectedDateKey} 기록 ({selectedDayLogs.length}건)</p>
          {selectedDayLogs.length === 0 ? <p className="text-slate-400">저장된 리포트가 없습니다.</p> : selectedDayLogs.map((it) => <div key={it.id} className="mb-1.5 rounded border bg-white p-2"><strong>{it.statusTitle}</strong> ({it.stressScore}점)<p className="text-slate-600">{it.summary}</p></div>)}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h4 className="mb-3 text-base font-bold text-slate-900">📊 {viewYear}년 월별 스트레스 추이</h4>
        <div className="flex h-48 items-end justify-between gap-1 rounded-xl bg-slate-50 px-2 pt-6 pb-2">
          {monthlyStats.map((s) => {
            const bg = s.avg === 0 ? "bg-slate-200" : s.avg >= 75 ? "bg-rose-500" : s.avg >= 45 ? "bg-amber-500" : "bg-emerald-500";
            return (
              <div key={s.month} className="flex h-full flex-1 flex-col items-center justify-end">
                <span className="mb-1 text-[10px] font-bold">{s.count > 0 ? s.avg : "-"}</span>
                <div className={`w-full max-w-[20px] rounded-t ${bg}`} style={{ height: `${s.count === 0 ? 6 : Math.max(12, s.avg)}%` }} />
                <span className="mt-1 text-[10px] text-slate-500">{s.month}월</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </div>
);
}