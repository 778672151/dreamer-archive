# 给 MiniMax 的前端排版修复提示词

> 用法：把下面「提示词正文」整段复制给 MiniMax（或任意编码 agent），让它先读文件再改。项目路径：`C:\Users\zuoye\Desktop\daima\ceping\dream-test`。只改 CSS，不改题库、计分、分享卡 canvas。

---

## 提示词正文

你是一个负责中文长页面排版的前端工程师。请修复这个静态测评站点的字号层级问题，只改 `assets/css/main.css`，不要重写页面结构。

### 项目事实

- 纯静态站点：`index.html` + 原生 ES modules，无框架、无构建时 CSS 处理。
- 样式只有一个文件：`assets/css/main.css`（约 1130 行）。
- 页面外壳宽度：`.shell { width: min(760px, calc(100% - 32px)) }`。
- 字体栈已定：
  - 衬线：`Georgia, "Noto Serif SC", "Songti SC", SimSun, serif`
  - 无衬线：`"Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`
- 配色变量已定：`--paper`、`--ink`、`--muted`、`--indigo`、`--rust` 等，禁止改配色。
- 页面状态：首页 → 58 题（两处幕间）→ 结果页 → 分享卡。结果页很长，桌面约 5000px 高。
- 分享卡是 canvas 固定像素绘制（`src/ui/share-card.js`），**不要动**；它不受 CSS 字号影响。

### 现在的问题

不是“整体太小”，而是层级没有统一标尺：

1. 结果页 `.result-name` 是 `clamp(40px, 9vw, 60px)`，正文是 `16px`；桌面端名字 60px、正文 16px，差 3.75 倍，第一屏像海报，往下读又突然变成小字。
2. 结果页同时存在 12px、13px、14px、16px、19px、20–24px、22–27px、40–60px 八种字号，且 12/13/14 三个“小字”级差只有 1px，视觉上分不出层级。
3. 题目页 `.q-prompt` 用 `clamp(24px, 4.6vw, 32px)`，结果页标题用 `9vw`；两者都依赖视口，窗口从 1280 拉到 1920 时字号会跳，但正文不跟着变，比例失衡。
4. `.quiz-meta`、`.block-title`、`.axis-ends` 等 12px 中文配 `letter-spacing: 0.12–0.2em`，中文被拉得很散，像标签又像正文，读起来费劲。
5. 结果页大量 13px 的 `.axis-basis`、`.result-code`、`.chip` 与 12px 的 `.axis-ends` 混在一起；手机上 12px 中文偏小。
6. `.result-intro` 没有阅读宽度上限（只有 `max-width: 40em`，但 16px 下约 640px，仍偏宽）；长段落一行 40 多个汉字，眼睛容易串行。

### 目标：先定一套字号标尺，再逐项替换

请在 `:root` 里增加以下变量（数值可按你的判断微调，但必须保持级差和上下限）：

```css
--fs-display: clamp(2.5rem, 1.6rem + 3.2vw, 3.5rem); /* 40–56，结果页名字 */
--fs-h1:      clamp(1.75rem, 1.35rem + 1.2vw, 2rem);  /* 28–32，题目题干 */
--fs-h2:      clamp(1.375rem, 1.15rem + 0.8vw, 1.625rem); /* 22–26，结果区块标题 */
--fs-h3:      1.125rem;   /* 18，卡片标题/轴名 */
--fs-body:    1.0625rem;  /* 17，正文；手机可 16 */
--fs-small:   0.875rem;   /* 14，辅助说明 */
--fs-meta:    0.8125rem;  /* 13，元信息/标签 */
--fs-micro:   0.75rem;    /* 12，仅用于极短标签，手机上不得小于 12 */
--lh-display: 1.08;
--lh-heading: 1.38;
--lh-body:    1.8;
```

然后按下面的映射替换（只列关键选择器，其余按同一规则类推）：

| 选择器 | 现在 | 改成 |
| --- | --- | --- |
| `.result-name` | `clamp(40px, 9vw, 60px)` | `var(--fs-display)`，`line-height: var(--lh-display)` |
| `.q-prompt` | `clamp(24px, 4.6vw, 32px)` | `var(--fs-h1)`，`line-height: 1.45` |
| `.block h2` | `clamp(22px, 3.6vw, 27px)` | `var(--fs-h2)` |
| `.result-one-liner` | `clamp(20px, 3.6vw, 24px)` | 22px 固定或 `clamp(1.25rem, 1.1rem + 0.5vw, 1.5rem)` |
| `.result-intro` | 16px，`max-width: 40em` | `var(--fs-body)`，`max-width: 34em`，`line-height: var(--lh-body)` |
| `.opt .text` | 16px | `var(--fs-body)`；手机上不小于 16px |
| `.axis-name` | 19px | `var(--fs-h3)` |
| `.axis-basis` | 13px | `var(--fs-small)`，`line-height: 1.75` |
| `.chip` / `.result-code` | 12/13px | `var(--fs-meta)` |
| `.axis-ends` | 12px | `var(--fs-meta)` |
| `.block-title` | 12px + 0.18em | 13px + 0.12em；中文标签不要超过 0.14em |
| `.quiz-meta` | 12px + 0.12em | 13px + 0.08em |
| `.chapter-note` | 13px | `var(--fs-small)` |
| `.home-privacy` | 14px | 15px，`line-height: 1.8` |
| `.result-note` / `.trust-note`（若存在） | 12/13px | `var(--fs-small)`，颜色保持 `--muted` |

### 具体还要做的

1. **统一纵向节奏**：定义 `--space-1: 8px` 到 `--space-6: 48px`，把 `.block` 的 44px、`.axis-row` 的 20px、`.result-one-liner` 的 26px 等改成同一套间距；桌面区块间距 48px，手机 36px。
2. **限制阅读宽度**：`.result-intro`、`.dream-card p`、`.scene p`、`.symbol p`、`.quote-card p` 的 `max-width` 控制在 34–36em；不要让 760px 容器里的中文长段铺满。
3. **中文行高**：正文 1.8，卡片 1.7，标题 1.35–1.45；不要给中文正文加 `letter-spacing`。
4. **移动端**：在 `max-width: 640px` 下，`.result-name` 不得小于 40px、不得大于 44px；`.q-prompt` 24px；正文 16px；`.opt` 最小高度 60px；`.axis-basis` 不小于 14px；任何正文不得小于 14px，只有 `.block-title`、`.quiz-meta` 这类极短标签可以 12–13px。
5. **不要用纯 `vw` 定字号**：所有字号必须是 `clamp(rem, ..., rem)` 或固定 rem；禁止 `font-size: 9vw`、`4.6vw` 这种整段随视口缩放的写法。
6. **保持层级不超过 6 档**：display / h1 / h2 / h3 / body / small；不要再出现 19px、17px、15px 混用。
7. **不改**：配色、字体栈、HTML 结构、JS、动画时长、分享卡 canvas、`prefers-reduced-motion` 规则。
8. **不要**：引入外部字体、CDN、新依赖；不要用 `!important`（现有的 reduced-motion 除外）；不要全局 `* { font-size: ... }`；不要把页面改成另一种视觉风格。

### 验收（必须实际跑，不能只说“已优化”）

1. 用 `npm run dev` 起本地服务，分别在 `1280×900`、`768×1024`、`390×844` 三个视口检查：
   - 首页、题目页（含 5 个选项）、结果页首屏、结果页中段、结果页底部、分享卡区域。
   - 390px 下 `document.documentElement.scrollWidth - window.innerWidth <= 1`，无横向滚动。
   - 题目页 5 个选项在 900px 高视口内不出现选项被截断；结果页无文字溢出卡片。
2. 输出一张「选择器 × 三视口」的 computed font-size / line-height 表，至少覆盖 `.result-name`、`.q-prompt`、`.block h2`、`.result-intro`、`.opt .text`、`.axis-basis`、`.block-title`。
3. 跑 `npm test`、`npm run build`、`npm run smoke`，三条都通过（smoke 会真开浏览器跑 58 题、下载分享卡、验离线单文件）。
4. 最后给出：改了哪些选择器、为什么、三张截图路径、仍未解决的风险。不要声称“视觉完美”，只报告你实际验证过的。

---

## 给使用者的备注

- 这份提示词故意把“改哪些选择器”和“验收命令”写死，避免 MiniMax 只把整体字号放大一圈。
- 如果 MiniMax 只能改一个文件，就让它只改 `assets/css/main.css`；`share-card.js` 的 1080×1440 是独立画布，不应跟着 CSS 变。
- 改完后建议先看 390px 的题目页和结果页，再回看 1280px；中文长页面的问题通常先在手机上暴露。
