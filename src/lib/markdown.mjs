// The Markdown setup, shared by the site and its tests.
import rehypeKatex from 'rehype-katex';
import remarkCjkFriendly from 'remark-cjk-friendly';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { rehypeLayout } from './rehype-layout.mjs';
import { remarkPlinth } from './remark-plinth.mjs';

export const markdown = {
  // GFM is added below instead: `~x~` is a subscript here, not a deletion.
  gfm: false,
  smartypants: false,
  remarkPlugins: [[remarkGfm, { singleTilde: false }], remarkMath, remarkCjkFriendly, remarkPlinth],
  rehypePlugins: [[rehypeKatex, { throwOnError: false, strict: false }], rehypeLayout],
  remarkRehype: { footnoteLabel: '註腳', footnoteBackLabel: '回到內文' },
};
