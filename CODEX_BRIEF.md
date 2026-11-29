# 歌品 music-taste · 项目背景与优化需求

> 交接对象：Codex（或任何接手本项目的 AI 编码助手）
> 仓库：https://github.com/Designer-Awei/music-taste （GitHub Pages 部署，已绑定 https://musictaste.cc）
> 本文件位置：仓库根目录 `CODEX_BRIEF.md`

---

## 一、项目是什么

**歌品（music-taste）**：用户粘贴 QQ 音乐歌单分享链接，一键生成「音乐人格解析」——可视化图表 + 16 型人格卡 + 可分享传播图。定位是**传播向网页**（对标网易云年度报告/MBTI 测试的刷屏逻辑），不是工具站。

### 核心用户流程

```
粘贴分享链接（手机 QQ 音乐「分享→复制链接」的 URL 或纯歌单 ID）
→ 纯前端解析（Meting API，CORS 开放）拉取全部曲目（歌名/歌手/songmid）
→ 秒出结果：16 型人格卡 + 三层文案 + 三张图表 + 歌单导出（CSV/JSON/TXT）
→ 点「导出」弹出分享预览模态窗：手绘 canvas 分享卡（人格名+数据+解析语+网址+二维码）
→ 下载 PNG 发社交平台，扫码回流（二维码指向 musictaste.cc/?id=歌单ID 自动解析）
```

### 技术架构（当前）

- **纯静态单页站，零后端**，GitHub Pages 托管，自定义域名 musictaste.cc
- 文件结构：`index.html`（主页）+ `skill/index.html`（Agent 记忆接入说明页）+ `download/index.html`（完整歌单 TXT 导出页）+ `vendor/`（echarts.min.js / qrcode.js / html2canvas.min.js）
- **零外部 CDN**（全部自托管 vendor，断网/被墙场景不裂图——曾因外部依赖出过事故，这是硬约束）
- 数据接口（均为浏览器直连，无后端）：
  - 歌单解析：`https://vercel-meting-api.musifei.org/api?server=tencent&type=playlist&id={歌单ID}` → `[{title, author, songmid, pic, lrc, url}]`（CORS `*`）
  - 歌词（备用）：同上 `type=lrc&id={songmid}` → LRC 文本
- 16 型人格：4 口味轴（广度/深耕 × 华语/世界 × 怀旧/潮流 × 甜系/苦系）组合出 16 型，命名在 `TYPES` 映射表
- 三层文案输出：画像叙事（给人）/ AI 助手记忆块（结构化事实，喂 Hermes/Codex/DSH）/ 创作提示词模板（变量填实值）
- 分享卡：`openShare()` 纯 canvas 手绘（渐变背景+文字排版+二维码），`makeQR()` 用本地 qrcode-generator 逐模块绘制
- 歌单导出 `download()`：Blob + `<a download>`

### 必须遵守的既有约定

1. **纯前端零后端**（Cloudflare Workers 代理类方案除外，见需求三）
2. **零外部 CDN 依赖**，新资源一律进 `vendor/`
3. 传播向文案（页面标题/按钮/提示都要像给人看的分享产品，禁止开发者黑话上 UI）
4. 数据只在浏览器本地处理（隐私卖点）
5. 生成分享图片的 DOM/Canvas 在 4G 网络+中端手机上要能流畅完成

---

## 二、Mission 1：周期与目标

**周期**：2026.11.30 ~ 12.20（约 3 周）
**定位**：做成一个能自发传播的「音乐人格测试」网页——参考 MBTI 测试、网易云年度报告的刷屏逻辑。成败标准是「用户愿意主动把生成的卡片发到朋友圈/小红书/群聊」。
**验收**：手机端 + 桌面端体验完整可用；生成的分享图好看且信息完整（人格名、核心数据、解析语、网址、二维码）；首屏与解析响应快（见需求四）。

## 三、Mission 2：UI 美化 + 多端适配

### 现状问题

桌面端尚可（深色渐变海报风），**移动端粗糙**：字号/间距偏大、卡片双列拥挤、模态窗 430px 在小屏贴边、触控目标偏小、canvas 分享卡预览在窄屏缩放后偏小、图表在小屏文字挤压。整体缺统一的设计语言（圆角/间距/渐变/字号没有规范）。

### R1 · UI 美化（保留深色海报基调）

- 确定设计规范：色板（现有渐变系：#ff4d8d / #7b61ff / #ffd93d / 深底 #0c0c1d）、圆角、间距、字号阶梯
- 首页视觉层级：Hero → 人格海报卡（页面视觉核心，要有"晒"的欲望）→ 图表 → 三层文案 → 导出
- 人格海报卡质感对标"值得截图"级别：字体层次、光效、装饰元素、呼吸感动画（CSS 即可）
- 图表样式统一（配色跟主题走，暗色透明底，数值标签样式一致）
- 加载/过渡动效：解析进度有节奏感，结果出现有 reveal 动效
- 小屏可长按保存的海报图质量检查（文字不糊、二维码够大）

### R2 · 多端适配

- 移动端（375px 起）：单列布局、图表全宽、按钮全宽、字号阶梯缩放、触控目标 ≥44px
- 模态窗移动端全屏化（分享卡尽量占满屏，预览即所得）
- 桌面端（1280px+）：内容区居中限宽、图表双列
- 超宽屏不散架
- 测试矩阵：iPhone SE / iPhone 14 / iPad / 1280 桌面 / 1920 桌面（Chrome DevTools 模拟即可）
- 二维码在最终 PNG 里要 ≥180px，保证任何手机扫码可识别

### R3 · 批量查年代 + 年代图表（重要，想办法解决）

**需求**：恢复「发布年代分布」图表（00年代/10年代/20年代……柱状图），并在叙事文案/记忆块里输出"其中 00 年代歌曲 xx 首（占比 xx%）"这类年代统计。要求**批量、快速**（理想 <30 秒查完 300 首），不接受逐首限速查询（现状的 MusicBrainz 1 req/s 方案已被否决并移除出关键路径）。

**已排除的路线**：
- ❌ MusicBrainz WS/2 逐首查：CORS 开放但限速 1 次/秒，296 首要 5 分钟
- ❌ QQ 音乐官方接口直连：`u.y.qq.com/cgi-bin/musicu.fcg` 的 song/album 详情里**确实有发布时间字段**（`time_release` / 专辑 `time_public`），但**无 CORS 头**，浏览器直连必死
- ❌ 网易云 web API（`music.163.com/api/search/get/web` + `song/detail`）：数据全（publishTime）但同样无 CORS

**可能的突破口（供调研）**：
- ✅ JSONP：网易/QQ 老接口历史上支持 `callback` 参数（实测 `music.163.com/api/search/get/web` 的 callback 被忽略，但其他端点如 `/api/song/detail` 值得再试）
- ✅ 免费边缘函数代理：Cloudflare Workers / Vercel Edge（有免费额度）转发网易/QQ 详情接口，**批量 ids 一次查完**（网易 `/api/song/detail/?ids=[...]` 支持批量），带 Cache API；用户可接受注册 Cloudflare 免费账号部署一个 20 行的 worker
- ✅ 其他 CORS 开放的音乐元数据 API：AcoustID/MusicBrainz bulk、ListenBrainz、Deezer API（`api.deezer.com` 据称 CORS 开放且有 search+release date）、iTunes Search API（CORS 开放，但中文曲库命中率低，实测"黄小琥 没那么简单"命中 0）
- ✅ QQ 音乐其他端点/H5 页面内的 JSONP 或图片/封面接口间接推年代（如专辑封面 URL 里的 albummid → 二次查询）
- ✅ 如果只能做到"大部分命中"：允许启发式兜底（歌手活跃期字典 ERA_DICT 已内置在 index.html），图表标注识别率

**验收**：300 首歌单从粘贴链接到年代图表出全 <30 秒（或明确的进度+后台补全）；识别率 ≥85%（以"没那么简单-黄小琥 / Attention-Charlie Puth / 许嵩-素颜"等 20 首样本测试）；未识别歌曲归入"未知"桶并标注识别率。

### R4 · 页面响应速度分析与优化（新增）

**需求**：分析当前页面打开、解析完成、生成分享图的响应速度，**分解各阶段耗时**，制定并执行优化，输出优化前后对比。

**测量要求**（用 Performance API / Resource Timing / 自打点，输出表格）：
1. **首次响应**：HTML 首字节（TTFB）→ 首屏可交互（DOMContentLoaded / FCP / LCP）
2. **解析完成**：从点击「开始解析」到人格卡+图表全部渲染出的墙钟时间（拆解：Meting 请求耗时 / 分析计算耗时 / 图表渲染耗时）
3. **分享图生成**：从点「导出」到 canvas 绘制完成可下载的耗时
4. 分设备记录（桌面/移动端模拟），用 4G 节流再测一轮

**已知的可疑点（待验证后优化）**：
- `vendor/echarts.min.js`（约 1MB）是**同步阻塞**加载且全量引入——考虑 `defer`、动态 import（解析出结果才加载）、或 ECharts 按需注册（柱/环/雷达三个图用不到全量）
- `vendor/html2canvas.min.js`（198KB）疑似**已不被使用**（分享卡是手绘 canvas，不走 html2canvas）——确认后删除 script 与文件
- `vendor/qrcode.js`（56KB）可 defer（只在点导出时才用）
- Hero/首屏 CSS 与关键 JS 内联，非关键资源懒加载
- Meting 请求可与用户交互动画并行、加超时与重试提示

**优化手段不限于以上**，鼓励用 Lighthouse/Performance 面板找到真实瓶颈再动手。
**验收**：输出优化前后对比表（首屏 LCP、解析完成、分享图生成 三项）；移动端 4G 模拟下首屏 LCP < 2.5s、解析完成 < 3s（不含网络异常）；Lighthouse Performance ≥ 90（桌面）/ ≥ 75（移动）。

## 四、开发与验收流程

- 分支开发，PR 合并到 main（GitHub Pages 自动部署）
- 每项需求完成后附：改动说明 + 自测结果（截图/录屏 + 关键数据，如响应时间表）
- **多端适配验收必须附移动端模拟截图**（375px 和 430px 两个宽度）
- 性能优化必须附**优化前后数据对比表**
- 真实歌单可用于测试（公开）：`https://i2.y.qq.com/n3/other/pages/details/playlist.html?...&id=1069157815`（296 首，id=1069157815）
- 测试注意：Meting 是第三方免费实例，偶发限流属正常，重试机制要有；勿把歌单数据上传到任何服务器

## 五、暂缓项

- 老化效果、弹幕、音频可视化等重效果（控制包体，别拖慢首屏——与需求四冲突时以速度优先）
- 用户系统/历史记录（无后端，不做）

## 附：当前关键文件地图

| 文件 | 内容 |
|---|---|
| `index.html` | 主页全部逻辑：解析（extractId/fetchPlaylist）、分析（analyze/persona/buildOutputs）、图表（renderCharts，ECharts）、分享卡（openShare/makeQR/wrapText）、导出（download/exportCsv/exportJson/exportTxt） |
| `skill/index.html` | Agent 记忆接入说明（Hermes/Codex/DSH 怎么吃记忆块） |
| `download/index.html` | 完整歌单 TXT 导出页（支持 `#id=` 参数自动解析） |
| `vendor/` | echarts.min.js / qrcode.js / html2canvas.min.js（全部本地化，勿引外部 CDN） |
| `CNAME` | musictaste.cc |

域名与部署：GitHub Pages + 自定义域名 musictaste.cc（DNS 已在阿里云配好 A 记录 185.199.108-111.153 + www CNAME）。
