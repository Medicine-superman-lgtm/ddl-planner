import { motion } from 'framer-motion'
import { PHASE_COLORS } from '../lib/meta'
import { spring } from '../lib/motion'

// 多色分段进度条：各段宽度按权重伸缩（layout 动画走 transform，丝滑不抖）
export function PhaseBar({ phases, total = 100 }) {
  const rest = Math.max(0, 100 - total)
  return (
    <div className="flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full bg-line/60">
      {phases.map((p, i) => (
        <motion.div
          key={p.id}
          layout
          transition={spring}
          style={{
            flexGrow: Math.max(0, p.weight),
            flexBasis: 0,
            backgroundColor: PHASE_COLORS[i % PHASE_COLORS.length],
          }}
          className="h-full min-w-0"
        />
      ))}
      {rest > 0 && (
        <motion.div
          layout
          transition={spring}
          style={{ flexGrow: rest, flexBasis: 0 }}
          className="h-full min-w-0"
        />
      )}
    </div>
  )
}
