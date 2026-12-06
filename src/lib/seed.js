import { createTaskFromSteps } from './decompose'
import { todayStr, addDays } from './dates'

// 默认预置 3 个真实大学生项目示例：
// 1. 计算机网络期末复习（含考纲梳理 / 核心章节精读 / 历年真题模考 3 阶段，1/4 已完成，合计 1 小时 10 分）
// 2. 多模态评测论文初稿收尾
// 3. 实习双周组会汇报 Slides
// 今日总负荷精准设计为 95m（超出默认 1.5h=90m 上限 5m），打开即可直观体验「◯ 超 5m」与一键温和顺延！
export function buildSamples() {
  const d0 = todayStr()
  const d1 = addDays(d0, 1)
  const d2 = addDays(d0, 2)
  const d3 = addDays(d0, 3)
  const d4 = addDays(d0, 4)

  return [
    createTaskFromSteps({
      id: 'sample-net',
      name: '计算机网络期末复习',
      type: 'exam',
      deadline: addDays(d0, 5),
      importance: 'high',
      aiSource: 'sample',
      preserveDates: true,
      steps: [
        {
          id: 'net-1',
          stageLabel: '考纲梳理',
          titleCn: '梳理五层协议栈高频考点与题型分值',
          titleEn: 'Map 5-layer protocol stack key topics & weights',
          nominal: 15,
          dueDate: d0,
          completed: true,
        },
        {
          id: 'net-2',
          stageLabel: '考纲梳理',
          titleCn: '整理子网划分 CIDR 与路由表计算速查卡',
          titleEn: 'Summarize CIDR subnetting & routing cheat sheet',
          nominal: 20,
          dueDate: d0,
          completed: false,
        },
        {
          id: 'net-3',
          stageLabel: '核心章节精读',
          titleCn: '精读 TCP 流量控制、拥塞控制与三次握手',
          titleEn: 'Review TCP flow/congestion control & handshake',
          nominal: 20,
          dueDate: d1,
          completed: false,
        },
        {
          id: 'net-4',
          stageLabel: '历年真题模考',
          titleCn: '限时刷近两年期末真题计算大题并订正',
          titleEn: 'Timed drill on past 2 years exam problems',
          nominal: 15,
          dueDate: d2,
          completed: false,
        },
      ],
    }),

    createTaskFromSteps({
      id: 'sample-paper',
      name: '多模态评测论文初稿收尾',
      type: 'paper',
      deadline: addDays(d0, 7),
      importance: 'high',
      aiSource: 'sample',
      preserveDates: true,
      steps: [
        {
          id: 'pap-1',
          stageLabel: '实验图表',
          titleCn: '核对主实验与消融表格指标并导出矢量图',
          titleEn: 'Verify main & ablation tables and export vector plots',
          nominal: 25,
          dueDate: d0,
          completed: false,
        },
        {
          id: 'pap-2',
          stageLabel: '实验图表',
          titleCn: '挑选 3 组典型失败案例制作定性对比图',
          titleEn: 'Select 3 failure cases for qualitative figure',
          nominal: 15,
          dueDate: d0,
          completed: false,
        },
        {
          id: 'pap-3',
          stageLabel: '初稿撰写',
          titleCn: '补齐 Error Analysis 与 Limitations 小节段落',
          titleEn: 'Draft Error Analysis and Limitations paragraphs',
          nominal: 25,
          dueDate: d1,
          completed: false,
        },
        {
          id: 'pap-4',
          stageLabel: '初稿撰写',
          titleCn: '收敛 Abstract 与 Conclusion 核心贡献表述',
          titleEn: 'Tighten Abstract and Conclusion contributions',
          nominal: 20,
          dueDate: d2,
          completed: false,
        },
        {
          id: 'pap-5',
          stageLabel: '通读润色',
          titleCn: '统一全文符号命名并检查 BibTeX 引用格式',
          titleEn: 'Unify notation and check BibTeX citations',
          nominal: 20,
          dueDate: d4,
          completed: false,
        },
      ],
    }),

    createTaskFromSteps({
      id: 'sample-slides',
      name: '实习双周组会汇报 Slides',
      type: 'speech',
      deadline: addDays(d0, 3),
      importance: 'medium',
      aiSource: 'sample',
      preserveDates: true,
      steps: [
        {
          id: 'sld-1',
          stageLabel: '框架梳理',
          titleCn: '汇总两周线上指标变化与待讨论阻塞点',
          titleEn: 'Collect biweekly metric deltas & blockers',
          nominal: 20,
          dueDate: d0,
          completed: false,
        },
        {
          id: 'sld-2',
          stageLabel: '页面制作',
          titleCn: '完成核心结果对比页与下周计划页排版',
          titleEn: 'Build key results comparison & next-steps slides',
          nominal: 20,
          dueDate: d1,
          completed: false,
        },
        {
          id: 'sld-3',
          stageLabel: '顺词彩排',
          titleCn: '按 8 分钟计时过一遍口播衔接词',
          titleEn: 'Run an 8-minute timed speaking rehearsal',
          nominal: 15,
          dueDate: d3,
          completed: false,
        },
      ],
    }),
  ]
}

export const SAMPLE_SYLLABUS_TEXT = `【计算机网络期末复习提纲（示例）】
1. 体系结构（10%）：OSI 与五层模型对比、时延与吞吐量计算；
2. 数据链路层（20%）：CSMA/CD、CRC 循环冗余校验、交换机自学习表；
3. 网络层（35%）：IPv4 子网划分与 CIDR 聚合、RIP/OSPF 路由协议、NAT；
4. 传输层（25%）：TCP 三次握手与四次挥手、滑动窗口、慢开始与拥塞避免；
5. 应用层（10%）：DNS 递归/迭代解析流程、HTTP/1.1 与 HTTPS。`
