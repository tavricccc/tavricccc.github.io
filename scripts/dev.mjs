// Local preview that follows the Plinth library: save a note there and the page updates.
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { LIBRARY, print, sync } from './sync.mjs';

function update() {
  try {
    print(sync());
  } catch (error) {
    console.error(error.message);
  }
}

update();
let timer;
try {
  watch(LIBRARY, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(update, 300);
  });
} catch (error) {
  console.error(`無法監看筆記庫，存檔後不會自動更新：${error.message}`);
}
const server = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'dev', ...process.argv.slice(2)], { stdio: 'inherit' });
server.on('exit', (code) => process.exit(code ?? 0));
