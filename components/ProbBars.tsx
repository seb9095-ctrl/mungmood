import React from 'react';
import { MOOD_CONFIG, MOOD_ORDER, MoodType } from '@/lib/tips';

export default function ProbBars({ probs }: { probs: Record<MoodType, number> }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '16px 0' }}>
      {MOOD_ORDER.map((k) => {
        const info = MOOD_CONFIG[k];
        const rawPct = (probs[k] ?? 0) * 100;
        const pctText = rawPct.toFixed(1);
        const barWidth = rawPct > 0 ? Math.max(rawPct, 2) : 0;
        return (
          <div key={k} style={{ fontSize: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontWeight: 600, color: '#334155' }}>
                {info.emoji} {info.label}
              </span>
              <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                {pctText}%
              </span>
            </div>
            <div style={{ width: '100%', height: '10px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${barWidth}%`,
                  height: '100%',
                  backgroundColor: info.hexColor,
                  borderRadius: '999px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
