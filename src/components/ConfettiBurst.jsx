import { motion } from 'framer-motion'

const COLORS = ['#2E6B52', '#5C947B', '#8AB8A2', '#BBD6C8', '#D7B776', '#7A99AC']

// 克制的莫兰迪绿彩纸撒花动效（纯 GPU transform + opacity，无外部依赖）
const PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.18
  const dist = 68 + (i % 5) * 26
  return {
    id: i,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 24,
    rot: (i % 2 === 0 ? 1 : -1) * (90 + i * 19),
    color: COLORS[i % COLORS.length],
    w: i % 3 === 0 ? 9 : 7,
    h: i % 2 === 0 ? 5 : 7,
  }
})

export function ConfettiBurst({ triggerKey }) {
  if (!triggerKey) return null
  return (
    <div
      key={triggerKey}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden"
    >
      {PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ x: 0, y: 8, scale: 0.4, rotate: 0, opacity: 1 }}
          animate={{
            x: p.x,
            y: p.y + 28,
            scale: [0.4, 1.05, 0.85],
            rotate: p.rot,
            opacity: [1, 0.95, 0],
          }}
          transition={{ duration: 0.78, ease: [0.18, 0.89, 0.32, 1] }}
          style={{
            width: p.w,
            height: p.h,
            backgroundColor: p.color,
          }}
          className="absolute rounded-[2px]"
        />
      ))}
    </div>
  )
}
