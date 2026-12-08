// 打成单文件 dist/index.html：CSS 与 JS 全部内联，双击（file://）即可离线跑。
// 用法：node scripts/build.mjs

import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist/assets/img', { recursive: true });

const result = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
  write: false,
  logLevel: 'silent'
});

const js = result.outputFiles[0].text;
const css = await readFile('assets/css/main.css', 'utf8');
const source = await readFile('index.html', 'utf8');

const scriptTag = '<script type="module" src="./src/app.js"></script>';
const styleTag = '<link rel="stylesheet" href="./assets/css/main.css" />';
if (!source.includes(scriptTag) || !source.includes(styleTag)) {
  throw new Error('index.html 的入口标签变了，build 脚本需要同步');
}

const html = source
  .replace(styleTag, () => `<style>\n${css}\n</style>`)
  .replace(scriptTag, () => `<script>\n${js}\n</script>`);

await writeFile('dist/index.html', html, 'utf8');
await cp('assets/img/favicon.svg', 'dist/assets/img/favicon.svg');

console.log(
  `built: dist/index.html（单文件 ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB，file:// 可开）`
);
