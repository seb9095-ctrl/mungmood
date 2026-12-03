'use client';
import { useState } from 'react';
import { analyzeDogMood } from '@/lib/model';
export default function ParityPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    const refs = await (await fetch('/parity/parity_reference.json')).json();
    const out = [];
    for (const r of refs) {
      const blob = await (await fetch('/parity/' + r.file)).blob();
      const res = await analyzeDogMood(new File([blob], r.file, { type: 'image/jpeg' }));
      const maxDiff = Math.max(...(['sad','angry','relaxed','happy'] as const).map(k => Math.abs(res.probs[k] - r.probs[k])));
      out.push({ file: r.file, ptPred: r.pred, onnxPred: res.mood, maxDiff, pass: maxDiff < 0.01 });
    }
    setRows(out); setBusy(false);
  }
  return (<div className='p-6 max-w-2xl mx-auto'><h1 className='text-xl font-bold mb-4'>Parity Check (&lt; 0.01)</h1><button onClick={run} disabled={busy} className='px-4 py-2 bg-blue-600 text-white rounded mb-4'>{busy ? 'Running...' : 'Run 10 Tests'}</button><table className='w-full border text-sm'><thead><tr className='bg-gray-100'><th>File</th><th>PT</th><th>ONNX</th><th>Max Diff</th><th>Status</th></tr></thead><tbody>{rows.map(r => (<tr key={r.file} className='border-t text-center'><td>{r.file}</td><td>{r.ptPred}</td><td>{r.onnxPred}</td><td>{r.maxDiff.toFixed(5)}</td><td>{r.pass ? 'PASS' : 'FAIL'}</td></tr>))}</tbody></table></div>);
}
