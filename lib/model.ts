import * as ort from 'onnxruntime-web';
import { preprocessImage } from './preprocess';
import { postprocessLogits, PredictionResult } from './postprocess';
ort.env.wasm.wasmPaths = '/';
let s: ort.InferenceSession | null = null; async function getSession() { if (s === null) s = await ort.InferenceSession.create('/models/mungmood.onnx', { executionProviders: ['wasm'] }); return s; }
export async function analyzeDogMood(file: File): Promise<PredictionResult> { const m = await getSession(); const t = new ort.Tensor('float32', await preprocessImage(file), [1, 3, 224, 224]); const o = await m.run({ [m.inputNames[0]]: t }); return postprocessLogits(Array.from(o[m.outputNames[0]].data as Float32Array), false); }
