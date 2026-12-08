// 验收脚本：三视口 × 关键选择器的 computed font-size / line-height，
// 外加动画结束后的截图（冒烟测试的截图落在 rise 动画中途，偏灰）。
// 用法：node tests/verify-typography.mjs

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'tests', 'screenshots');
const PORT = 4818;
const BASE = `http://127.0.0.1:${PORT}`;

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const CHROME = path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe');
const executablePath = existsSync(EDGE) ? EDGE : existsSync(CHROME) ? CHROME : null;
if (!executablePath) throw new Error('没有找到 Edge 或 Chrome');

await mkdir(out, { recursive: true });

const server = spawn(process.execPath, ['scripts/serve.mjs', '--port', String(PORT), '--dir', '.'], {
  cwd: root,
  stdio: 'ignore',
  windowsHide: true
});

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(BASE, { cache: 'no-store' });
      if (res.ok) return;
    } catch {
      /* 还没起来 */
    }
    await sleep(120);
  }
  throw new Error('本地服务器没起来');
}

// 选择器 → 出现在哪个页面
const HOME = ['.hero h1', '.home-lede', '.home-kicker', '.arch-name', '.arch-line', '.home-axes .axis-pair'];
const QUIZ = ['.q-prompt', '.opt .text', '.quiz-meta', '.chapter-note', '.quiz-eta'];
const RESULT = [
  '.result-name',
  '.result-one-liner',
  '.result-intro',
  '.block h2',
  '.block-title',
  '.axis-name',
  '.axis-basis',
  '.axis-ends',
  '.chip',
  '.dream-card p',
  '.symbol p',
  '.quote-card p'
];

const VIEWPORTS = [
  { name: 'desktop-1280', width: 1280, height: 900 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 }
];

function measure(page, selectors) {
  return page.evaluate((list) => {
    const rows = [];
    for (const sel of list) {
      const el = document.querySelector(sel);
      if (!el) {
        rows.push({ sel, missing: true });
        continue;
      }
      const cs = getComputedStyle(el);
      rows.push({
        sel,
        fontSize: parseFloat(cs.fontSize).toFixed(1),
        lineHeight: cs.lineHeight === 'normal' ? 'normal' : parseFloat(cs.lineHeight).toFixed(1),
        letterSpacing: cs.letterSpacing === 'normal' ? 'normal' : parseFloat(cs.letterSpacing).toFixed(2)
      });
    }
    return rows;
  }, selectors);
}

let browser;
const report = {};
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath, headless: true, args: ['--hide-scrollbars'] });

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.width < 500 ? 2 : 1,
      isMobile: vp.width < 500,
      hasTouch: vp.width < 500
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForSelector('.hero h1');
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, `verify-${vp.name}-home.png`) });

    const homeRows = await measure(page, HOME);
    const homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

    // 走到题目页
    await page.locator('[data-action="start"]').click();
    await page.waitForSelector('.q-prompt');
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, `verify-${vp.name}-question.png`) });
    const quizRows = await measure(page, QUIZ);
    const optBox = await page.evaluate(() => {
      const opts = [...document.querySelectorAll('.opt')];
      const last = opts[opts.length - 1];
      return { count: opts.length, lastBottom: Math.round(last.getBoundingClientRect().bottom), vh: window.innerHeight };
    });

    // 跑完整卷到结果页
    for (let i = 0; i < 58; i += 1) {
      const cont = page.locator('[data-action="continue"]');
      if ((await cont.count()) > 0) {
        await cont.click();
        await page.waitForTimeout(90);
      }
      await page.waitForSelector('.q-prompt');
      await page.keyboard.press(i < 56 ? String((i % 5) + 1) : '2');
      await page.waitForTimeout(350);
    }
    await page.waitForSelector('.result-name', { timeout: 15000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(out, `verify-${vp.name}-result-top.png`) });
    await page.screenshot({ path: path.join(out, `verify-${vp.name}-result-full.png`), fullPage: true });

    const resultRows = await measure(page, RESULT);
    const resultOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const resultHeight = await page.evaluate(() => document.documentElement.scrollHeight);

    report[vp.name] = {
      home: homeRows,
      quiz: quizRows,
      result: resultRows,
      homeOverflow,
      resultOverflow,
      resultHeight,
      optBox,
      errors
    };
    await ctx.close();
  }

  // 幕间页单独截一张（等动画结束）
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'load' });
  await page.locator('[data-action="start"]').click();
  for (let i = 0; i < 12; i += 1) {
    await page.waitForSelector('.q-prompt');
    await page.keyboard.press(String((i % 5) + 1));
    await page.waitForTimeout(350);
  }
  await page.waitForSelector('.interlude');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, 'verify-desktop-interlude.png') });
  await ctx.close();

  console.log(JSON.stringify(report, null, 2));
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
