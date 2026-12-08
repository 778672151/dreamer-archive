// 冒烟测试：真开浏览器，从首页点 58 题到结果页，截关键状态的图。
// 用本机 Edge（playwright-core 不自带浏览器），失败会明确说缺什么。

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'tests', 'screenshots');
const PORT = 4817;
const BASE = `http://127.0.0.1:${PORT}`;

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const CHROME = path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe');
const executablePath = existsSync(EDGE) ? EDGE : existsSync(CHROME) ? CHROME : null;

if (!executablePath) {
  throw new Error('没有找到可用的浏览器：请安装 Edge 或 Chrome，或把可执行文件路径写进 tests/smoke.mjs');
}

await mkdir(shots, { recursive: true });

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
      // 还没起来
    }
    await sleep(120);
  }
  throw new Error('本地服务器 6 秒内没有起来');
}

const problems = [];

function watch(page, label) {
  page.on('pageerror', (error) => problems.push(`${label} pageerror: ${error.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`${label} console: ${msg.text()}`);
  });
}

async function runFlow(page, prefix) {
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForSelector('.home h1');
  await page.screenshot({ path: path.join(shots, `${prefix}-home.png`) });

  await page.getByRole('button', { name: /开始/ }).click();

  for (let i = 0; i < 58; i += 1) {
    const cont = page.locator('[data-action="continue"]');
    if ((await cont.count()) > 0) {
      if (i === 12 || i === 24) {
        await page.screenshot({ path: path.join(shots, `${prefix}-interlude-${i}.png`) });
      }
      await cont.click();
      await page.waitForTimeout(80);
    }
    await page.waitForSelector('.q-prompt');
    const expectedOptions = i < 56 ? 5 : 4;
    assert.equal(await page.locator('.opt').count(), expectedOptions, `第 ${i + 1} 题选项数不对`);
    if (i === 9) {
      await page.screenshot({ path: path.join(shots, `${prefix}-question.png`) });
    }
    const answerKey = i < 56 ? String((i % 5) + 1) : '2';
    await page.keyboard.press(answerKey);
    await page.waitForTimeout(360);
  }

  await page.waitForSelector('.result-name', { timeout: 15000 });
  await page.waitForTimeout(900);
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath, headless: true, args: ['--hide-scrollbars'] });

  /* ---------- 桌面 ---------- */
  const desktop = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write']
  });
  const page = await desktop.newPage();
  watch(page, 'desktop');
  await runFlow(page, 'desktop');

  const name = (await page.locator('.result-name').innerText()).trim();
  assert.ok(name.length >= 2, '结果页没有名字');
  assert.equal(await page.locator('.axis-row').count(), 3);
  assert.equal(await page.locator('.metric').count(), 4);
  assert.equal(await page.locator('.dream-card').count(), 5);
  assert.equal(await page.locator('.scenes li').count(), 3);
  assert.equal(await page.locator('.symbol').count(), 3);
  assert.equal(await page.locator('.quotes .quote-card').count(), 2);
  if (problems.length) console.error('PAGE PROBLEMS:', problems);

  const canvasSize = await page.evaluate(() => {
    const canvas = document.querySelector('#share-canvas-wrap canvas');
    return canvas ? { w: canvas.width, h: canvas.height } : null;
  });
  assert.deepEqual(canvasSize, { w: 1080, h: 1440 }, '分享卡尺寸应为 1080 × 1440');

  await page.screenshot({ path: path.join(shots, 'desktop-result.png'), fullPage: true });

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.getByRole('button', { name: '下载分享卡' }).click()
  ]);
  const sharePath = path.join(shots, 'desktop-share.png');
  await download.saveAs(sharePath);
  const png = await readFile(sharePath);
  assert.deepEqual(
    [...png.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    '下载的分享卡不是 PNG'
  );
  assert.ok(png.length > 30000, `分享卡太小：${png.length} bytes`);

  await page.getByRole('button', { name: '复制文案' }).click();
  await page.waitForTimeout(400);
  const shareStatus = (await page.locator('#share-status').innerText()).trim();
  assert.ok(shareStatus.length > 0, '复制后应有状态提示');

  const retest = page.locator('[data-action="retest"]');
  await retest.click();
  assert.match(await retest.innerText(), /确定重测/);
  await retest.click();
  await page.waitForSelector('.q-prompt');
  assert.equal((await page.locator('.quiz-meta span').first().innerText()).trim(), '第 1 / 58 题');

  await desktop.close();

  /* ---------- 手机 ---------- */
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: false
  });
  const phone = await mobile.newPage();
  watch(phone, 'mobile');
  await runFlow(phone, 'mobile');

  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, `手机宽度溢出了 ${overflow}px`);

  await phone.screenshot({ path: path.join(shots, 'mobile-result.png'), fullPage: true });
  await mobile.close();

  /* ---------- 单文件离线（dist 存在才验） ---------- */
  const distHtml = path.join(root, 'dist', 'index.html');
  const hasDist = existsSync(distHtml);
  if (hasDist) {
    const offline = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const offlinePage = await offline.newPage();
    watch(offlinePage, 'offline');
    const offlineUrl = `file:///${distHtml.replace(/\\/g, '/')}`;
    await offlinePage.goto(offlineUrl, { waitUntil: 'load' });
    await offlinePage.waitForSelector('.home h1');
    await offlinePage.click('[data-action="start"]');
    await offlinePage.waitForSelector('.q-prompt');
    assert.match(await offlinePage.locator('.q-prompt').innerText(), /梦里出现白天见过的人/);
    await offline.close();
  }

  assert.deepEqual(problems, [], `浏览器里有报错：\n${problems.join('\n')}`);

  console.log(
    JSON.stringify(
      {
        ok: true,
        result: name,
        screenshots: ['desktop-home.png', 'desktop-question.png', 'desktop-result.png', 'desktop-share.png', 'mobile-result.png'],
        share: { bytes: png.length, copyStatus: shareStatus },
        offline: hasDist
      },
      null,
      2
    )
  );
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
