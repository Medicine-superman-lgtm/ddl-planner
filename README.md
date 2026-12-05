> **DDL planner**

---

# FocusFlow · v4 —— 手动比例拆解 + AI 智能拆解 + 物理弹簧动效

**FocusFlow v4 — Manual weighted phases or AI breakdown, with calm Apple-style motion**

纯前端、免登录、数据只存浏览器 `localStorage`。输入任务后，二选一：
- **✨ AI 智能拆解**：Vercel 云函数 + BYOK（自带 Key，无限次）+ 每日 5 次免费体验。失败时不再偷偷降级，而是内联提示并一键切到手动拆解。
- **✍️ 手动拆解**：自定义阶段 + 占比（数字 / 滑块 / 一键均分至 100%），系统按「距 DDL 可用总时长 × 占比」换算每阶段耗时与建议完成节点。

> v4 已**移除**旧版本地规则模板引擎；任务类型为：学术论文 / 考试复习 / 演讲 Pre / 自定义任务。

## 功能 · Features
- 任务总控 + 双列可折叠卡片、轻重缓急四象限、3 种排期算法、逾期自动均摊与一键顺延、精力三挡（摆烂模式聚焦转场）、番茄钟（细线进度环 + 呼吸光晕）、中英双语、BYOK「AI 设置」弹窗。
- 视觉：纸质感画布、纯白卡片 + 极细描边与弥散投影、等宽数字（`tabular-nums`）。
- 动效：Framer Motion 物理弹簧（`layoutId` 滑动胶囊、弹窗弹簧进出场、比例条弹性伸缩、勾选回弹与对勾绘制），并遵循系统「减少动态效果」。

## 运行 · Run
```bash
cd v4
npm install
npm run dev      # 本地预览（不含云函数，AI 拆解会内联提示，可用手动拆解）
npm run build
```

### 部署 Vercel（可选，启用 AI 内置体验）
将 `v4/` 作为 Root Directory 部署，在环境变量中配置 `AI_BASE_URL` / `AI_API_KEY` / `AI_MODEL`（OpenAI 兼容）。未配置时云函数返回 `503`，前端内联提示用户填自有 Key 或使用手动拆解。

## 目录 · Structure
```text
v4/
├─ api/decompose.js              # 云函数：BYOK 优先 → 环境变量 → 503
├─ src/
│  ├─ App.jsx
│  ├─ lib/ { decompose.js, ai.js, motion.js, seed.js, store.js, i18n.js, ... }
│  └─ components/ { TaskForm, SegmentedControl, AutoHeight, PhaseBar, PhaseStrip, EnergyBar, ... }
├─ README.md
└─ DEV_LOG.md
```

## 署名 · Attribution
**DDL planner**
