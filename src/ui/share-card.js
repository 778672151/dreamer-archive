// 分享卡：1080 × 1440，纯 canvas 绘制，不依赖图片和网络字体。
// 字体用系统衬线 + 无衬线，Windows / macOS / 手机上都有一份能落上的。

import { AXES } from '../data/weights.js';

const W = 1080;
const H = 1440;
const M = 88;

const SERIF = '"Georgia","Noto Serif SC","Songti SC","SimSun",serif';
const SANS = '"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif';

const PAPER = '#f4efe4';
const INK = '#1f2633';
const MUTED = '#6f6c63';
const INDIGO = '#3d4a78';
const RUST = '#a95f3c';
const SAND = '#e5d9c3';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of Array.from(text)) {
    const test = line + ch;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawTags(ctx, tags, x, y) {
  let cursor = x;
  ctx.font = `500 23px ${SANS}`;
  tags.forEach((tag) => {
    const label = `#${tag}`;
    const width = ctx.measureText(label).width + 34;
    if (cursor + width > W - M) return;
    roundRect(ctx, cursor, y - 30, width, 46, 23);
    ctx.fillStyle = 'rgba(251,248,241,0.75)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(31,38,51,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.fillText(label, cursor + 17, y);
    cursor += width + 12;
  });
}

export function drawShareCard(canvas, { data, result, hiddenPrimary = false }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // 背景星点：固定种子，每次画出来一致。
  let seed = 20260117;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 74; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    const r = rand() * 1.5 + 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 7 === 0 ? 'rgba(169,95,60,0.20)' : 'rgba(61,74,120,0.16)';
    ctx.fill();
  }

  // 右上角月牙
  ctx.save();
  ctx.beginPath();
  ctx.arc(W - 150, 150, 52, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(61,74,120,0.10)';
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(W - 130, 132, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textBaseline = 'alphabetic';

  // 眉标
  ctx.fillStyle = hiddenPrimary ? RUST : MUTED;
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText(hiddenPrimary ? '稀有结局 · HIDDEN FILE' : '梦者档案 · MOON ARCHIVE', M, 112);

  // 标题
  ctx.fillStyle = INK;
  ctx.font = `600 96px ${SERIF}`;
  ctx.fillText(data.name, M, 240);

  // 编码行
  ctx.fillStyle = MUTED;
  ctx.font = `400 25px ${SANS}`;
  const axisLine = result.uncertain
    ? '三轴自评 · 三轴都靠近中线'
    : `三轴自评 · ${data.axisWords.join(' · ')}`;
  ctx.fillText(axisLine, M, 288);

  if (hiddenPrimary) {
    const label = '隐藏结局';
    ctx.font = `500 21px ${SANS}`;
    const w = ctx.measureText(label).width + 28;
    roundRect(ctx, W - M - w, 258, w, 40, 20);
    ctx.strokeStyle = RUST;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = RUST;
    ctx.fillText(label, W - M - w + 14, 285);
  }

  // 一句话
  ctx.fillStyle = INDIGO;
  ctx.font = `500 38px ${SERIF}`;
  const quoteLines = wrap(ctx, data.oneLiner, W - M * 2).slice(0, 3);
  quoteLines.forEach((line, i) => {
    ctx.fillText(line, M, 386 + i * 58);
  });

  let y = 386 + quoteLines.length * 58 + 46;
  ctx.strokeStyle = 'rgba(31,38,51,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(W - M, y);
  ctx.stroke();

  // 三轴
  y += 54;
  const barX = M + 168;
  const barW = W - M * 2 - 168;
  Object.keys(AXES).forEach((key) => {
    const axis = result.axes[key];
    const meta = AXES[key];
    ctx.fillStyle = MUTED;
    ctx.font = `500 23px ${SANS}`;
    ctx.fillText(meta.label, M, y);

    ctx.save();
    roundRect(ctx, barX, y - 17, barW, 11, 6);
    ctx.clip();
    ctx.fillStyle = SAND;
    ctx.fillRect(barX, y - 17, barW, 11);
    const leftW = Math.round((barW * axis.pct) / 100);
    ctx.fillStyle = INDIGO;
    ctx.fillRect(barX, y - 17, leftW, 11);
    ctx.fillStyle = RUST;
    ctx.fillRect(barX + leftW, y - 17, barW - leftW, 11);
    ctx.restore();

    const tie = axis.tie || axis.pct === 50;
    ctx.font = `400 21px ${SANS}`;
    ctx.fillStyle = tie ? MUTED : axis.side === 'left' ? INDIGO : MUTED;
    ctx.fillText(`${meta.leftName} ${axis.pct}%`, barX, y + 33);
    ctx.textAlign = 'right';
    ctx.fillStyle = tie ? MUTED : axis.side === 'right' ? RUST : MUTED;
    ctx.fillText(`${axis.otherPct}% ${meta.rightName}`, barX + barW, y + 33);
    ctx.textAlign = 'left';

    y += 86;
  });

  if (result.uncertain) {
    ctx.fillStyle = RUST;
    ctx.font = `400 19px ${SANS}`;
    ctx.fillText('三轴都靠近中线，这是一份“最接近”的读法。', M, y + 2);
    y += 30;
  }

  // 标签
  drawTags(ctx, data.tags, M, y + 34);

  // 给今晚的一个动作：让卡片不只剩三根轴，也给出一个可带走的小实验。
  const taskTop = Math.min(y + 132, H - 420);
  ctx.fillStyle = MUTED;
  ctx.font = `500 20px ${SANS}`;
  ctx.fillText('给今晚的一个动作', M, taskTop);
  ctx.strokeStyle = 'rgba(31,38,51,0.18)';
  ctx.beginPath();
  ctx.moveTo(M, taskTop + 16);
  ctx.lineTo(W - M, taskTop + 16);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `400 26px ${SERIF}`;
  const taskLines = wrap(ctx, data.task, W - M * 2).slice(0, 2);
  taskLines.forEach((line, i) => {
    ctx.fillText(line, M, taskTop + 58 + i * 40);
  });

  // 金句
  ctx.fillStyle = INK;
  ctx.font = `500 33px ${SERIF}`;
  const shareLines = wrap(ctx, `「${data.shareQuote}」`, W - M * 2).slice(0, 2);
  shareLines.forEach((line, i) => {
    ctx.fillText(line, M, H - 262 + i * 48);
  });

  ctx.strokeStyle = 'rgba(31,38,51,0.18)';
  ctx.beginPath();
  ctx.moveTo(M, H - 186);
  ctx.lineTo(W - M, H - 186);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = `400 21px ${SANS}`;
  ctx.fillText('梦者档案 · 你夜里是谁', M, H - 138);
  ctx.textAlign = 'right';
  ctx.fillText('自我观察，不作诊断或预测', W - M, H - 138);
  ctx.textAlign = 'left';
}
