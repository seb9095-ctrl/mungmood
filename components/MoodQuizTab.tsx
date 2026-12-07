"use client";
import React, { useState } from "react";
import { analyzeDogMood } from "@/lib/model";
import { MOOD_CONFIG, MOOD_ORDER } from "@/lib/tips";

type MoodKey = (typeof MOOD_ORDER)[number];

interface QuizItem {
  id: number;
  title: string;
  cues: string[];
  situation: string;
  answer: MoodKey;
  explanation: string;
  svgType: "happy" | "sad" | "angry" | "relaxed";
}

const QUIZ_BANK: QuizItem[] = [
  {
    id: 1,
    title: "입을 살짝 벌리고 혀가 옆으로 살짝 나온 표정",
    cues: ["귀가 뒤로 젖혀지지 않고 자연스러움", "눈매가 부드럽고 반달 모양", "입꼬리가 올라가며 헐떡임이 편안함"],
    situation: "산책을 마치고 집 거실 러그 위에 배를 대고 엎드려 보호자를 바라보고 있습니다.",
    answer: "happy",
    explanation: "입꼬리가 올라가고 얼굴 근육에 긴장이 없는 전형적인 '행복/즐거움'의 미소 표정입니다.",
    svgType: "happy",
  },
  {
    id: 2,
    title: "하품을 크게 하고 코를 핥으며 시선을 회피함",
    cues: ["졸리지 않은데 하품을 반복함", "눈의 흰자(고래눈)가 살짝 보임", "고개를 옆으로 돌리며 시선을 피함"],
    situation: "처음 보는 낯선 사람이 머리 위에서 손을 뻗어 쓰다듬으려 할 때 보인 행동입니다.",
    answer: "sad",
    explanation: "초보 견주가 '졸린가?'라고 오해하기 쉬운 대표적인 카밍 시그널입니다. 긴장과 불안, 불편함을 달래려는 표현입니다.",
    svgType: "sad",
  },
  {
    id: 3,
    title: "콧등에 주름이 잡히고 시선이 한곳에 고정됨",
    cues: ["귀가 앞쪽으로 바짝 섰거나 뒤로 꽉 젖혀짐", "입술이 굳게 다물리거나 윗입술이 살짝 들림", "몸 전체가 뻣뻣하게 얼어붙음"],
    situation: "좋아하는 개껌을 씹고 있는데 다른 강아지가 30cm 앞까지 다가온 상황입니다.",
    answer: "angry",
    explanation: "소유욕이나 방어 본능으로 인한 강한 경고 신호입니다. 이 단계에서 거리를 두지 않으면 으르렁거림이나 입질로 이어질 수 있습니다.",
    svgType: "angry",
  },
  {
    id: 4,
    title: "눈을 지그시 감았다 뜨며 귀가 옆으로 편안히 퍼짐",
    cues: ["눈꺼풀이 무겁고 천천히 깜빡임", "턱을 앞발 위에 괴고 호흡이 길고 일정함", "주변 소리에 크게 반응하지 않음"],
    situation: "주말 오후 햇살이 들어오는 소파 옆에서 보호자 발에 몸을 기댄 상태입니다.",
    answer: "relaxed",
    explanation: "주변 환경을 완전히 신뢰하고 경계심을 푼 '편안함/안정' 상태입니다. 휴식을 방해하지 않고 지켜봐 주는 것이 좋습니다.",
    svgType: "relaxed",
  },
  {
    id: 5,
    title: "꼬리를 낮게 내리고 입을 꾹 다문 채 문 앞을 서성임",
    cues: ["귀가 뒤로 바짝 눕고 몸을 웅크림", "꼬리가 다리 사이로 내려감", "작은 소리에도 움찔하며 낑낑거림"],
    situation: "보호자가 외출복을 입고 현관문 앞에서 열쇠를 챙기고 있을 때의 모습입니다.",
    answer: "sad",
    explanation: "분리불안이나 위축감을 느낄 때 나타나는 표정입니다. 흥분시키지 말고 차분하게 인사한 뒤 짧은 외출 연습부터 시작하는 것이 좋습니다.",
    svgType: "sad",
  },
];

function DogFaceIllustration({ type }: { type: QuizItem["svgType"] }) {
  return (
    <svg viewBox="0 0 200 150" style={{ width: "160px", height: "120px", margin: "0 auto", display: "block" }}>
      <rect x="10" y="10" width="180" height="130" rx="20" fill="#eef2ff" />
      {type === "angry" ? (
        <>
          <polygon points="48,55 32,20 75,38" fill="#92400e" />
          <polygon points="152,55 168,20 125,38" fill="#92400e" />
        </>
      ) : type === "sad" ? (
        <>
          <ellipse cx="44" cy="72" rx="14" ry="26" transform="rotate(18 44 72)" fill="#92400e" />
          <ellipse cx="156" cy="72" rx="14" ry="26" transform="rotate(-18 156 72)" fill="#92400e" />
        </>
      ) : (
        <>
          <ellipse cx="48" cy="58" rx="15" ry="24" transform="rotate(-15 48 58)" fill="#92400e" />
          <ellipse cx="152" cy="58" rx="15" ry="24" transform="rotate(15 152 58)" fill="#92400e" />
        </>
      )}
      <circle cx="100" cy="78" r="46" fill="#f59e0b" />
      <ellipse cx="100" cy="92" rx="24" ry="19" fill="#fef3c7" />
      {type === "happy" && (
        <>
          <path d="M76 66 Q83 58 90 66" stroke="#1e293b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M110 66 Q117 58 124 66" stroke="#1e293b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M86 96 Q100 112 114 96" stroke="#1e293b" strokeWidth="3" fill="#fda4af" />
        </>
      )}
      {type === "sad" && (
        <>
          <circle cx="83" cy="68" r="5" fill="#1e293b" />
          <circle cx="117" cy="68" r="5" fill="#1e293b" />
          <path d="M75 58 L90 62" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M125 58 L110 62" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M88 103 Q100 95 112 103" stroke="#1e293b" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}
      {type === "angry" && (
        <>
          <circle cx="83" cy="68" r="4.5" fill="#1e293b" />
          <circle cx="117" cy="68" r="4.5" fill="#1e293b" />
          <path d="M75 61 L91 66" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M125 61 L109 66" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M86 102 L94 97 L100 102 L106 97 L114 102" stroke="#1e293b" strokeWidth="2.5" fill="none" />
        </>
      )}
      {type === "relaxed" && (
        <>
          <path d="M76 68 Q83 73 90 68" stroke="#1e293b" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M110 68 Q117 73 124 68" stroke="#1e293b" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M90 98 Q100 103 110 98" stroke="#1e293b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="100" cy="85" rx="7" ry="5" fill="#1e293b" />
    </svg>
  );
}

export default function MoodQuizTab() {
  const [mode, setMode] = useState<"preset" | "custom">("preset");

  // Mode 1: 기본 퀴즈 상태
  const [qIdx, setQIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<MoodKey | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  // Mode 2: 내 강아지 사진 퀴즈 상태
  const [myFile, setMyFile] = useState<File | null>(null);
  const [myPreview, setMyPreview] = useState<string | null>(null);
  const [myGuess, setMyGuess] = useState<MoodKey | null>(null);
  const [checking, setChecking] = useState(false);
  const [aiResult, setAiResult] = useState<{ label: MoodKey; confidence: number } | null>(null);
  const [customError, setCustomError] = useState<string | null>(null);

  const currentQ = QUIZ_BANK[qIdx];

  const handleSelectChoice = (choice: MoodKey) => {
    if (selectedChoice) return;
    setSelectedChoice(choice);
    if (choice === currentQ.answer) setScore((s) => s + 1);
  };

  const handleNextQuestion = () => {
    if (qIdx + 1 < QUIZ_BANK.length) {
      setQIdx((i) => i + 1);
      setSelectedChoice(null);
    } else {
      setFinished(true);
    }
  };

  const handleRestartPreset = () => {
    setQIdx(0);
    setSelectedChoice(null);
    setScore(0);
    setFinished(false);
  };

  const handleMyFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCustomError(null);
    setAiResult(null);
    if (myPreview) URL.revokeObjectURL(myPreview);
    setMyFile(f);
    setMyPreview(URL.createObjectURL(f));
  };

  const handleCheckMyPhoto = async () => {
    if (!myFile || !myGuess) return;
    setChecking(true);
    setCustomError(null);
    try {
      const res: any = await analyzeDogMood(myFile);
      const topLabel = (res.label || res.mood || res.topMood) as MoodKey;
      const probs = res.probs || res.probabilities || {};
      const conf = Math.round(((probs[topLabel] ?? res.confidence ?? 0.8) as number) * 100);
      setAiResult({ label: topLabel, confidence: conf });
    } catch {
      setCustomError("사진 분석 중 오류가 발생했습니다. 다른 사진으로 다시 시도해 주세요.");
    } finally {
      setChecking(false);
    }
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "24px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ textAlign: "center", maxWidth: "640px", margin: "0 auto" }}>
        <h1 style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginBottom: "8px" }}>
          🎯 초보 견주 강아지 표정 퀴즈
        </h1>
        <p style={{ fontSize: "14px", color: "#475569" }}>
          귀, 눈, 입 모양 단서를 보고 강아지의 진짜 기분을 맞추는 연습을 해보세요!
        </p>
      </div>

      {/* 모드 선택 버튼 */}
      <div style={{ display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setMode("preset")}
          style={{
            padding: "10px 18px",
            borderRadius: "12px",
            fontSize: "14px",
            fontWeight: 700,
            border: mode === "preset" ? "2px solid #4f46e5" : "1px solid #cbd5e1",
            backgroundColor: mode === "preset" ? "#4f46e5" : "#ffffff",
            color: mode === "preset" ? "#ffffff" : "#334155",
            cursor: "pointer",
          }}
        >
          1. 표정 단서 문제 풀기 ({QUIZ_BANK.length}문제)
        </button>
        <button
          type="button"
          onClick={() => setMode("custom")}
          style={{
            padding: "10px 18px",
            borderRadius: "12px",
            fontSize: "14px",
            fontWeight: 700,
            border: mode === "custom" ? "2px solid #4f46e5" : "1px solid #cbd5e1",
            backgroundColor: mode === "custom" ? "#4f46e5" : "#ffffff",
            color: mode === "custom" ? "#ffffff" : "#334155",
            cursor: "pointer",
          }}
        >
          2. 내 강아지 사진 올리고 맞추기
        </button>
      </div>

      {mode === "preset" ? (
        <div style={{ ...cardStyle, maxWidth: "680px", width: "100%", margin: "0 auto" }}>
          {finished ? (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div style={{ fontSize: "40px", marginBottom: "10px" }}>🏆</div>
              <h3 style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginBottom: "8px" }}>
                퀴즈 완료! {QUIZ_BANK.length}문제 중 {score}문제 정답
              </h3>
              <p style={{ fontSize: "14px", color: "#475569", marginBottom: "20px" }}>
                {score === QUIZ_BANK.length
                  ? "완벽합니다! 우리 강아지의 카밍 시그널까지 정확히 읽으시네요."
                  : score >= 3
                  ? "훌륭해요! 헷갈리기 쉬운 카밍 시그널만 한 번 더 복습해 보세요."
                  : "좋은 시작이에요! 해설의 귀·눈·입 포인트를 기억하면 금방 늘어요."}
              </p>
              <button
                type="button"
                onClick={handleRestartPreset}
                style={{ padding: "12px 24px", borderRadius: "12px", backgroundColor: "#4f46e5", color: "#fff", fontWeight: 700, border: "none", cursor: "pointer" }}
              >
                처음부터 다시 풀기
              </button>
            </div>
          ) : (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <span style={{ padding: "4px 10px", borderRadius: "999px", backgroundColor: "#eef2ff", color: "#4f46e5", fontSize: "12px", fontWeight: 700 }}>
                  문제 {qIdx + 1} / {QUIZ_BANK.length}
                </span>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#64748b" }}>현재 점수: {score}점</span>
              </div>

              <DogFaceIllustration type={currentQ.svgType} />

              <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#0f172a", marginTop: "14px", marginBottom: "10px", textAlign: "center" }}>
                {currentQ.title}
              </h3>

              <div style={{ padding: "14px", borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", marginBottom: "16px", fontSize: "13px" }}>
                <p style={{ fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>👀 관찰 포인트</p>
                <ul style={{ paddingLeft: "18px", color: "#334155", marginBottom: "8px" }}>
                  {currentQ.cues.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
                <p style={{ color: "#475569" }}>
                  <strong>상황:</strong> {currentQ.situation}
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px" }}>
                {MOOD_ORDER.map((m) => {
                  const isPicked = selectedChoice === m;
                  const isCorrect = currentQ.answer === m;
                  let bg = "#ffffff";
                  let border = "1px solid #cbd5e1";
                  if (selectedChoice) {
                    if (isCorrect) {
                      bg = "#ecfdf5";
                      border = "2px solid #10b981";
                    } else if (isPicked) {
                      bg = "#fff1f2";
                      border = "2px solid #f43f5e";
                    }
                  }
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSelectChoice(m)}
                      style={{
                        padding: "12px",
                        borderRadius: "12px",
                        backgroundColor: bg,
                        border,
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "#0f172a",
                        cursor: selectedChoice ? "default" : "pointer",
                      }}
                    >
                      {MOOD_CONFIG[m].emoji} {MOOD_CONFIG[m].label}
                    </button>
                  );
                })}
              </div>

              {selectedChoice && (
                <div style={{ marginTop: "16px", padding: "14px", borderRadius: "12px", backgroundColor: selectedChoice === currentQ.answer ? "#ecfdf5" : "#fff1f2", border: "1px solid #e2e8f0" }}>
                  <p style={{ fontSize: "14px", fontWeight: 800, color: selectedChoice === currentQ.answer ? "#047857" : "#be123c", marginBottom: "6px" }}>
                    {selectedChoice === currentQ.answer
                      ? `🎉 정답입니다! (${MOOD_CONFIG[currentQ.answer].label})`
                      : `😅 아쉬워요! 정답은 '${MOOD_CONFIG[currentQ.answer].emoji} ${MOOD_CONFIG[currentQ.answer].label}' 입니다.`}
                  </p>
                  <p style={{ fontSize: "13px", color: "#1e293b", lineHeight: 1.5, marginBottom: "12px" }}>{currentQ.explanation}</p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    style={{ width: "100%", padding: "11px", borderRadius: "10px", backgroundColor: "#4f46e5", color: "#fff", fontWeight: 700, border: "none", cursor: "pointer" }}
                  >
                    {qIdx + 1 < QUIZ_BANK.length ? "다음 문제로 넘어가기 →" : "최종 결과 확인하기"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div style={{ ...cardStyle, maxWidth: "680px", width: "100%", margin: "0 auto" }}>
          <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>
            📸 내 강아지 사진으로 감정 맞추기 도전
          </h3>
          <p style={{ fontSize: "13px", color: "#475569", marginBottom: "16px" }}>
            강아지 사진을 올리고 보호자님이 생각하는 기분을 먼저 고른 뒤, AI 분석 결과와 일치하는지 확인해 보세요!
          </p>

          <label style={{ display: "block", padding: "20px", borderRadius: "12px", border: "2px dashed #cbd5e1", backgroundColor: "#f8fafc", textAlign: "center", cursor: "pointer", marginBottom: "16px" }}>
            <input type="file" accept="image/jpeg,image/png" onChange={handleMyFileChange} style={{ display: "none" }} />
            {myPreview ? (
              <img src={myPreview} alt="내 강아지" style={{ maxHeight: "220px", margin: "0 auto", borderRadius: "10px" }} />
            ) : (
              <span style={{ fontSize: "14px", fontWeight: 600, color: "#4f46e5" }}>+ 클릭해서 강아지 사진 업로드 (JPG / PNG)</span>
            )}
          </label>

          <p style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", marginBottom: "8px" }}>
            Step 1. 지금 사진 속 강아지의 기분은 무엇일까요?
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", marginBottom: "16px" }}>
            {MOOD_ORDER.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMyGuess(m);
                  setAiResult(null);
                }}
                style={{
                  padding: "12px",
                  borderRadius: "12px",
                  border: myGuess === m ? "2px solid #4f46e5" : "1px solid #cbd5e1",
                  backgroundColor: myGuess === m ? "#eef2ff" : "#ffffff",
                  fontSize: "14px",
                  fontWeight: 700,
                  color: "#0f172a",
                  cursor: "pointer",
                }}
              >
                {MOOD_CONFIG[m].emoji} {MOOD_CONFIG[m].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!myFile || !myGuess || checking}
            onClick={handleCheckMyPhoto}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "12px",
              backgroundColor: !myFile || !myGuess ? "#cbd5e1" : "#4f46e5",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 700,
              border: "none",
              cursor: !myFile || !myGuess ? "not-allowed" : "pointer",
            }}
          >
            {checking ? "AI가 표정을 분석하고 있어요..." : "Step 2. 내 선택이 정답인지 확인하기"}
          </button>

          {customError && <p style={{ marginTop: "12px", fontSize: "13px", color: "#e11d48" }}>{customError}</p>}

          {aiResult && myGuess && (
            <div style={{ marginTop: "16px", padding: "16px", borderRadius: "12px", backgroundColor: aiResult.label === myGuess ? "#ecfdf5" : "#fffbeb", border: "1px solid #e2e8f0" }}>
              <p style={{ fontSize: "16px", fontWeight: 800, color: aiResult.label === myGuess ? "#047857" : "#b45309", marginBottom: "6px" }}>
                {aiResult.label === myGuess
                  ? `🎯 대단해요! AI 분석 결과와 정확히 일치합니다!`
                  : `🤔 AI는 조금 다르게 분석했어요!`}
              </p>
              <p style={{ fontSize: "13px", color: "#1e293b", lineHeight: 1.6 }}>
                • <strong>보호자님 선택:</strong> {MOOD_CONFIG[myGuess].emoji} {MOOD_CONFIG[myGuess].label}
                <br />• <strong>MungMood AI 분석:</strong> {MOOD_CONFIG[aiResult.label]?.emoji} {MOOD_CONFIG[aiResult.label]?.label} (신뢰도 {aiResult.confidence}%)
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
