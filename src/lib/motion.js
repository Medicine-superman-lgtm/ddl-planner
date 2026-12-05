// 统一的苹果式物理弹簧：短促、克制（约 200–350ms 体感）
export const spring = { type: 'spring', stiffness: 460, damping: 36, mass: 0.8 }
export const springSoft = { type: 'spring', stiffness: 320, damping: 32, mass: 0.9 }
export const ease = { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
