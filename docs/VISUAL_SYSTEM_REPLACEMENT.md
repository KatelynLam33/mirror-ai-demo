# 视觉系统替换说明（Mirror AI）

> 当前版本：**v3 — Calm Space 视觉系统**。历史：v1 原生（米白/薰衣草紫）→ v2 Ahead UI/UX（浅紫画布）→ v3 Calm Space（暖上冷下渐变 + 衬线编辑体）。

## 1. v3 做了什么（Calm Space）

将 `calm-space-visual-system`（calm-space-visual-system.md + calm-space-design-tokens.json）整套视觉语言替换到 Mirror AI 全部页面，**产品定位与页面流程不变**：

| 层 | v2（Ahead） | v3（Calm Space） |
|---|---|---|
| 背景 | 纯浅紫 `#F3E5F5` | **calm-space-page-background 工程包**：奶油黄/杏桃/左侧柔粉/淡薰衣草/冰蓝/青蓝多层径向色场（页面根容器统一应用） |
| 标题字体 | 无衬线粗黑 | 衬线编辑体（Georgia/Songti）+ 无衬线正文 |
| 卡片 | 白 22px + 阴影 | 近白半透明 `rgba(255,255,255,.92)`、24px 圆角、极轻阴影 |
| 主 CTA | 紫色胶囊 | 暖黑 `#111A19` 胶囊（白字 14/600） |
| 选中态 | 紫色铺底 | 浅天蓝 `#DDF4F7` / 薄荷绿 `#43C99C`（深色文字） |
| 底部导航 | 白顶片 | 悬浮白色胶囊（999 圆角），激活项为深色胶囊+白图标 |
| 吉祥物 | 紫色圆团 | 天蓝→薰衣草→粉渐变云团，椭圆眼白+深瞳孔+高光 |
| 首页 Banner | 紫色渐变卡+黄吉祥物 | 白色卡片 + **工程包云朵角色（calm-cloud-float 4.8s 轻柔浮动），无底框** || 语义色 | Ahead 情绪色 | 粉彩化：粉 `#F5C7CB`、桃 `#F6D6B9`、天蓝、薄荷绿 |
| 动效 | 弹簧曲线 | 慢轻少：按压 .98 缩放、240ms 淡入、角色上下呼吸浮动 3.6s（intro 与 banner 共用），尊重 Reduce Motion |
| Intro 页 | onboarding 功能列表居中 | **按用户截屏 1:1 版式（除文字外，含排版间距）**：Mirror AI 标题 → 居中工程包云朵角色（静态）→ 深色胶囊按钮 → 底部小字口号 |

雷达图改为薄荷绿描边 + 淡青网格；日历选中日为天蓝色；贴纸选择器选中为浅天蓝填充。

## 2. 关键改动文件

- `src/styles.css`：整体重写为 Calm Space Token 体系（暖黑墨色 / 渐变氛围 / 衬线标题 / 悬浮胶囊导航 / 轻阴影 / 慢动效），类名保持兼容。
- `src/calm-space-page-background.css`：来自 calm-space-page-background 工程包，仅作用于页面根容器背景（奶油→杏桃→柔粉→薰衣草→冰蓝→青蓝多层色场）；`ui.jsx` 的共享页面根容器 `.screen` 统一挂载 `calm-space-page-background` 类，卡片/按钮/导航/弹窗不受影响。
- `src/ui.jsx`：`Mascot` 重绘为 Calm Space 云团（useId 渐变、椭圆眼白+瞳孔+高光、sleep/happy/wow 状态）；`StickerPicker`、`EvidenceDrawer` 样式跟随新系统。
- `src/pages/core.jsx`：首页 Hero 白色卡片 + **录屏提取的蓝色角色**（`public/mascot-blue.png`，394×392 透明 PNG，从录屏第 159 帧逐像素抠出）无底框呼吸浮动；`OnboardingPage` 按截屏版式重排：Mirror AI 标题 + 口号「每天记录一点，在亲密关系的多棱镜中看见自己」+ 大角色 + 深色胶囊按钮。
- `public/mascot-blue.png`：按 calm-space-emotion-assets 工程包使用 `onboarding-mascot-1024.png`（图 2 中央云朵角色透明原图，1024×1024）。
- Onboarding：**静态展示角色，不播放动效**（工程包规则）。
- 首页 Banner：复用同一 PNG，CSS 轻柔浮动 `calm-cloud-float`（4.8s cubic-bezier(.37,0,.22,1)，-10px 上浮 + -1° 旋转 + 1.012 缩放），并随 `prefers-reduced-motion` 完全静止。
- `public/stickers/`：替换为工程包 `assets/adapted/` 的 24 枚 Calm Space 云朵角色适配版表情（奶油桃—冰蓝—淡紫渐变），`src/data/stickers.js` 按工程包 README 编号/名称重写。
- 底部导航（按 ui-ux-pro-max 规范调整）：未选中项只显示 icon，选中项深色胶囊内一并显示中文标题；触控目标 ≥44×44px、图标 20px、图标与文字间距 6px、目标间距 8px、`aria-label` + `aria-current` 保证无障碍名称；不再做宽度动画（避免布局抖动）。
- `src/pages/report.jsx`：日历 / 雷达图 / 一行四格统计仅重着色，结构与交互不变。
- `index.html`：theme-color → `#F8E4C8`（渐变顶部色）。
- `docs/design-tokens.json`：更新为 Calm Space Token。
- 其余（日历、月份浏览、贴纸贴日期、日期回溯抽屉、24 枚贴纸资产）沿用 v2 功能，无逻辑改动。

## 3. 边界与未核实项（诚实标注）

- Calm Space 色值/圆角/间距为**复刻标定值**，不是原 App 源设计令牌（依据展示图可见画面标定）。
- 衬线字体为系统回退栈（Georgia → Songti SC → Noto Serif SC），未引入外部字体文件。
- 24 枚表情贴纸为第三方参考资产（NAVER TALK GRAPHIC STICKER），仅作用户自选表达贴纸使用；首页 Banner 表情按要求使用其中「双手合十」的蓝色表情（`06_blue_shy.png`，用途标签含「感谢」）。
- 破坏性操作使用柔化红色 `#E57373`（Calm Space 未定义红色语义，此为工程补充）。
- 拿到目标截图后应重新校准：渐变位置、字号、圆角、阴影与吉祥物形态。

## 4. 运行

```bash
npm install
npm run dev   # 开发
npm run build # 产物到 dist/
```

## 5. 最新调整（部署轮）

- 首页「最近记录」列表卡：`.list-card` 增加 `overflow: hidden`，行内容与卡片 24px 圆角统一裁切，消除方角溢出。
- 「我 → 关于」移除「重新观看引导页」行；改为**每次刷新 / 重新进入网址都先展示引导页**，从引导页点击「开始」进入 app（新访客走背景设置，老访客直接回首页）。
- 新增 `vite.config.js`：`preview/server.allowedHosts: true`，允许通过自定义域名与隧道访问（部署所需）。
- 部署（GitHub Pages 托管）：
  - 仓库：https://github.com/KatelynLam33/mirror-ai-demo（main = 完整源码，gh-pages = 构建产物）
  - 线上地址：**https://katelynlam33.github.io/mirror-ai-demo/**（永久有效，陌生人可直接访问）
  - 构建配置：`vite.config.js` 使用 `base: './'`（相对路径适配 Pages 子路径），全部图片资源改用 `import.meta.env.BASE_URL` 前缀。
  - 更新方式：改代码 → `npm run build` → 把 `dist/*` 提交到 `gh-pages` 分支并推送，GitHub 自动发布。
