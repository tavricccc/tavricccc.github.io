// Reads a ```visual block at build time, so a mistake stops the build instead of reaching readers.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import katex from 'katex';
import { transformSync } from 'rolldown/utils';
import { parse } from 'yaml';
import { splitFront } from './notes.mjs';

/** Each kind and the height it gets unless the block asks for another. */
const HEIGHTS = {
  chart: () => 380,
  diagram: ({ layout, nodes }) => (layout !== 'flow' ? 380 : nodes.length > 4 ? 320 : 240),
  architecture: () => 460,
  timeline: () => 280,
  compare: ({ rows }) => 90 + 56 * rows.length,
  points: ({ items }) => 70 + 86 * items.length,
  passage: () => 300,
  code: () => 400,
  quiz: () => 420,
  sketch: () => 480,
  jsx: () => 480,
};
const REQUIRED = {
  chart: ['type', 'labels', 'series'], diagram: ['layout', 'nodes', 'edges'], architecture: ['nodes', 'edges'],
  timeline: ['events'], compare: ['columns', 'rows'], points: ['items'], passage: ['text'], code: ['lines', 'states'], quiz: ['questions'],
};
const ICONS = new Set(
  [...readFileSync(join(process.cwd(), 'src/kit/icons.ts'), 'utf8').matchAll(/^\s*["']?([\w-]+)["']?:\s*['"`]/gm)].map((m) => m[1]),
);

/** Returns what the page needs to run the visual: kind, height, steps and either a spec or code. */
export function readVisual(meta, source) {
  const [kind, ...options] = (meta ?? '').trim().split(/\s+/);
  if (!HEIGHTS[kind]) throw new Error(`不認得的視覺種類「${kind}」，可用的有：${Object.keys(HEIGHTS).join('、')}`);
  const asked = options.join(' ').match(/height=(\d+)/)?.[1];
  const height = (spec) => (asked ? `${asked}px` : `${HEIGHTS[kind](spec)}px`);
  // Drawings are written as code, with their steps in a header; everything else is YAML.
  if (kind === 'jsx' || kind === 'sketch') {
    const { data, body } = splitFront(source);
    const steps = readSteps(data.steps);
    if (kind === 'jsx') {
      const scene = body.match(/<Scene\s+w=\{(\d+)\}\s+h=\{(\d+)\}/);
      return { kind, height: asked || !scene ? height() : picture(scene, /<Controls\b/.test(body) ? 76 : 16), steps, title: data.title, js: compile(body) };
    }
    if (!/^\s*<svg\b[\s\S]*<\/svg>\s*$/.test(body)) throw new Error('sketch 的內容要是一個完整的 <svg>');
    const box = body.match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/);
    if (!box) throw new Error('sketch 的 <svg> 要有 viewBox');
    return { kind, height: asked ? height() : picture(box, data.title ? 44 : 16), steps, spec: { title: data.title, alt: data.alt ?? data.title ?? '', svg: body } };
  }
  const { steps, ...spec } = parse(source) ?? {};
  for (const field of REQUIRED[kind]) if (spec[field] == null) throw new Error(`${kind} 少了 ${field}`);
  if (kind === 'quiz') spec.questions.forEach(checkQuestion);
  checkIcons(spec);
  return { kind, height: height(spec), steps: readSteps(steps), spec, math: formulas(spec) };
}

/** A picture keeps its shape, so its height follows the width of the page. */
const picture = ([, w, h], extra) => `calc(100cqw * ${(h / w).toFixed(4)} + ${extra}px)`;

function readSteps(steps = []) {
  if (!Array.isArray(steps)) throw new Error('steps 要是一個清單');
  return steps.map((step) => (typeof step === 'string' ? { text: step } : step));
}

function checkQuestion(question, i) {
  const where = `第 ${i + 1} 題`;
  const type = question.type ?? 'choice';
  const needs = { choice: ['options', 'answer'], blank: ['blanks'], short: ['accept'], match: ['pairs'] }[type];
  if (!needs) throw new Error(`${where}的題型「${type}」不存在`);
  for (const field of ['id', 'prompt', 'explanation', ...needs]) if (question[field] == null) throw new Error(`${where}少了 ${field}`);
  if (type === 'choice' && question.answer.some((n) => !question.options[n])) throw new Error(`${where}的 answer 超出選項（從 0 開始數）`);
}

function checkIcons(value) {
  if (!value || typeof value !== 'object') return;
  if (typeof value.icon === 'string' && !ICONS.has(value.icon)) throw new Error(`沒有叫「${value.icon}」的圖示`);
  Object.values(value).forEach(checkIcons);
}

function compile(source) {
  if (/^\s*import\b|\bimport\s*\(|\brequire\s*\(/m.test(source)) throw new Error('jsx 不能匯入模組，零件都已經在裡面了');
  if (!/\b(?:function|const|let)\s+App\b/.test(source)) throw new Error('jsx 要定義一個叫 App 的元件');
  const { code, errors } = transformSync('visual.jsx', source, {
    jsx: { runtime: 'classic', pragma: '__h', pragmaFrag: '__Fragment' },
  });
  if (errors.length) throw new Error(`jsx 寫錯了：${errors[0].message}`);
  return code;
}

/** Formulas are set here: the frame has no KaTeX of its own. Keys keep their dollar signs. */
function formulas(value, out = {}) {
  if (typeof value === 'string') {
    for (const [raw, block, inline] of value.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g)) {
      const html = katex.renderToString(block ?? inline, { output: 'mathml', displayMode: !!block, throwOnError: false, strict: false });
      out[raw] = `<span class="${block ? 'u-math-block' : 'u-math'}">${html}</span>`;
    }
  } else if (value && typeof value === 'object') Object.values(value).forEach((item) => formulas(item, out));
  return out;
}
