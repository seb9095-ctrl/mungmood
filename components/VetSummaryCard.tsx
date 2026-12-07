"use client";
import React, { useMemo, useState } from "react";

export interface VetLogItem {
  id: string;
  dateKey: string;
  displayDate: string;
  statusTitle: string;
  summary: string;
  stressScore: number;
}

interface Props {
  history: VetLogItem[];
  viewYear: number;
  viewMonth: number;
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = "";
  for (const ch of chars) {
    const testLine = line + ch;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export default function VetSummaryCard({ history, viewYear, viewMonth }: Props) {
  const [toast, setToast] = useState<string | null>(null);
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;

  const stats = useMemo(() => {
    const logs = history.filter((h) => h.dateKey.startsWith(monthPrefix));
    if (logs.length === 0) return null;
    const avg = Math.round(logs.reduce((acc, cur) => acc + cur.stressScore, 0) / logs.length);
    const highest = logs.reduce((a, b) => (b.stressScore > a.stressScore ? b : a));
    const lowest = logs.reduce((a, b) => (b.stressScore < a.stressScore ? b : a));
    const recentNotes = logs.slice(0, 3);
    return { count: logs.length, avg, highest, lowest, recentNotes };
  }, [history, monthPrefix]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const renderReportCanvas = (): HTMLCanvasElement | null => {
    if (!stats) return null;
    const tempCanvas = document.createElement("canvas");
    const tempCtx = tempCanvas.getContext("2d");
    if (!tempCtx) return null;

    const width = 760;
    const innerWidth = width - 56;
    const noteFont = "13px sans-serif";
    tempCtx.font = noteFont;

    const noteBlocks = stats.recentNotes.map((item) => {
      const header = `[${item.dateKey}] ${item.statusTitle} (${item.stressScore}점)`;
      const headerLines = wrapCanvasText(tempCtx, header, innerWidth - 24);
      const bodyLines = wrapCanvasText(tempCtx, item.summary, innerWidth - 24);
      const boxHeight = 16 + headerLines.length * 18 + bodyLines.length * 18 + 10;
      return { headerLines, bodyLines, boxHeight };
    });

    const notesTotalHeight = noteBlocks.reduce((sum, b) => sum + b.boxHeight + 10, 0);
    const height = Math.max(480, 260 + notesTotalHeight + 44);
    const scale = 2;

    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#4f46e5";
    ctx.fillRect(0, 0, width, 78);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("멍무드(MungMood) 동물병원 · 행동상담용 월간 리포트", 28, 36);
    ctx.font = "13px sans-serif";
    ctx.fillStyle = "#e0e7ff";
    ctx.fillText(`대상 기간: ${viewYear}년 ${viewMonth + 1}월  |  총 기록 ${stats.count}건`, 28, 60);

    const boxGap = 14;
    const boxW = (innerWidth - boxGap * 2) / 3;
    const boxH = 104;
    const boxY = 98;

    const drawBox = (x: number, title: string, value: string, sub: string, color: string) => {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(x, boxY, boxW, boxH);
      ctx.strokeStyle = "#e2e8f0";
      ctx.strokeRect(x, boxY, boxW, boxH);

      ctx.fillStyle = "#64748b";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(title, x + 14, boxY + 24);

      ctx.fillStyle = color;
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(value, x + 14, boxY + 54);

      ctx.fillStyle = "#475569";
      ctx.font = "11px sans-serif";
      const subLines = wrapCanvasText(ctx, sub, boxW - 24);
      ctx.fillText(subLines[0] || "", x + 14, boxY + 78);
      if (subLines[1]) {
        ctx.fillText(subLines[1], x + 14, boxY + 93);
      }
    };

    const avgColor = stats.avg >= 75 ? "#f43f5e" : stats.avg >= 45 ? "#f59e0b" : "#10b981";
    drawBox(
      28,
      "월평균 스트레스",
      `${stats.avg} / 100점`,
      stats.avg >= 75 ? "주의 필요" : stats.avg >= 45 ? "관찰 권장" : "안정적 상태",
      avgColor
    );
    drawBox(
      28 + boxW + boxGap,
      "최고 스트레스 기록",
      `${stats.highest.stressScore}점`,
      `${stats.highest.dateKey} (${stats.highest.statusTitle})`,
      "#f43f5e"
    );
    drawBox(
      28 + (boxW + boxGap) * 2,
      "최저 스트레스 기록",
      `${stats.lowest.stressScore}점`,
      `${stats.lowest.dateKey} (${stats.lowest.statusTitle})`,
      "#10b981"
    );

    let curY = boxY + boxH + 28;
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("최신 관찰 메모 요약 (최근 3건)", 28, curY);
    curY += 14;

    ctx.font = noteFont;
    noteBlocks.forEach((block) => {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(28, curY, innerWidth, block.boxHeight);
      ctx.strokeStyle = "#e2e8f0";
      ctx.strokeRect(28, curY, innerWidth, block.boxHeight);

      let textY = curY + 20;
      ctx.fillStyle = "#4f46e5";
      ctx.font = "bold 12px sans-serif";
      block.headerLines.forEach((hl) => {
        ctx.fillText(hl, 40, textY);
        textY += 18;
      });

      ctx.fillStyle = "#334155";
      ctx.font = "12px sans-serif";
      block.bodyLines.forEach((bl) => {
        ctx.fillText(bl, 40, textY);
        textY += 18;
      });

      curY += block.boxHeight + 10;
    });

    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px sans-serif";
    ctx.fillText("멍무드(MungMood) 생성 리포트 • 수의사 및 반려동물 행동 전문가 상담 참고용", 28, height - 16);
    return canvas;
  };

  const handleDownloadPng = () => {
    const canvas = renderReportCanvas();
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `멍무드_상담리포트_${monthPrefix}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("PNG 리포트 이미지가 저장되었습니다!");
  };

  const handleCopyImage = async () => {
    const canvas = renderReportCanvas();
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showToast("리포트 이미지가 클립보드에 복사되었습니다!");
      } catch {
        showToast("클립보드 복사가 제한된 환경입니다. [PNG 저장] 버튼을 이용해 주세요.");
      }
    });
  };

  return (
    <div style={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
        <div>
          <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>🏥 동물병원 · 행동상담용 월간 요약 리포트</h4>
          <p style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
            {viewYear}년 {viewMonth + 1}월 기록을 수의사·전문가에게 바로 보여줄 수 있는 카드 이미지로 내보냅니다.
          </p>
        </div>
        {stats && (
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              onClick={handleCopyImage}
              style={{ padding: "8px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
            >
              📋 이미지 복사
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              style={{ padding: "8px 14px", borderRadius: "10px", border: "none", backgroundColor: "#4f46e5", color: "#ffffff", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
            >
              📥 PNG 저장
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div style={{ marginBottom: "12px", padding: "10px 14px", borderRadius: "10px", backgroundColor: "#eef2ff", color: "#3730a3", fontSize: "12px", fontWeight: 700 }}>
          ✓ {toast}
        </div>
      )}

      {!stats ? (
        <div style={{ padding: "24px", borderRadius: "12px", backgroundColor: "#f8fafc", textAlign: "center", fontSize: "13px", color: "#94a3b8" }}>
          {viewYear}년 {viewMonth + 1}월에는 아직 저장된 기록이 없습니다. 상단에서 리포트를 생성해 캘린더에 저장해 보세요!
        </div>
      ) : (
        <div style={{ padding: "18px", borderRadius: "14px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "12px", marginBottom: "16px" }}>
            <div style={{ padding: "12px", borderRadius: "10px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>월평균 스트레스 ({stats.count}건)</span>
              <div style={{ fontSize: "20px", fontWeight: 800, color: "#4f46e5", marginTop: "4px" }}>
                {stats.avg}점 <span style={{ fontSize: "12px", fontWeight: 500, color: "#64748b" }}>/ 100</span>
              </div>
            </div>
            <div style={{ padding: "12px", borderRadius: "10px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>최고 스트레스 기록일</span>
              <div style={{ fontSize: "16px", fontWeight: 800, color: "#f43f5e", marginTop: "4px" }}>
                {stats.highest.stressScore}점 <span style={{ fontSize: "11px", fontWeight: 500, color: "#475569" }}>({stats.highest.dateKey})</span>
              </div>
            </div>
            <div style={{ padding: "12px", borderRadius: "10px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>최저 스트레스 기록일</span>
              <div style={{ fontSize: "16px", fontWeight: 800, color: "#10b981", marginTop: "4px" }}>
                {stats.lowest.stressScore}점 <span style={{ fontSize: "11px", fontWeight: 500, color: "#475569" }}>({stats.lowest.dateKey})</span>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>최신 관찰 메모 요약</span>
            {stats.recentNotes.map((n) => (
              <div key={n.id} style={{ padding: "8px 12px", borderRadius: "8px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", fontSize: "12px", color: "#334155" }}>
                <strong style={{ color: "#4f46e5" }}>[{n.dateKey}] {n.statusTitle} ({n.stressScore}점):</strong> {n.summary}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
