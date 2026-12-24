// One step from Plinth to the web: sync, check that the site builds, commit, push.
import { execFileSync } from 'node:child_process';
import { print, sync } from './sync.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

try {
  if (git('branch', '--show-current') !== 'main') throw new Error('目前不在 main 分支，先切回 main 再發布。');
  git('pull', '--rebase', '--autostash');
  print(sync());
  git('add', '-A', '--', 'content');
  const changed = git('diff', '--cached', '--name-only', '--', 'content');
  if (changed) {
    console.log('檢查網站能不能建置…');
    execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--silent'], { stdio: 'inherit' });
    git('commit', '-m', 'content: publish from Plinth', '--', 'content');
  }
  if (!changed && !git('log', '@{u}..', '--oneline')) {
    console.log('沒有新的變更。');
  } else {
    git('push');
    console.log('已送出，大約一兩分鐘後會出現在 https://tavricccc.github.io/');
  }
} catch (error) {
  console.error(`沒有發布成功：${error.stderr || error.message}`);
  process.exitCode = 1;
}
