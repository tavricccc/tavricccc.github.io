// Runs a visual in a sandboxed frame: scripts allowed, but no access to this page and no network.
import answer from '../kit/answer.js?raw';
import { ICONS } from '../kit/icons';
import parts from '../kit/parts.js?raw';
import preact from '../kit/preact.js?raw';
import runtime from '../kit/runtime.js?raw';

interface Step { text?: string; reveal?: string[]; focus?: string[] }
interface Visual { kind: string; height: string; title?: string; steps: Step[]; spec?: unknown; js?: string; math?: Record<string, string> }

/** JSON that is safe inside a script element. */
const js = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/** This site's colours under the names the kit uses. */
function theme() {
  const style = getComputedStyle(document.documentElement);
  const value = (name: string) => style.getPropertyValue(name).trim();
  const names: Record<string, string> = {
    fg: 'ink', 'fg-2': 'soft', 'fg-3': 'soft', 'fg-4': 'faint', line: 'rule', 'line-2': 'rule', sub: 'wash', bg: 'paper', raise: 'paper',
    hover: 'wash', acc: 'accent', 'acc-soft': 'accent-wash', 'acc-ink': 'accent', 'acc-fg': 'paper', done: 'ink', danger: 'danger', sans: 'sans', mono: 'mono',
    'series-2': 'series-2', 'series-3': 'series-3', 'series-4': 'series-4', 'series-5': 'series-5',
  };
  return `${Object.entries(names).map(([kit, own]) => `--${kit}:${value(`--${own}`)}`).join(';')};--para-fs:15px;--para-lh:1.6`;
}

function page({ kind, spec, steps, js: code, math }: Visual) {
  const lean = steps.map(({ reveal, focus }) => ({ reveal, focus }));
  const body = code
    ? `<script>${preact}</script><script>${parts}</script><script>U.play(function(P){with(P){return (function(){${code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')}\n;return App})()}})</script>`
    : `<script>window.__UNFOLD_MATH=${js(math ?? {})};U.mount(${js(kind)},${js(spec)},${js(lean)})</script>`;
  const { origin } = location;
  return `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline' ${origin}; script-src 'unsafe-inline'; img-src data:; font-src ${origin}">
<link rel="stylesheet" href="${origin}/fonts/fonts.css" crossorigin>
<style>:root{${theme()}}html,body{margin:0;height:100%;overflow:hidden;color:var(--fg);font-family:var(--sans);font-size:15px}.u-root{padding:4px!important}</style>
<script>window.__UNFOLD_ALONE=true;window.__UNFOLD_ICONS=${js(ICONS)}</script><script>${answer}</script><script>${runtime}</script></head><body>${body}</body></html>`;
}

function start(box: HTMLElement) {
  const visual: Visual = JSON.parse(box.querySelector('script')!.textContent!);
  const frame = document.createElement('iframe');
  const post = (message: object) => frame.contentWindow?.postMessage(message, '*');
  let step = 0;

  frame.setAttribute('sandbox', 'allow-scripts');
  frame.title = visual.title ?? (visual.spec as { title?: string } | undefined)?.title ?? '互動圖';
  frame.style.height = visual.height;
  frame.srcdoc = page(visual);
  frame.addEventListener('load', () => post({ type: 'step', index: step, animate: false }));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => post({ type: 'theme', vars: theme() }));
  addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || event.data?.type !== 'widget-error') return;
    console.error('visual:', event.data.message);
    box.dataset.error = String(event.data.message);
  });
  box.append(frame);

  if (visual.steps.length < 2) return;
  const bar = document.createElement('div');
  const text = document.createElement('p');
  const back = document.createElement('button');
  const next = document.createElement('button');
  bar.className = 'steps';
  back.type = next.type = 'button';
  back.textContent = '上一步';
  next.textContent = '下一步';
  text.setAttribute('aria-live', 'polite');
  const show = (to: number) => {
    step = to;
    text.textContent = visual.steps[step].text ?? '';
    back.disabled = step === 0;
    next.disabled = step === visual.steps.length - 1;
    post({ type: 'step', index: step, animate: true });
  };
  back.addEventListener('click', () => show(step - 1));
  next.addEventListener('click', () => show(step + 1));
  bar.append(text, back, next);
  box.append(bar);
  show(0);
}

export function startVisuals(boxes: Iterable<HTMLElement>) {
  // Each one is a page of its own, so it only starts when it is nearly in view.
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      near.unobserve(target);
      start(target as HTMLElement);
    }
  }, { rootMargin: '600px' });
  for (const box of boxes) near.observe(box);
}
