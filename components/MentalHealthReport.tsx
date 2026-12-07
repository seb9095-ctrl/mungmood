"use client";
import React, { useState, useEffect, useMemo } from "react";
import VetSummaryCard from "./VetSummaryCard";
import {
  EmotionProbs, ContextTag, BehaviorTag, CONTEXT_OPTIONS, BEHAVIOR_OPTIONS,
  CLASSIFICATION_STAGES, ClassificationStageKey, generateMentalHealthReport, MentalReport,
} from "@/lib/reportGenerator";

interface Props { probs?: EmotionProbs | null; }
interface SavedLog {
  id: string; dateKey: string; displayDate: string; statusTitle: string;
  stageLabel?: string; stageKey?: ClassificationStageKey; summary: string;
  stressScore: number; severity: MentalReport["severity"];
}

const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function MentalHealthReport({ probs }: Props) {
  const [selectedContext, setSelectedContext] = useState<ContextTag | null>(null);
  const [selectedBehaviors, setSelectedBehaviors] = useState<BehaviorTag[]>([]);
  const [report, setReport] = useState<MentalReport | null>(null);
  const [history, setHistory] = useState<SavedLog[]>([]);
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(toDateKey(today));

  useEffect(() => {
    try { const r = localStorage.getItem("mungmood_mental_logs_v2"); if (r) setHistory(JSON.parse(r)); } catch {}
  }, []);
  useEffect(() => { setSelectedContext(null); setSelectedBehaviors([]); setReport(null); }, [probs]);

  const toggleBehavior = (id: BehaviorTag) =>
    setSelectedBehaviors((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleGenerateReport = () => {
    if (!probs) return;
    const gen = generateMentalHealthReport(probs, selectedContext, selectedBehaviors);
    setReport(gen);
    const now = new Date();
    const dateKey = toDateKey(now);
    const newLog: SavedLog = {
      id: Date.now().toString(), dateKey,
      displayDate: now.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
      statusTitle: gen.statusTitle, stageLabel: gen.stageLabel, stageKey: gen.stageKey,
      summary: gen.summary, stressScore: gen.stressScore, severity: gen.severity,
    };
    const updated = [newLog, ...history].slice(0, 100);
    setHistory(updated); setSelectedDateKey(dateKey);
    try { localStorage.setItem("mungmood_mental_logs_v2", JSON.stringify(updated)); } catch {}
  };

  const logsByDate = useMemo(() => {
    const m: Record<string, SavedLog[]> = {};
    history.forEach((l) => (m[l.dateKey] ||= []).push(l));
    return m;
  }, [history]);

  const monthlyStats = useMemo(() =>
    Array.from({ length: 12 }, (_, i) => {
      const pre = `${viewYear}-${String(i + 1).padStart(2, "0")}`;
      const m = history.filter((h) => h.dateKey.startsWith(pre));
      return { month: i + 1, avg: m.length ? Math.round(m.reduce((a, c) => a + c.stressScore, 0) / m.length) : 0, count: m.length };
    }), [history, viewYear]);

  const calendarDays = useMemo(() => [
    ...Array(new Date(viewYear, viewMonth, 1).getDay()).fill(null),
    ...Array.from({ length: new Date(viewYear, viewMonth + 1, 0).getDate() }, (_, i) => i + 1),
  ], [viewYear, viewMonth]);

  const handleResetLogs = () => {
    if (!history.length || !window.confirm("저장된 모든 기록을 초기화할까요?")) return;
    setHistory([]); setReport(null);
    try { localStorage.removeItem("mungmood_mental_logs_v2"); } catch {}
  };

  const moveMonth = (d: number) => {
    const n = new Date(viewYear, viewMonth + d, 1);
    setViewYear(n.getFullYear()); setViewMonth(n.getMonth());
  };

  const selectedDayLogs = logsByDate[selectedDateKey] || [];
  const sevColor = { good: "#10b981", caution: "#f59e0b", warning: "#f43f5e" };
  const cardStyle: React.CSSProperties = {
    backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
  };

  return (
    <div style={{ marginTop: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={cardStyle}>
        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>🧭 4단계 상태 정밀 분류 기준</h3>
        <p style={{ fontSize: "12px", color: "#64748b", marginBottom: "12px" }}>표정 확률, 스트레스 점수(0~100), 관찰 행동을 조합해 4단계로 판정합니다.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
          {CLASSIFICATION_STAGES.map((st) => {
            const isActive = report?.stageKey === st.key;
            return (
              <div key={st.key} style={{ padding: "12px", borderRadius: "12px", backgroundColor: isActive ? st.bg : "#f8fafc", border: isActive ? `2px solid ${st.accent}` : "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: st.accent }}>{st.order}</span>
                  {isActive && <span style={{ fontSize: "10px", fontWeight: 800, padding: "2px 6px", borderRadius: "999px", backgroundColor: st.accent, color: "#fff" }}>현재 판정</span>}
                </div>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{st.title}</div>
                <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px", lineHeight: 1.4 }}>{st.condition}</div>
              </div>
            );
          })}
        </div>
      </div>

      {probs && (
        <div style={cardStyle}>
          <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#0f172a", marginBottom: "12px" }}>심층 정신건강 리포트 만들기</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
            {CONTEXT_OPTIONS.map((i) => (
              <button key={i.id} type="button" onClick={() => setSelectedContext(selectedContext === i.id ? null : i.id)} style={{ padding: "6px 12px", borderRadius: "999px", fontSize: "12px", fontWeight: 600, border: "1px solid #cbd5e1", backgroundColor: selectedContext === i.id ? "#4f46e5" : "#f8fafc", color: selectedContext === i.id ? "#fff" : "#334155", cursor: "pointer" }}>{i.label}</button>
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "16px" }}>
            {BEHAVIOR_OPTIONS.map((i) => {
              const a = selectedBehaviors.includes(i.id);
              return <button key={i.id} type="button" onClick={() => toggleBehavior(i.id)} style={{ padding: "6px 12px", borderRadius: "999px", fontSize: "12px", fontWeight: 600, border: "1px solid #cbd5e1", backgroundColor: a ? "#0f172a" : "#fff", color: a ? "#fff" : "#334155", cursor: "pointer" }}>{a ? "✓ " : "+ "}{i.label}</button>;
            })}
          </div>
          <button type="button" onClick={handleGenerateReport} style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "#4f46e5", color: "#fff", fontSize: "14px", fontWeight: 700, border: "none", cursor: "pointer" }}>리포트 생성 및 캘린더 저장</button>
          {report && (
            <div style={{ marginTop: "16px", padding: "16px", borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{ padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: 800, backgroundColor: "#4f46e5", color: "#fff" }}>{report.stageLabel}</span>
                  <span style={{ padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: 700, backgroundColor: "#eef2ff", color: "#3730a3" }}>{report.statusTitle}</span>
                </div>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>스트레스 {report.stressScore}/100</span>
              </div>
              <p style={{ fontSize: "14px", color: "#1e293b", lineHeight: 1.5 }}>{report.summary}</p>
              <div style={{ padding: "10px", borderRadius: "8px", backgroundColor: "#fff", fontSize: "12px", color: "#334155" }}><strong>교차 분석:</strong> {report.behavioralInsight}</div>
              <div style={{ padding: "10px 12px", borderRadius: "8px", backgroundColor: "#fff", fontSize: "12px", color: "#334155" }}>
                <strong style={{ display: "block", marginBottom: "4px", color: "#0f172a" }}>권장 케어 행동:</strong>
                {report.careAction.map((act, idx) => <div key={idx} style={{ marginTop: "3px" }}>• {act}</div>)}
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>📅 반려견 마음 캘린더</h4>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button type="button" onClick={() => moveMonth(-1)} style={{ padding: "4px 8px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", fontSize: "12px", cursor: "pointer" }}>◀</button>
              <span style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>{viewYear}.{String(viewMonth + 1).padStart(2, "0")}</span>
              <button type="button" onClick={() => moveMonth(1)} style={{ padding: "4px 8px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", fontSize: "12px", cursor: "pointer" }}>▶</button>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px", textAlign: "center", fontSize: "11px", fontWeight: 700, color: "#94a3b8", marginBottom: "6px" }}>
            {["일", "월", "화", "수", "목", "금", "토"].map((w) => <div key={w}>{w}</div>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px" }}>
            {calendarDays.map((day, idx) => {
              if (!day) return <div key={`e-${idx}`} style={{ height: "44px" }} />;
              const dKey = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const latest = (logsByDate[dKey] || [])[0];
              const isSel = selectedDateKey === dKey;
              return (
                <button key={dKey} type="button" onClick={() => setSelectedDateKey(dKey)} style={{ height: "44px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "4px", borderRadius: "8px", border: isSel ? "2px solid #4f46e5" : "1px solid #f1f5f9", backgroundColor: isSel ? "#eef2ff" : "#f8fafc", fontSize: "12px", fontWeight: isSel ? 700 : 500, color: "#1e293b", cursor: "pointer" }}>
                  <span>{day}</span>
                  {latest ? <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: sevColor[latest.severity] }} /> : <span style={{ height: "8px" }} />}
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: "14px", padding: "12px", borderRadius: "12px", backgroundColor: "#f8fafc", fontSize: "12px" }}>
            <p style={{ fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>{selectedDateKey} 기록 ({selectedDayLogs.length}건)</p>
            {selectedDayLogs.length === 0 ? <p style={{ color: "#94a3b8" }}>저장된 리포트가 없습니다.</p> : selectedDayLogs.map((it) => (
              <div key={it.id} style={{ marginBottom: "6px", padding: "8px", borderRadius: "8px", border: "1px solid #e2e8f0", backgroundColor: "#fff" }}>
                {it.stageLabel && <div style={{ fontSize: "11px", fontWeight: 800, color: "#4f46e5", marginBottom: "2px" }}>{it.stageLabel}</div>}
                <strong style={{ color: "#0f172a" }}>{it.statusTitle}</strong> <span style={{ color: "#4f46e5", fontWeight: 700 }}>({it.stressScore}점)</span>
                <p style={{ color: "#475569", marginTop: "4px" }}>{it.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>📊 {viewYear}년 월별 스트레스 추이</h4>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "11px", color: "#64748b" }}>0~100 (낮을수록 안정)</span>
              {history.length > 0 && <button type="button" onClick={handleResetLogs} style={{ padding: "4px 10px", borderRadius: "8px", border: "1px solid #fecdd3", backgroundColor: "#fff1f2", color: "#e11d48", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}>기록 초기화</button>}
            </div>
          </div>
          <div style={{ height: "200px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "6px", padding: "24px 10px 10px", borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #f1f5f9" }}>
            {monthlyStats.map((s) => {
              const bg = s.avg === 0 ? "#cbd5e1" : s.avg >= 75 ? "#f43f5e" : s.avg >= 45 ? "#f59e0b" : "#10b981";
              const barH = s.count === 0 ? 10 : Math.max(20, Math.round((s.avg / 100) * 145));
              return (
                <div key={s.month} style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end" }}>
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>{s.count > 0 ? s.avg : "-"}</span>
                  <div style={{ width: "100%", maxWidth: "22px", height: `${barH}px`, backgroundColor: bg, borderRadius: "4px 4px 0 0", transition: "height 0.3s" }} />
                  <span style={{ fontSize: "10px", color: "#64748b", marginTop: "6px" }}>{s.month}월</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <VetSummaryCard history={history} viewYear={viewYear} viewMonth={viewMonth} />
    </div>
  );
}