import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { springSoft } from '../lib/motion'

// 内容高度变化时（如 AI / 手动表单切换）平滑过渡，不生硬跳变
export function AutoHeight({ children }) {
  const inner = useRef(null)
  const [h, setH] = useState(null)

  useEffect(() => {
    const el = inner.current
    if (!el) return undefined
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    setH(el.offsetHeight)
    return () => ro.disconnect()
  }, [])

  return (
    <motion.div
      initial={false}
      animate={h == null ? undefined : { height: h }}
      transition={springSoft}
      className="-mx-1 overflow-hidden px-1"
    >
      <div ref={inner}>{children}</div>
    </motion.div>
  )
}
