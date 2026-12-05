import { FileText, GraduationCap, Presentation, PenLine } from 'lucide-react'

export const TYPE_ICONS = {
  paper: FileText,
  exam: GraduationCap,
  speech: Presentation,
  custom: PenLine,
}

export const PRIORITY_STYLE = {
  P1: 'bg-danger-soft text-danger border-danger/15',
  P2: 'bg-warn-soft text-warn border-warn/15',
  P3: 'bg-mb-soft text-mb-deep border-mb/15',
  P4: 'bg-line/70 text-ink-soft border-line',
  done: 'bg-brand-soft text-brand-deep border-brand/15',
}

export const PHASE_COLORS = ['#3d7a6c', '#6277a8', '#c79559', '#b36f7e', '#7d9a6e', '#8a78b0', '#5f9aa8', '#a8805f']
