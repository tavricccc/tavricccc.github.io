import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { markdown } from '../src/lib/markdown.mjs';
import { sync } from '../scripts/sync.mjs';

const processor = await createMarkdownProcessor({ ...markdown, syntaxHighlight: false });
const html = async (source) => (await processor.render(source)).code;

test('inline syntax from Plinth', async () => {
  assert.match(await html('a ==**重**點== b'), /<mark><strong>重<\/strong>點<\/mark>/);
  assert.match(await html('E = mc^2^，H~2~O，~~刪~~'), /mc<sup>2<\/sup>，H<sub>2<\/sub>O，<del>刪<\/del>/);
  assert.match(await html('看得到%%看不到%%。 :tada:'), /看得到。 🎉/);
  assert.match(await html('**《女人啊》**MV'), /<strong>《女人啊》<\/strong>MV/);
  assert.match(await html('`==code== $5`'), /<code>==code== \$5<\/code>/);
});

test('math and prices', async () => {
  assert.match(await html('設 $x^2$ 與 \\(y\\)'), /katex[\s\S]*katex/);
  assert.match(await html('\\[\na+b\n\\]'), /katex-display/);
  const price = await html('午飯花了 $10 ，晚飯花了 $20 ');
  assert.doesNotMatch(price, /katex/);
  assert.match(price, /\$10 ，晚飯花了 \$20/);
});

test('blocks', async () => {
  assert.match(await html('```mermaid\nA-->B\n```'), /<div class="mermaid">A-->B|<div class="mermaid">A--&gt;B|<div class="mermaid">A--&#x3E;B/);
  assert.match(await html('> [!TIP] 標題 **粗**\n> 內文'), /<aside class="callout tip">\s*<p class="callout-title">標題 <strong>粗<\/strong><\/p>\s*<p>內文/);
  assert.match(await html('> [!NOTE]-\n> 內文'), /<details class="callout note">\s*<summary class="callout-title">補充<\/summary>/);
  assert.match(await html('[TOC]\n\n## 第一節'), /href="#第一節"/);
});

const visual = (kind, ...lines) => html(['```visual ' + kind, ...lines, '```'].join('\n'));

test('the examples in docs/visuals.md work', async () => {
  const guide = readFileSync(new URL('../docs/visuals.md', import.meta.url), 'utf8');
  const examples = [...guide.matchAll(/````markdown\n([\s\S]*?)\n````/g)].map((match) => match[1]);
  assert.equal(examples.length, 3);
  for (const example of examples) assert.match(await html(example), /<div class="visual"[\s\S]*<script type="application\/json">/);
});

test('a mistake in a visual stops the build and says what is wrong', async () => {
  await assert.rejects(visual('chrat', 'type: bar'), /chrat/);
  await assert.rejects(visual('chart', 'type: bar'), /labels/);
  await assert.rejects(visual('points', 'items:', '  - { id: a, title: 甲, text: 乙, icon: nope }'), /nope/);
  await assert.rejects(visual('quiz', 'questions:', '  - { id: a, prompt: 甲, options: [乙], answer: [1], explanation: 丙 }'), /answer/);
  await assert.rejects(visual('jsx', 'function App() { return <Scene>; }'), /jsx/);
});

test('text in a visual cannot close its script element', async () => {
  const out = await visual('points', 'items:', '  - { id: a, title: "</script><img src=x>", text: 乙 }');
  assert.equal(out.match(/<\/script>/g).length, 1);
});

test('a link to a note that is not published keeps only its words', async () => {
  const out = await html('[[不存在的筆記|那篇]]');
  assert.match(out, /那篇/);
  assert.doesNotMatch(out, /href|不存在/);
});

test('sync publishes only marked notes and takes them back', () => {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  const library = join(root, 'library');
  const output = join(root, 'out');
  mkdirSync(join(library, '日記'), { recursive: true });
  mkdirSync(join(library, 'assets'));
  writeFileSync(join(library, 'assets', '圖 1.png'), 'png');
  writeFileSync(join(library, '日記', '2026-12-25.md'), '私人');
  writeFileSync(join(library, '沒勾.md'), '---\npublish: false\n---\n私人');
  writeFileSync(join(library, '內文提到.md'), '私人\n\npublish: true\n');
  const note = join(library, '日記', '文章.md');
  writeFileSync(note, '---\npublish: true\nmood: 私人\ncover: ../assets/圖 1.png\n---\n內文%%私人%% ![](../assets/圖%201.png)\n\n`%%留著%%`');

  assert.deepEqual(sync({ library, output }).added, ['文章']);
  const copy = readFileSync(join(output, '文章.md'), 'utf8');
  assert.doesNotMatch(copy, /私人/);
  assert.match(copy, /^date: /m);
  assert.match(copy, /^cover: .\/assets\/圖 1\.png$/m);
  assert.match(copy, /!\[\]\(\.\/assets\/%E5%9C%96%201\.png\)/);
  assert.match(copy, /`%%留著%%`/);
  assert.ok(existsSync(join(output, 'assets', '圖 1.png')));
  for (const name of ['2026-12-25.md', '沒勾.md', '內文提到.md']) assert.ok(!existsSync(join(output, name)));

  assert.throws(() => sync({ library: join(root, 'missing'), output }), /找不到/);
  assert.ok(existsSync(join(output, '文章.md')));

  writeFileSync(note, '內文');
  assert.deepEqual(sync({ library, output }).removed, ['文章']);
  assert.ok(!existsSync(join(output, 'assets', '圖 1.png')));
});
