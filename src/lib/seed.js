import { createManualTask, createTaskFromSteps } from './decompose'
import { todayStr, addDays } from './dates'
import { round5 } from './format'

const s = (stageLabel, titleCn, titleEn, nominal) => ({
  stageLabel,
  titleCn,
  titleEn,
  nominal,
  buffered: Math.min(55, round5(nominal * 1.2)),
})

// 示例数据：两个「手动比例拆解」任务 + 一个「AI 风格」具体步骤任务
export function buildSamples(strategy = 'balanced') {
  return [
    createManualTask({
      id: 'sample-exam',
      name: '期末专业课复习（药理学 + 病理学）',
      type: 'exam',
      deadline: addDays(todayStr(), 5),
      importance: 'high',
      strategy,
      dailyMinutes: 90,
      phases: [
        { id: 'ex1', name: '考纲梳理', weight: 15 },
        { id: 'ex2', name: '章节精读', weight: 45 },
        { id: 'ex3', name: '真题演练', weight: 30 },
        { id: 'ex4', name: '考前复盘', weight: 10 },
      ],
    }),
    createTaskFromSteps({
      id: 'sample-paper',
      name: '3000字病理学综述论文',
      type: 'paper',
      deadline: addDays(todayStr(), 12),
      importance: 'high',
      strategy,
      aiSource: 'sample',
      steps: [
        s('选题', '确定综述主题并写出 3 个研究问题', 'Pick a topic and write 3 research questions', 30),
        s('文献', '检索近 5 年高引文献并筛出 8 篇精读', 'Search recent papers and shortlist 8', 45),
        s('文献', '精读前 4 篇，摘录方法与关键结论', 'Deep-read first 4 papers', 45),
        s('文献', '精读后 4 篇，标出各家观点分歧', 'Deep-read last 4 papers', 45),
        s('大纲', '搭好三级标题与各节字数分配', 'Draft outline and word budget', 30),
        s('初稿', '写引言与研究背景', 'Write the introduction', 40),
        s('初稿', '写文献综述主体（上）', 'Draft review body (1)', 45),
        s('初稿', '写文献综述主体（下）', 'Draft review body (2)', 45),
        s('初稿', '写讨论、局限与结论', 'Write discussion and conclusion', 40),
        s('修改', '通读润色，统一术语与引用格式', 'Polish and unify citations', 40),
      ],
    }),
    createManualTask({
      id: 'sample-speech',
      name: '课程小组答辩 Pre',
      type: 'speech',
      deadline: addDays(todayStr(), 3),
      importance: 'medium',
      strategy,
      dailyMinutes: 60,
      phases: [
        { id: 'sp1', name: '素材整理', weight: 20 },
        { id: 'sp2', name: '讲稿撰写', weight: 30 },
        { id: 'sp3', name: 'PPT 制作', weight: 30 },
        { id: 'sp4', name: '排练答疑', weight: 20 },
      ],
    }),
  ]
}
