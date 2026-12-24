// Behaviour of an article page: diagrams, copy buttons, enlarged pictures, current heading.

const diagrams = [...document.querySelectorAll<HTMLElement>('.prose .mermaid')].map((box) => ({
  box,
  source: box.textContent ?? '',
}));
const dark = matchMedia('(prefers-color-scheme: dark)');

async function draw() {
  const { default: mermaid } = await import('mermaid');
  const style = getComputedStyle(document.documentElement);
  const color = (name: string) => style.getPropertyValue(name).trim();
  const fontFamily = 'SweiInter, sans-serif';
  await document.fonts.load(`16px SweiInter`, diagrams.map((d) => d.source).join(''));
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    fontFamily,
    flowchart: { nodeSpacing: 36, rankSpacing: 36, wrappingWidth: 160 },
    themeVariables: {
      darkMode: dark.matches,
      fontFamily,
      fontSize: '15px',
      background: color('--paper'),
      primaryColor: color('--wash'),
      primaryTextColor: color('--ink'),
      primaryBorderColor: color('--faint'),
      secondaryColor: color('--accent-wash'),
      secondaryTextColor: color('--ink'),
      tertiaryColor: color('--paper'),
      tertiaryTextColor: color('--ink'),
      lineColor: color('--soft'),
      textColor: color('--ink'),
      noteBkgColor: color('--accent-wash'),
      noteTextColor: color('--ink'),
      noteBorderColor: color('--accent-wash'),
      edgeLabelBackground: color('--paper'),
    },
  });
  for (const [i, { box, source }] of diagrams.entries()) {
    try {
      const { svg } = await mermaid.render(`diagram-${i}`, source);
      box.innerHTML = svg;
      // Wide diagrams scroll rather than shrink until their text is unreadable.
      const width = box.querySelector('svg')?.viewBox.baseVal.width ?? 0;
      box.querySelector('svg')?.style.setProperty('min-width', `${Math.round(width * 0.85)}px`);
      box.dataset.state = 'done';
    } catch (error) {
      document.getElementById(`ddiagram-${i}`)?.remove();
      box.textContent = `${source}\n\n圖表語法有誤：${error instanceof Error ? error.message : error}`;
      box.dataset.state = 'error';
    }
  }
}
if (diagrams.length) {
  draw();
  dark.addEventListener('change', draw);
}

const visuals = document.querySelectorAll<HTMLElement>('.prose .visual');
if (visuals.length) import('./visual').then(({ startVisuals }) => startVisuals(visuals));

for (const pre of document.querySelectorAll<HTMLElement>('.prose pre')) {
  const box = document.createElement('div');
  const button = document.createElement('button');
  box.className = 'code';
  button.type = 'button';
  button.textContent = '複製';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.innerText);
      button.textContent = '已複製';
    } catch {
      button.textContent = '無法複製';
    }
    setTimeout(() => (button.textContent = '複製'), 1600);
  });
  pre.replaceWith(box);
  box.append(pre, button);
}

const zoom = document.querySelector<HTMLDialogElement>('#zoom')!;
for (const picture of document.querySelectorAll<HTMLImageElement>('.prose figure > img')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'enlarge';
  button.setAttribute('aria-label', `放大：${picture.alt || '圖片'}`);
  picture.replaceWith(button);
  button.append(picture);
  button.addEventListener('click', () => {
    zoom.replaceChildren(picture.cloneNode());
    zoom.showModal();
  });
}
zoom.addEventListener('click', () => zoom.close());

const links = new Map(
  [...document.querySelectorAll<HTMLAnchorElement>('.toc a')].map((a) => [decodeURIComponent(a.hash.slice(1)), a]),
);
if (links.size) {
  const seen = new IntersectionObserver(
    (entries) => {
      const entry = entries.find((e) => e.isIntersecting);
      if (!entry) return;
      links.forEach((a, id) => (id === entry.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    },
    { rootMargin: '0px 0px -70% 0px' },
  );
  links.forEach((_, id) => {
    const heading = document.getElementById(id);
    if (heading) seen.observe(heading);
  });
}
