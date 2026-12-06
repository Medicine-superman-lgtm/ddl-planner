export const OFFICIAL_SIGNATURE = {
  zhTitle: '2026 AI Vibe Coding 大赛',
  zhOrg: '主办单位｜香港中文大学（深圳）人文社科学院跨文化交流学科部',
  enTitle: '2026 AI Vibe Coding Competition',
  enLine1: 'Presented by the Division of Intercultural Communication',
  enLine2: 'School of Humanities and Social Science',
  enLine3: 'The Chinese University of Hong Kong, Shenzhen',
}

export const translations = {
  cn: {
    'app.name': 'FocusFlow',

    // 顶栏
    'energy.idle': '摆烂',
    'energy.tired': '微累',
    'energy.full': '满血',
    'nav.over': '超 {m}m',
    'nav.new': '新建',
    'nav.more': '更多设置',

    // 今日全局负荷悬浮卡
    'load.title': '今日全局负荷',
    'load.dailyCap': '每日可用上限',
    'load.rhythm': '全局排期节奏',
    'strategy.balanced': '均衡推进',
    'strategy.priority_front': '高优前置',
    'strategy.ramp_up': '渐进爬坡',
    'load.deferExcess': '温和顺延超出项（{m}m）至明天',

    // 更多菜单 & 关于弹窗
    'menu.byok': 'AI 拆解设置 (BYOK)',
    'menu.freeBadge': '{remain}/{limit} 免费',
    'menu.byokConfigured': '已配置',
    'menu.lang': '切换语言',
    'menu.langBadge': '中 / EN',
    'menu.about': '关于 / About',
    'menu.restoreSample': '恢复示例数据',
    'menu.clearAll': '清空全部任务',
    'menu.clearConfirm': '再点一次确认清空',

    'about.title': '关于 FocusFlow',
    'about.desc':
      'FocusFlow 是一款面向高压力 DDL 场景的低干扰任务拆解与专注工具。通过 AI 微步骤拆解、三档精力自适应视图（摆烂 / 微累 / 满血）与零干扰番茄钟，帮助你卸下启动负担，先做好眼前的 15 分钟小事。',
    'about.close': '知道了',

    // 满血模式（左右主从）
    'full.allProjects': '全部项目 ({n})',
    'full.sortDeadline': '按截止远近 ↕',
    'full.sortPriority': '按轻重缓急 ↕',
    'full.daysLeft': '剩 {d} 天',
    'full.dueToday': '今日截止',
    'full.overdue': '超 {d} 天',
    'full.ddlLine': 'DDL {date}（{remain}）',
    'full.deferToday': '顺延今日未完成',
    'full.deleteConfirm': '确认删除？',
    'full.stageProgress': '阶段进度',
    'full.filterAll': '全部',
    'full.focusBtn': '专注',
    'full.collapseFuture': '收起后续日程 ↑',
    'full.expandFuture': '展开后续日程（{n} 天） ↓',
    'full.noStepsInFilter': '当前筛选下暂无步骤',

    // 微累模式
    'tired.title': '今日优先小事',
    'tired.subtitle': '已按当前节奏为你筛出最优先的短时步骤，做完这几件就可以安心休息',
    'tired.doneSection': '今日已完成 ({n})',
    'tired.allClear': '今天待办都搞定啦，安心去休息吧 ✨',

    // 摆烂模式
    'idle.start15': '先做 15 分钟',
    'idle.swap': '换一件',
    'idle.done': '做完了',
    'idle.doneToast': '搞定一件小事 ✨',
    'idle.allDoneTitle': '全部小事都已完成 ✨',
    'idle.allDoneSub': '没有任何负担了，好好放松一下吧。',

    // 空状态
    'empty.title': '当前还没有项目',
    'empty.desc': '新建一个 DDL 任务，或恢复示例项目来体验三档精力视图。',
    'empty.new': '+ 新建任务',
    'empty.sample': '恢复示例数据',

    // 极简番茄钟
    'pomo.back': '返回',
    'pomo.paused': '已暂停 · 点击圆环继续',
    'pomo.reset': '重置',
    'pomo.complete': '完成',

    // 新建 DDL 任务弹窗
    'form.title': '新建 DDL 任务',
    'form.mode.ai': '✨ AI 智能拆解',
    'form.mode.manual': '✍️ 手动极简拆解',
    'form.name': '任务名称',
    'form.name.placeholder': '例如：操作系统期末复习 / ACL 论文实验补跑',
    'form.type': '任务类型',
    'form.type.paper': '学术论文',
    'form.type.exam': '备考复习',
    'form.type.speech': '演讲汇报',
    'form.type.custom': '自定义任务',
    'form.deadline': '截止日期 (DDL)',
    'form.priority': '轻重缓急',
    'importance.high': '紧急重要',
    'importance.medium': '重要稳推',
    'importance.low': '顺手可做',

    'form.ai.bgLabel': '补充背景（选填，自动拆成 15 分钟微步骤）',
    'form.ai.bgPlaceholder': '粘贴作业要求、评分标准、考纲重点或你卡住的地方…',
    'form.ai.attachHint': '📎 可附考纲截图或 PDF（≤10MB）',
    'form.ai.sampleSyllabus': '附上示例考纲',
    'form.ai.sampleApplied': '已填入示例考纲',
    'form.ai.quotaLeft': '✨ 今日免费 AI 拆解剩余 {remain}/{limit} 次',
    'form.ai.byokActive': '✨ 已启用自有 Key（无限次 AI 拆解）',
    'form.ai.configKey': '配置 Key',
    'form.ai.processing': '正在解析附件…',
    'form.ai.unavailable':
      '当前无法使用 AI 拆解（免费次数已用完或网络波动），你可以配置自有 API Key，或一键切换为「手动极简拆解」。',
    'form.ai.switchManual': '切换为手动极简拆解',

    'form.manual.label': '输入拆解小步骤（每行一步）',
    'form.manual.placeholder':
      '第一步：列出提纲结构\n第二步：完成核心实验图表\n第三步：通读润色并导出 PDF',
    'form.manual.error': '请至少输入一行拆解步骤',

    'form.cancel': '取消',
    'form.submit': '生成无压计划',
    'form.submitting': '正在生成计划…',
    'form.error.name': '请先填写任务名称',
    'form.error.deadline': '截止日期不能早于今天',

    // 文件提示
    'ai.files.statusImage': '已优化图片',
    'ai.files.statusText': '已提取 {n} 字',
    'ai.files.errLimit': '单次最多附带 2 个文件',
    'ai.files.errSize': '单个文件需 ≤ 10MB',
    'ai.files.errType': '仅支持 JPG / PNG / WebP / PDF / TXT / MD',
    'ai.files.errParse': '文件解析失败，请确认文件未损坏',

    // AI 设置弹窗 (BYOK)
    'ai.modal.title': 'AI 拆解设置 (BYOK)',
    'ai.modal.subtitle': '支持任意 OpenAI 兼容接口（千问 / DeepSeek / OpenAI / OpenRouter）',
    'ai.modal.privacy': '密钥仅保存在您的浏览器本地，绝不上传至任何数据库。',
    'ai.modal.statusByok': '当前模式：已启用自有 Key（无限次 AI 拆解）',
    'ai.modal.statusFree': '今日剩余免费 AI 拆解：{remain}/{limit} 次（填入自有 Key 可无限使用）',
    'ai.modal.baseUrl': 'API Base URL（选填）',
    'ai.modal.baseUrl.placeholder': '例如：https://dashscope.aliyuncs.com/compatible-mode/v1',
    'ai.modal.apiKey': 'API Key（选填）',
    'ai.modal.apiKey.placeholder': 'sk-...',
    'ai.modal.model': 'Model 名称（选填）',
    'ai.modal.model.placeholder': '例如：qwen3.8-flash / deepseek-chat',
    'ai.modal.save': '保存设置',
    'ai.modal.clear': '清空配置',
    'ai.modal.savedToast': 'AI 设置已保存至本地浏览器',
    'ai.modal.clearedToast': '已恢复默认体验模式',

    // 轻提示
    'toast.deferExcess': '已温和顺延 {n} 项（{m}m）至明天',
    'toast.deferredTask': '已将今日未完成顺延至后续 {d} 天',
    'toast.rhythmChanged': '已切换排期节奏为「{name}」',
    'toast.manualCreated': '已生成无压拆解计划 ✨',
    'toast.aiCreated': '已完成 AI 微步骤拆解 ✨',
    'toast.visionFallback': '当前模型暂不支持识图，已结合文字信息完成拆解',
    'toast.sampleRestored': '已恢复示例项目数据',
    'toast.cleared': '已清空全部任务',
    'toast.autoRebalance': '已自动将 {n} 项昨日未完成均摊至后续日程',
  },

  en: {
    'app.name': 'FocusFlow',

    'energy.idle': 'Chill',
    'energy.tired': 'Light',
    'energy.full': 'Full',
    'nav.over': '+{m}m over',
    'nav.new': 'New',
    'nav.more': 'More',

    'load.title': 'Global Daily Load',
    'load.dailyCap': 'Daily capacity',
    'load.rhythm': 'Scheduling rhythm',
    'strategy.balanced': 'Balanced',
    'strategy.priority_front': 'Priority first',
    'strategy.ramp_up': 'Gentle ramp',
    'load.deferExcess': 'Gently defer excess ({m}m) to tomorrow',

    'menu.byok': 'AI Settings (BYOK)',
    'menu.freeBadge': '{remain}/{limit} free',
    'menu.byokConfigured': 'Configured',
    'menu.lang': 'Language',
    'menu.langBadge': '中 / EN',
    'menu.about': 'About',
    'menu.restoreSample': 'Restore sample data',
    'menu.clearAll': 'Clear all tasks',
    'menu.clearConfirm': 'Tap again to confirm',

    'about.title': 'About FocusFlow',
    'about.desc':
      'FocusFlow is a calm, low-friction DDL task breakdown and focus workspace. With 15-min AI micro-steps, three adaptive energy views, and a distraction-free timer, it helps you beat overwhelm one small step at a time.',
    'about.close': 'Got it',

    'full.allProjects': 'All Projects ({n})',
    'full.sortDeadline': 'By deadline ↕',
    'full.sortPriority': 'By priority ↕',
    'full.daysLeft': '{d}d left',
    'full.dueToday': 'Due today',
    'full.overdue': '{d}d over',
    'full.ddlLine': 'DDL {date} ({remain})',
    'full.deferToday': 'Defer unfinished today',
    'full.deleteConfirm': 'Confirm?',
    'full.stageProgress': 'Stage Progress',
    'full.filterAll': 'All',
    'full.focusBtn': 'Focus',
    'full.collapseFuture': 'Hide future schedule ↑',
    'full.expandFuture': 'Show upcoming ({n}d) ↓',
    'full.noStepsInFilter': 'No steps in this stage',

    'tired.title': 'Top Priorities Today',
    'tired.subtitle': 'Only the top 2–3 short steps for today — finish these and rest guilt-free',
    'tired.doneSection': 'Completed today ({n})',
    'tired.allClear': 'All set for today — take a well-deserved break ✨',

    'idle.start15': 'Do 15 minutes',
    'idle.swap': 'Another one',
    'idle.done': 'Done',
    'idle.doneToast': 'One small step done ✨',
    'idle.allDoneTitle': 'Everything is done ✨',
    'idle.allDoneSub': 'Zero pressure left — enjoy your rest.',

    'empty.title': 'No projects yet',
    'empty.desc': 'Create a new DDL task or restore sample projects to explore all 3 energy views.',
    'empty.new': '+ New Task',
    'empty.sample': 'Restore sample data',

    'pomo.back': 'Back',
    'pomo.paused': 'Paused · tap ring to resume',
    'pomo.reset': 'Reset',
    'pomo.complete': 'Complete',

    'form.title': 'New DDL Task',
    'form.mode.ai': '✨ AI Breakdown',
    'form.mode.manual': '✍️ Quick Manual',
    'form.name': 'Task name',
    'form.name.placeholder': 'e.g. OS Final Review / ACL Paper Experiments',
    'form.type': 'Task type',
    'form.type.paper': 'Academic Paper',
    'form.type.exam': 'Exam Prep',
    'form.type.speech': 'Presentation',
    'form.type.custom': 'Custom Task',
    'form.deadline': 'Deadline (DDL)',
    'form.priority': 'Priority',
    'importance.high': 'Urgent & Key',
    'importance.medium': 'Steady Push',
    'importance.low': 'Nice to Do',

    'form.ai.bgLabel': 'Context (optional, auto-split into 15m micro-steps)',
    'form.ai.bgPlaceholder': 'Paste assignment rubric, syllabus key points, or blockers…',
    'form.ai.attachHint': '📎 Attach syllabus image or PDF (≤10MB)',
    'form.ai.sampleSyllabus': 'Insert sample syllabus',
    'form.ai.sampleApplied': 'Sample syllabus inserted',
    'form.ai.quotaLeft': '✨ Free AI breakdowns today: {remain}/{limit}',
    'form.ai.byokActive': '✨ Custom API Key active (unlimited)',
    'form.ai.configKey': 'Set Key',
    'form.ai.processing': 'Processing file…',
    'form.ai.unavailable':
      'AI breakdown is currently unavailable (quota reached or offline). Configure your own API Key or switch to Quick Manual.',
    'form.ai.switchManual': 'Switch to Quick Manual',

    'form.manual.label': 'Enter micro-steps (one per line)',
    'form.manual.placeholder':
      'Step 1: Draft outline structure\nStep 2: Finish core experiment plots\nStep 3: Proofread and export PDF',
    'form.manual.error': 'Please enter at least one step',

    'form.cancel': 'Cancel',
    'form.submit': 'Generate Calm Plan',
    'form.submitting': 'Generating…',
    'form.error.name': 'Please enter a task name',
    'form.error.deadline': 'Deadline cannot be earlier than today',

    'ai.files.statusImage': 'Image optimized',
    'ai.files.statusText': '{n} chars extracted',
    'ai.files.errLimit': 'Up to 2 files allowed',
    'ai.files.errSize': 'Each file must be ≤ 10MB',
    'ai.files.errType': 'Supports JPG / PNG / WebP / PDF / TXT / MD',
    'ai.files.errParse': 'Could not parse file',

    'ai.modal.title': 'AI Settings (BYOK)',
    'ai.modal.subtitle': 'Compatible with any OpenAI-style endpoint (Qwen / DeepSeek / OpenAI)',
    'ai.modal.privacy': 'Your API key is stored only in your local browser and never uploaded to any database.',
    'ai.modal.statusByok': 'Active: Custom API Key (unlimited AI breakdowns)',
    'ai.modal.statusFree': 'Free AI breakdowns today: {remain}/{limit} (add your own key for unlimited)',
    'ai.modal.baseUrl': 'API Base URL (optional)',
    'ai.modal.baseUrl.placeholder': 'e.g. https://api.openai.com/v1',
    'ai.modal.apiKey': 'API Key (optional)',
    'ai.modal.apiKey.placeholder': 'sk-...',
    'ai.modal.model': 'Model name (optional)',
    'ai.modal.model.placeholder': 'e.g. qwen3.8-flash / gpt-4o-mini',
    'ai.modal.save': 'Save settings',
    'ai.modal.clear': 'Clear',
    'ai.modal.savedToast': 'AI settings saved locally',
    'ai.modal.clearedToast': 'Restored default mode',

    'toast.deferExcess': 'Gently deferred {n} step(s) ({m}m) to tomorrow',
    'toast.deferredTask': 'Deferred unfinished steps across next {d} day(s)',
    'toast.rhythmChanged': 'Switched rhythm to "{name}"',
    'toast.manualCreated': 'Calm plan created ✨',
    'toast.aiCreated': 'AI micro-steps generated ✨',
    'toast.visionFallback': 'Model lacks vision — generated using text context',
    'toast.sampleRestored': 'Sample projects restored',
    'toast.cleared': 'All tasks cleared',
    'toast.autoRebalance': 'Redistributed {n} missed step(s) across upcoming days',
  },
}

export function makeT(lang) {
  return (key, vars) => {
    let s = translations[lang]?.[key] ?? translations.cn[key] ?? key
    if (vars) {
      for (const k of Object.keys(vars)) {
        s = s.split(`{${k}}`).join(String(vars[k]))
      }
    }
    return s
  }
}
