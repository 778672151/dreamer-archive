// 页面总控：首页 → 58 题（两处幕间）→ 结果页。
// 只操作这个文件的 DOM；计分全部交给 core/engine.js。

import { questions, chapters, likertOptions } from './data/questions/index.js';
import { results, hidden } from './data/results.js';
import { score, resolveEnding } from './core/engine.js';
import { AXES, METRICS } from './data/weights.js';
import { loadMuted, saveMuted } from './core/storage.js';
import { setMuted, unlock, sfx } from './core/audio.js';
import { buildShareText, shareFileName } from './core/share.js';
import { drawShareCard } from './ui/share-card.js';

const main = document.getElementById('main');

const state = {
  view: 'home',
  index: 0,
  answers: {},
  shown: new Set(),
  interludeNext: null,
  locked: false,
  muted: loadMuted(),
  result: null,
  canvas: null,
  pendingReset: false
};

setMuted(state.muted);

function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function currentQuestion() {
  return questions[state.index];
}

function answeredCount() {
  return Object.keys(state.answers).length;
}

/* ---------------- 首页 ---------------- */

// 夜空装饰：星点铺满整块底板，月亮单独一个元素，用 CSS 锚在右上角。
// 分开是因为星点那张 SVG 用 slice 铺满容器，容器一高就会被裁掉左右两边——
// 月亮放在里面会被切掉半边。月亮自己一个 viewBox，尺寸由 CSS 决定，永远完整。
function skySvg(seed = 0) {
  const stars = [];
  for (let i = 0; i < 34; i += 1) {
    const sx = ((i * 97 + seed * 31) % 700) + 20;
    const sy = ((i * 53 + seed * 17) % 300) + 16;
    const sr = i % 5 === 0 ? 2.1 : i % 3 === 0 ? 1.5 : 1;
    const op = i % 4 === 0 ? 0.9 : 0.55;
    stars.push(`<circle cx="${sx}" cy="${sy}" r="${sr}" opacity="${op}" />`);
  }
  return `
    <svg class="hero-sky" viewBox="0 0 740 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g class="hero-stars" fill="#efe8d8">${stars.join('')}</g>
    </svg>`;
}

// 月牙：外圆被一个偏移的同径圆挖掉一块。
// 用 mask 而不是 evenodd —— 挖洞的圆要伸出外圆才能得到细月牙，evenodd 会把伸出去的那块也填上。
// 也不用「两段圆弧相减」：弦长一旦等于直径，弧半径会被浏览器自动放大，形状会退化成整圆或直接不画。
function moonSvg(seed = 0) {
  return `
    <svg class="hero-moon" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="moonGlow-${seed}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#efe8d8" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#efe8d8" stop-opacity="0" />
        </radialGradient>
        <mask id="moonMask-${seed}" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <circle cx="60" cy="60" r="44" fill="#fff" />
          <circle cx="73" cy="51" r="44" fill="#000" />
        </mask>
      </defs>
      <circle cx="60" cy="60" r="58" fill="url(#moonGlow-${seed})" />
      <circle cx="60" cy="60" r="44" fill="#efe8d8" mask="url(#moonMask-${seed})" />
    </svg>`;
}

function renderHome() {
  state.view = 'home';
  const axisRows = Object.keys(AXES)
    .map((key) => {
      const meta = AXES[key];
      const count = questions.filter((q) => q.chapter === meta.label).length;
      return `
        <li>
          <span class="axis-label">${meta.label}</span>
          <span>
            <span class="axis-pair">${meta.leftName}<span aria-hidden="true">↔</span>${meta.rightName}</span>
            <span class="axis-note">${meta.define}</span>
          </span>
          <span class="axis-side">${count} 题</span>
        </li>`;
    })
    .join('');

  // 八种原型预告：给名字和一句话，勾起「我是哪一种」的好奇。
  // 隐藏结局只给轮廓，不剧透条件。
  const archetypes = Object.keys(results)
    .map((code) => {
      const r = results[code];
      return `
        <li class="arch-card">
          <span class="arch-code">${r.axisWords.join(' · ')}</span>
          <strong class="arch-name">${r.name}</strong>
          <span class="arch-line">${r.oneLiner}</span>
        </li>`;
    })
    .join('');

  const lockedCards = Object.keys(hidden)
    .map(
      () => `
        <li class="arch-card arch-locked">
          <span class="arch-code">隐藏结局</span>
          <strong class="arch-name">？？？</strong>
          <span class="arch-line">条件苛刻，多数人一次测不到。测完才知道有没有摸到边。</span>
        </li>`
    )
    .join('');

  main.innerHTML = `
    <section class="home">
      <div class="hero">
        ${skySvg(1)}
        ${moonSvg(1)}
        <p class="home-kicker">Dreamer Archive · 解梦主题测评</p>
        <h1>你夜里<br /><em>是谁</em></h1>
        <p class="home-lede hero-lede">
          梦很少是在预告什么。它更像你睡着以后，大脑把白天剩下的材料重新摆了一遍：
          哪些留下、哪些换掉、你在里面做什么，每个人都不太一样。
          这份测评不猜「梦见蛇是什么意思」，只问三个更基础的问题——
          你的梦怎么处理材料、你习惯站在哪个位置、梦会从白天借走多少东西。
        </p>
        <div class="hero-cta">
          <button class="btn btn-hero" type="button" data-action="start">
            开始 · ${questions.length} 题 <span class="arrow" aria-hidden="true">→</span>
          </button>
          <span class="home-meta">约 9 分钟 · 没有正确答案 · 答案不离开这个页面</span>
        </div>
        <ul class="hero-badges">
          <li><b>58</b><span>道题</span></li>
          <li><b>8</b><span>种梦者原型</span></li>
          <li><b>2</b><span>个隐藏结局</span></li>
          <li><b>4</b><span>项独立指标</span></li>
        </ul>
      </div>

      <p class="home-lede" style="margin-top:28px">
        <strong>它不猜吉凶，也不想给你一个固定标签。</strong>
        更想把你已经有的模式讲清楚，再还给你自己判断。
      </p>

      <section class="home-section" aria-labelledby="home-sample-title">
        <p class="block-title">你会带走的一张卡</p>
        <h2 id="home-sample-title">测完，长这样</h2>
        <p class="section-note">下面这张是「摆渡人」的示例，用的是和结果页同一套绘制代码。你测完会拿到自己那一版。</p>
        <div class="sample">
          <div class="sample-card">
            <canvas id="sample-canvas" role="img" aria-label="分享卡示例：摆渡人"></canvas>
          </div>
          <ul class="sample-side">
            <li><b>类型名 + 一句话</b><span>不急着下定义，只把你平时可能没注意到的习惯讲清楚。</span></li>
            <li><b>三条轴的位置</b><span>偏了多少、往哪边偏，一眼看完。</span></li>
            <li><b>四个标签</b><span>你的梦最常被说成的那几个词。</span></li>
            <li><b>给今晚的一个动作</b><span>一个能马上试的小实验。</span></li>
          </ul>
        </div>
      </section>

      <section class="home-section" aria-labelledby="home-archetypes">
        <p class="block-title">八种梦者原型</p>
        <h2 id="home-archetypes">你是哪一种</h2>
        <p class="section-note">八个位置，两两相对。名字只是入口，真正的差别在三条轴怎么组合。</p>
        <ul class="arch-grid">${archetypes}${lockedCards}</ul>
      </section>

      <section class="home-section" aria-labelledby="home-axes-title">
        <p class="block-title">三条轴</p>
        <h2 id="home-axes-title">它只问三个更基础的问题</h2>
        <ul class="home-axes">${axisRows}</ul>
      </section>

      <section class="home-section" aria-labelledby="home-deliver-title">
        <p class="block-title">测完你会拿到</p>
        <h2 id="home-deliver-title">一份能带走的长档案</h2>
        <ul class="deliver">
          <li><b>五张梦卡</b><span>今夜梦里、醒来之后、关系里、卡住时、生活态度——把你的模式写成熟悉的句子。</span></li>
          <li><b>三个日常片段</b><span>周一早上、聚会之后、换工作前。类型落进日子里长什么样。</span></li>
          <li><b>长处与代价</b><span>这套用法给你什么，又拿走什么；常被误读成什么；今晚可以试的一件事。</span></li>
          <li><b>一张分享卡</b><span>1080 × 1440 PNG，只含类型、三轴和一句话。答案不上传。</span></li>
        </ul>
      </section>

      <div class="home-privacy">
        <strong>先说明白。</strong>
        解梦书常说「梦见掉牙代表失去」。这类说法经不起「每个人都会梦到」这一问。
        这里不猜象征，也不编常模；只把三条轴和四个指标分开来看。
        答案只留在浏览器内存里，刷新即散。
      </div>

      <div class="home-final">
        <p>已经想好了？答案不会离开这个页面。</p>
        <button class="btn" type="button" data-action="start-bottom">现在就测 · ${questions.length} 题</button>
      </div>
    </section>`;
  mountSampleCard();
  scrollTop();
}

// 首页示例卡：直接用结果页那套绘制代码，画一张「摆渡人」出来当预告。
// 只读演示数据，不碰 state.result。
function mountSampleCard() {
  const canvas = document.getElementById('sample-canvas');
  if (!canvas) return;
  const sample = results['改动渗'];
  if (!sample) return;
  drawShareCard(canvas, {
    data: sample,
    result: {
      uncertain: false,
      axes: {
        fork: { pct: 78, otherPct: 22, side: 'left', tie: false },
        template: { pct: 66, otherPct: 34, side: 'left', tie: false },
        source: { pct: 28, otherPct: 72, side: 'right', tie: false }
      }
    }
  });
}

/* ---------------- 答题 ---------------- */

function renderQuiz() {
  state.view = 'quiz';
  state.locked = false;
  const q = currentQuestion();
  const chapter = chapters.find((c) => c.id === q.chapter) || chapters[0];
  const index = state.index;
  const pct = Math.round((index / questions.length) * 100);
  const isLikert = q.kind === 'likert';
  const raw = state.answers[q.id];

  let optionsHtml = '';
  if (isLikert) {
    optionsHtml = likertOptions
      .map((option) => {
        const pressed = raw !== undefined && Number(raw) === option.value;
        return `
          <button class="opt" type="button" data-value="${option.value}" aria-pressed="${pressed}">
            <span class="pos" aria-hidden="true">${option.value}</span>
            <span class="text">${option.label}</span>
          </button>`;
      })
      .join('');
  } else {
    optionsHtml = q.options
      .map((option) => {
        const value = q.kind === 'force' ? option.token : option.value;
        const pressed =
          q.kind === 'force'
            ? Boolean(raw && raw.choice === value)
            : raw !== undefined && String(raw) === String(value);
        return `
          <button class="opt" type="button" data-value="${value}" aria-pressed="${pressed}">
            <span class="pos" aria-hidden="true">${option.pos || ''}</span>
            <span class="text">${option.text}</span>
          </button>`;
      })
      .join('');
  }

  const prompt = isLikert ? q.text : q.prompt;
  const numberHint = isLikert ? '1–5' : `1–${q.options.length}`;
  // 全卷约 9 分钟；按剩余题数折算，给一个「快到了」的锚点。
  const left = questions.length - index;
  const eta = left <= 1 ? '最后一道' : `还剩 ${left} 题 · 约 ${Math.max(1, Math.round((left / questions.length) * 9))} 分钟`;

  // 章节轨：把 58 题拆成五段，让人看到「一共就五关」，而不是一条看不到头的进度条。
  const rail = chapters
    .map((c) => {
      const items = questions.filter((item) => item.chapter === c.id);
      const first = questions.indexOf(items[0]);
      const last = first + items.length - 1;
      const state = index > last ? 'done' : index >= first ? 'current' : 'todo';
      const fill = state === 'done' ? 100 : state === 'current' ? Math.round(((index - first) / items.length) * 100) : 0;
      return `<li class="rail-${state}"><span style="width:${fill}%"></span><em>${c.id}</em></li>`;
    })
    .join('');

  main.innerHTML = `
    <section class="quiz" aria-labelledby="q-prompt">
      <div class="quiz-meta">
        <span>第 ${index + 1} / ${questions.length} 题</span>
        <strong>${chapter.title}</strong>
      </div>
      <div class="progress" role="progressbar" aria-label="答题进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
        <span style="width:${pct}%"></span>
      </div>
      <ol class="chapter-rail" aria-hidden="true">${rail}</ol>
      <p class="quiz-eta">${eta}</p>
      <p class="chapter-note">${chapter.note}</p>
      <h1 class="q-prompt" id="q-prompt" tabindex="-1">${prompt}</h1>
      <div class="options" role="group" aria-labelledby="q-prompt">${optionsHtml}</div>
      <div class="quiz-foot">
        <button class="link-btn" type="button" data-action="back" ${index === 0 ? 'disabled' : ''}>← 上一题</button>
        <span class="kbd-hint">${numberHint} 选择 · ← 上一题</span>
      </div>
    </section>`;

  scrollTop();
  const heading = document.getElementById('q-prompt');
  if (heading) heading.focus({ preventScroll: true });
}

function renderInterlude(next) {
  state.view = 'interlude';
  state.locked = false;
  const isFirst = next === 12;
  const mark = isFirst ? '第一章 · 梦的笔法' : '第二章 · 梦里的你';
  const text = isFirst
    ? '第一段看的是梦的笔法。下面换个位置：事情发生的时候，梦里的你站在哪儿。'
    : '梦里的你，看得差不多了。最后一段换一面：梦从哪儿取材，又肯借多少白天的东西。';

  main.innerHTML = `
    <section class="interlude">
      ${skySvg(isFirst ? 2 : 3)}
      ${moonSvg(isFirst ? 2 : 3)}
      <p class="mark">${mark}</p>
      <p class="lead">${text}</p>
      <button class="btn" type="button" data-action="continue">继续</button>
      <p class="back-row"><button class="link-btn" type="button" data-action="back">← 回到上一题</button></p>
    </section>`;
  scrollTop();
}

function answer(q, value) {
  if (state.locked) return;
  state.answers[q.id] = q.kind === 'force' ? { choice: value } : value;
  unlock();
  sfx.pick();
  paintSelection(value);
  state.locked = true;
  const delay = q.kind === 'likert' ? 240 : 300;
  window.setTimeout(() => {
    state.locked = false;
    advance();
  }, delay);
}

function paintSelection(value) {
  main.querySelectorAll('.opt').forEach((opt) => {
    opt.setAttribute('aria-pressed', String(opt.dataset.value === String(value)));
  });
}

function advance() {
  const q = currentQuestion();
  if (state.answers[q.id] === undefined) return;
  if (state.index === questions.length - 1) {
    finish();
    return;
  }
  const next = state.index + 1;
  if ((next === 12 || next === 24) && !state.shown.has(next)) {
    state.shown.add(next);
    state.interludeNext = next;
    sfx.turn();
    renderInterlude(next);
    return;
  }
  state.index = next;
  renderQuiz();
}

function goBack() {
  if (state.view === 'interlude') {
    state.view = 'quiz';
    state.interludeNext = null;
    renderQuiz();
    return;
  }
  if (state.index === 0) return;
  state.index -= 1;
  sfx.back();
  renderQuiz();
}

/* ---------------- 结算 ---------------- */

function finish() {
  sfx.finish();
  const result = score(state.answers);
  const ending = resolveEnding(result);
  const hiddenPrimary = Boolean(ending.primary);
  const data = hiddenPrimary ? hidden[ending.primary] : results[result.typeCode];
  state.result = { ...result, ending, data, hiddenPrimary };
  state.view = 'result';
  renderResult();
}

/* ---------------- 结果页 ---------------- */

function axisBlock(r) {
  return Object.keys(AXES)
    .map((key) => {
      const axis = r.axes[key];
      const meta = AXES[key];
      const e = axis.evidence;
      const basis = e
        ? `
          <div class="axis-basis">
            <span class="basis-label">一条关键线索 · 第 ${Number(String(e.qid).slice(1))} 题</span>
            「${e.prompt}」<br />你选了 <b>${e.text}</b>，往「${e.weight > 0 ? meta.leftName : meta.rightName}」的方向，
            ${Math.abs(e.weight) === 2 ? '这是全卷里最明确的一次' : '偏得轻一点'}。
          </div>`
        : `<div class="axis-basis"><span class="basis-label">一条关键线索</span>${axis.n ? '这一轴你大多落在中线，没有明显偏向。' : '这一轴这次没有作答记录。'}</div>`;

      const mainPct = axis.side === 'left' ? axis.pct : axis.otherPct;
      return `
        <div class="axis-row">
          <div class="axis-head">
            <span class="axis-name">${meta.label}</span>
            <span class="axis-score">偏向 <strong>${axis.sideName}</strong> · ${mainPct}%</span>
          </div>
          <div class="axis-bar" aria-hidden="true">
            <span class="left" style="width:${axis.pct}%"></span>
            <span class="right" style="width:${axis.otherPct}%"></span>
          </div>
          <div class="axis-ends">
            <span class="${axis.side === 'left' ? 'lean-left' : ''}"><b>${meta.leftName}</b> ${axis.pct}%</span>
            <span class="${axis.side === 'right' ? 'lean-right' : ''}"><b>${meta.rightName}</b> ${axis.otherPct}%</span>
          </div>
          ${basis}
          ${axis.tie ? `<p class="axis-tie">${meta.tieLabel}。这一版按最后三题的净方向落在「${axis.sideName}」；换一天再测，可能就翻到另一边。</p>` : ''}
        </div>`;
    })
    .join('');
}

function metricBlock(r) {
  const rows = Object.keys(METRICS)
    .map((key) => {
      const meta = METRICS[key];
      const pct = r.metricPcts[key];
      return `
        <div class="metric">
          <span title="${meta.note}">${meta.name}</span>
          <span class="track" aria-hidden="true"><span style="width:${pct}%"></span></span>
          <span class="value">${pct}%</span>
        </div>`;
    })
    .join('');

  return `
    <div class="metrics">${rows}</div>
    <p class="metric-note">
      四项单独计分，不参与类型判断。${r.spread >= 43
        ? '这次四项分得很开——不矛盾，很多人的梦本来就是分场合工作的。'
        : '这次四项比较接近，说明你的梦境体验在不同维度上大致同步。'}
    </p>`;
}

function renderResult() {
  const r = state.result;
  const d = r.data;
  const codeName = results[r.typeCode] ? results[r.typeCode].name : r.typeCode;

  const cards = Object.keys(d.cards)
    .map(
      (label) => `
      <article class="dream-card">
        <h3>${label}</h3>
        <p>${d.cards[label]}</p>
      </article>`
    )
    .join('');

  const scenes = d.scenes
    .map(
      (scene) => `
      <li>
        <span class="time">${scene.time}</span>
        <p>${scene.text}</p>
      </li>`
    )
    .join('');

  const symbols = d.symbols
    .map(
      (symbol) => `
      <article class="symbol">
        <h3>${symbol.name}</h3>
        <p>${symbol.reading}</p>
      </article>`
    )
    .join('');

  const rareChip = r.hiddenPrimary
    ? `<span class="chip chip-rare">隐藏结局</span>`
    : r.ending.secondary
      ? `<span class="chip chip-rare">触及隐藏结局 · ${r.ending.secondary}</span>`
      : '';

  const qualityLabel = { high: '高', medium: '中', low: '低' }[r.quality.level];
  const kicker = r.hiddenPrimary
    ? '稀有结局 · 隐藏档案'
    : `${r.uncertain ? '最接近的梦者档案' : '你的梦者档案'} · 清晰度 ${r.clarity}% · 稳定度 ${qualityLabel}`;
  const qualityNote = r.quality.level === 'low'
    ? '这次答案里有几处对不上：有的题前后矛盾，或回想力偏低。类型先当一个近似的落点，隔几天用最近记得的梦再测一次会更稳。'
    : r.quality.level === 'medium'
      ? '这次至少有一条轴靠近中线，或回想力不算高；类型只能算一个近似的落点，不必当成固定标签。'
      : '';

  main.innerHTML = `
    <article class="result">
      <div class="result-hero">
        ${skySvg(4)}
        ${moonSvg(4)}
        <p class="result-kicker">${kicker}</p>
        <h1 class="result-name">${d.name}</h1>
        <div class="result-code">
          <span class="chip">档案代号 ${d.code}</span>
          <span>${d.axisWords.join(' · ')}</span>
          ${r.hiddenPrimary ? `<span class="chip">底层类型 ${codeName}（${r.typeCode}）</span>` : ''}
          ${rareChip}
        </div>
        <p class="result-one-liner">${d.oneLiner}</p>
        <ul class="result-tags">${d.tags.map((tag) => `<li>#${tag}</li>`).join('')}</ul>
      </div>
      <p class="result-intro">${d.intro}</p>
      ${qualityNote ? `<p class="metric-note">${qualityNote}</p>` : ''}

      <section class="block" aria-labelledby="axes-title">
        <p class="block-title" id="axes-title">三条轴</p>
        <h2>你在这三条线上的位置</h2>
        ${axisBlock(r)}
      </section>

      <section class="block" aria-labelledby="metrics-title">
        <p class="block-title" id="metrics-title">四个指标</p>
        <h2>关于做梦本身</h2>
        ${metricBlock(r)}
        ${r.doorLine ? `<div class="quote-card note" style="margin-top:18px"><h3>梦之门</h3><p>${r.doorLine}</p></div>` : ''}
        ${r.attentionJoke ? `<p class="metric-note">${r.attentionJoke}</p>` : ''}
      </section>

      <section class="block" aria-labelledby="cards-title">
        <p class="block-title" id="cards-title">五张卡</p>
        <h2>你的梦，大概长这样</h2>
        <div class="dream-cards">${cards}</div>
      </section>

      <section class="block" aria-labelledby="scenes-title">
        <p class="block-title" id="scenes-title">三个日常片段</p>
        <h2>换成日子，是这个样子</h2>
        <ul class="scenes">${scenes}</ul>
      </section>

      <section class="block" aria-labelledby="facts-title">
        <p class="block-title" id="facts-title">长处与代价</p>
        <h2>它帮到你什么，又可能让你付出什么</h2>
        <div class="facts">
          <article class="fact"><h3>你可能擅长</h3><p>${d.skill}</p></article>
          <article class="fact"><h3>可能的代价</h3><p>${d.drain}</p></article>
          <article class="fact"><h3>常被误读成</h3><p>${d.misread}</p></article>
          <article class="fact task"><h3>今晚可以试</h3><p>${d.task}</p></article>
        </div>
      </section>

      <section class="block" aria-labelledby="symbols-title">
        <p class="block-title" id="symbols-title">符号透镜</p>
        <h2>三个反复出现的意象</h2>
        <div class="symbols">${symbols}</div>
        <p class="metric-note">这不是象征词典。同一意象在不同人那里常常接的是不同的情绪，这里只写你这个类型上常见的落点。</p>
      </section>

      <section class="block" aria-labelledby="pairs-title">
        <p class="block-title" id="pairs-title">合得来与互相耗</p>
        <h2>把两个人放在一起</h2>
        <div class="pairs">
          <article class="pair">
            <h3>合得来</h3>
            <strong>${d.match}</strong>
            <p>${d.matchCode}。${d.matchNote}</p>
          </article>
          <article class="pair clash">
            <h3>会互相耗</h3>
            <strong>${d.clash}</strong>
            <p>${d.clashCode}。${d.clashNote}</p>
          </article>
        </div>
      </section>

      <section class="block" aria-labelledby="quotes-title">
        <p class="block-title" id="quotes-title">语气对照</p>
        <h2>同一件事，你会怎么说</h2>
        <div class="quotes">
          <article class="quote-card"><h3>当朋友问「昨晚梦见啥了」</h3><p>${d.translation}</p></article>
          <article class="quote-card note"><h3>关于这一型</h3><p>${d.comment}</p></article>
        </div>
      </section>

      <section class="share-block" aria-labelledby="share-title">
        <p class="block-title" id="share-title">分享卡</p>
        <h2>把这张卡带走</h2>
        <p class="metric-note">1080 × 1440 PNG · 只包含类型、三轴和一句话 · 答案不上传</p>
        <div class="share-canvas-wrap" id="share-canvas-wrap" aria-label="分享卡预览"></div>
        <div class="share-actions">
          <button class="btn btn-small" type="button" data-action="download">下载分享卡</button>
          <button class="btn btn-small btn-ghost" type="button" data-action="copy">复制文案</button>
        </div>
        <p class="share-status" id="share-status" role="status" aria-live="polite"></p>
      </section>

      <section class="result-end" aria-labelledby="read-title">
        <h2 id="read-title">这份结果能做什么，不能做什么</h2>
        <p class="disclaimer">
          <strong>它能做</strong>：把你「梦怎么工作」讲清楚；三条轴各 12 道五级评定，四个指标各 5 道频率题（每个指标 1 道反向计分）。
        </p>
        <p class="disclaimer">
          <strong>它不能做</strong>：诊断、预测、吉凶判断，也解释不了某个具体的梦。
          梦的回忆受睡眠、压力、近期事件影响；同一个人隔几周再测，类型变化并不奇怪。
          如果你最近被梦或睡眠困扰到影响白天，找专业人士聊聊，比任何测评都合适。
        </p>
        <ul class="basis-list">
          <li><b>梦的内容分析</b>：连续性研究把梦的内容与清醒生活逐项对照，发现梦大量取材于日常关切（Domhoff，Dreaming 综述）。</li>
          <li><b>清醒梦</b>：Voss &amp; Hobson（2015）用 40Hz 刺激在 REM 期诱发清醒梦；清醒梦更像一种可训练的体验，而不是人格标签。</li>
          <li><b>威胁模拟</b>：Revonsuo（2000）把被追、坠落、被困这类梦解释为对威胁的演练——是一种理论，不是定论。</li>
          <li><b>梦的功能仍有争议</b>：记忆整合、情绪调节、副产物假说并存；本测评不押注任何一种。</li>
          <li><b>关于本测评</b>：题目按三轴各 12 题、指标各 5 题构造；没有常模，也没有信效度数据，请当自我观察用。</li>
        </ul>
        <div class="result-actions">
          <button class="btn" type="button" data-action="retest">重新测一次</button>
          <button class="btn btn-ghost" type="button" data-action="home">回首页</button>
        </div>
        <p class="muted-text">答案没有被保存。刷新页面，这次结果就散了。</p>
      </section>
    </article>`;

  mountShareCard();
  scrollTop();
}

function mountShareCard() {
  const wrap = document.getElementById('share-canvas-wrap');
  if (!wrap) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${state.result.data.name}的分享卡`);
  drawShareCard(canvas, { data: state.result.data, result: state.result, hiddenPrimary: state.result.hiddenPrimary });
  wrap.appendChild(canvas);
  state.canvas = canvas;
}

function setShareStatus(text) {
  const el = document.getElementById('share-status');
  if (el) el.textContent = text;
}

function downloadShareCard() {
  if (!state.canvas) return;
  state.canvas.toBlob((blob) => {
    if (!blob) {
      setShareStatus('这张图没能生成，换个浏览器再试。');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = shareFileName(state.result.data);
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setShareStatus('已开始下载。');
  }, 'image/png');
}

async function copyShareText() {
  const text = buildShareText(state.result, state.result.data);
  try {
    await navigator.clipboard.writeText(text);
    setShareStatus('文案已复制。');
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      setShareStatus('文案已复制。');
    } catch {
      setShareStatus('复制失败，可以手动选中分享卡上的文字。');
    }
    area.remove();
  }
}

/* ---------------- 动作与事件 ---------------- */

function startQuiz() {
  state.answers = {};
  state.index = 0;
  state.shown = new Set();
  state.interludeNext = null;
  state.locked = false;
  state.result = null;
  state.canvas = null;
  state.pendingReset = false;
  unlock();
  renderQuiz();
}

function resetQuiz() {
  state.pendingReset = false;
  startQuiz();
}

function syncMuteButton() {
  const button = document.querySelector('[data-action="mute"]');
  if (!button) return;
  button.setAttribute('aria-pressed', String(state.muted));
  button.setAttribute('aria-label', state.muted ? '开启音效' : '关闭音效');
  const label = button.querySelector('[data-mute-label]');
  if (label) label.textContent = state.muted ? '音效关' : '音效开';
}

function handleAction(action, button) {
  switch (action) {
    case 'start':
    case 'start-bottom':
      startQuiz();
      break;
    case 'home':
      renderHome();
      break;
    case 'mute': {
      state.muted = !state.muted;
      setMuted(state.muted);
      saveMuted(state.muted);
      if (!state.muted) unlock();
      syncMuteButton();
      break;
    }
    case 'back':
      goBack();
      break;
    case 'continue':
      state.index = state.interludeNext ?? state.index;
      state.interludeNext = null;
      renderQuiz();
      break;
    case 'download':
      downloadShareCard();
      break;
    case 'copy':
      copyShareText();
      break;
    case 'retest': {
      if (!state.pendingReset) {
        state.pendingReset = true;
        button.textContent = '确定重测？答过的会清掉';
        window.setTimeout(() => {
          if (!state.pendingReset) return;
          state.pendingReset = false;
          button.textContent = '重新测一次';
        }, 4000);
      } else {
        resetQuiz();
      }
      break;
    }
    default:
      break;
  }
}

document.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  if (actionEl) {
    unlock();
    handleAction(actionEl.dataset.action, actionEl);
    return;
  }

  const opt = event.target.closest('.opt');
  if (!opt || state.view !== 'quiz') return;
  const q = currentQuestion();
  if (!q || state.answers[q.id] !== undefined && state.locked) return;

  const rawValue = opt.dataset.value;
  let value = rawValue;
  if (q.kind === 'force') value = rawValue;
  else if (q.kind === 'likert') value = Number(rawValue);
  else if (q.kind === 'attention') value = Number(rawValue);
  else if (q.kind === 'door') value = rawValue;
  answer(q, value);
});

document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (state.view !== 'quiz') return;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    goBack();
    return;
  }
  const number = Number(event.key);
  if (!Number.isInteger(number) || number < 1) return;
  const q = currentQuestion();
  const options = q.kind === 'likert' ? likertOptions : q.options;
  const option = options[number - 1];
  if (!option) return;
  event.preventDefault();
  const value = q.kind === 'force' ? option.token : option.value;
  answer(q, value);
});

document.addEventListener('pointerdown', () => unlock(), { once: true });

renderHome();
syncMuteButton();
