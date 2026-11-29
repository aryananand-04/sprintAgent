// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import { useCategoryTour } from '../../hooks/useCategoryTour'
import { useSprintStore, type View } from '../../store/useSprintStore'

const TIP_W = Math.min(300, window.innerWidth - 24)
const TIP_H = 230
const SIDEBAR_W = 226   // sidebar width — keep tooltips inside content area
const GAP = 14

interface Coords { top: number; left: number }

function calcPosition(rect: DOMRect, side: 'top' | 'bottom' | 'left' | 'right'): Coords {
  const vw = window.innerWidth
  const vh = window.innerHeight
  let top: number, left: number

  switch (side) {
    case 'right':
      top  = rect.top + rect.height / 2 - TIP_H / 2
      left = rect.right + GAP
      break
    case 'left':
      top  = rect.top + rect.height / 2 - TIP_H / 2
      left = rect.left - TIP_W - GAP
      break
    case 'top':
      top  = rect.top - TIP_H - GAP
      left = rect.left + rect.width / 2 - TIP_W / 2
      break
    case 'bottom':
    default:
      top  = rect.bottom + GAP
      left = rect.left + rect.width / 2 - TIP_W / 2
      break
  }

  // Keep inside viewport — never overlap sidebar
  left = Math.max(left, SIDEBAR_W + 8)
  left = Math.min(left, vw - TIP_W - 12)
  top  = Math.max(top, 12)
  top  = Math.min(top, vh - TIP_H - 12)
  return { top, left }
}

function getSelector(step: ReturnType<typeof useCategoryTour.getState>['steps'][0]) {
  if (step.featureId) return `[data-feature-id="${step.featureId}"]`
  if (step.tourStep)  return `[data-tour-step="${step.tourStep}"]`
  return null
}

export function CategoryTour() {
  const { active, categoryLabel, categoryColor, steps, index, next, prev, end } = useCategoryTour()
  const setView = useSprintStore(s => s.setView)
  const nav = (v: string) => setView(v as View)

  const step = steps[index]
  const stepKey = `${index}:${step?.featureId}:${step?.tourStep}`
  // Result is tagged with the step it belongs to, so stale positions are ignored without resetting state.
  const [found, setFound] = useState<{ key: string; coords: Coords | null; float: boolean } | null>(null)
  const coords = active && found?.key === stepKey ? found.coords : null
  const floatMode = active && found?.key === stepKey ? found.float : false

  useEffect(() => {
    if (!active || !step) return

    let cancelled = false
    let attempts = 0

    const tryFind = () => {
      if (cancelled) return
      attempts++
      const selector = getSelector(step)
      if (selector) {
        const el = document.querySelector(selector)
        if (el) {
          const rect = el.getBoundingClientRect()
          if (rect.width > 0 || rect.height > 0) {
            setFound({ key: stepKey, coords: calcPosition(rect, step.side ?? 'bottom'), float: false })
            return
          }
        }
      }
      // Fall back quickly — 8 retries × 120ms = ~1s max wait
      if (attempts < 8) {
        setTimeout(tryFind, 120)
      } else {
        setFound({ key: stepKey, coords: null, float: true })
      }
    }

    // 150ms if staying on same view, 350ms if navigating
    const prevStep = steps[index - 1]
    const needsNav = step.view && step.view !== prevStep?.view
    const t = setTimeout(tryFind, needsNav ? 350 : 150)
    return () => { cancelled = true; clearTimeout(t) }
  }, [active, index, step, steps, stepKey])

  if (!active || steps.length === 0 || !step) return null

  const isFirst = index === 0
  const isLast  = index === steps.length - 1

  const style: React.CSSProperties = floatMode
    ? { position: 'fixed', bottom: 96, left: '50%', transform: 'translateX(-50%)' }
    : coords
    ? { position: 'fixed', top: coords.top, left: coords.left }
    : { display: 'none' }

  return createPortal(
    <AnimatePresence>
      {(floatMode || coords) && (
        <motion.div
          key={`${index}-${floatMode}`}
          initial={{ opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 340, damping: 28 }}
          style={{ ...style, zIndex: 99998, width: TIP_W, boxShadow: `var(--shadow-lift), 0 0 0 1.5px ${categoryColor}, 0 0 0 6px color-mix(in srgb, ${categoryColor} 12%, transparent)` }}
          className="overflow-hidden rounded-2xl bg-paper"
        >
          <div className="flex items-center justify-between px-4 pt-3.5">
            <div className="flex items-center gap-2">
              <span className="rounded-full px-2 py-0.5 text-[11.5px] font-semibold"
                style={{ color: categoryColor, background: `color-mix(in srgb, ${categoryColor} 12%, var(--paper))` }}>
                {categoryLabel}
              </span>
              <span className="text-[12px] tabular-nums text-mute">{index + 1} / {steps.length}</span>
            </div>
            <button onClick={end} aria-label="End tour" className="flex rounded-md p-1 text-mute transition-colors hover:bg-paper-2 hover:text-ink">
              <X size={14} strokeWidth={1.75} />
            </button>
          </div>

          <div className="px-4 pb-4 pt-2.5">
            <div className="mb-1 text-[14px] font-semibold tracking-tight text-ink">{step.title}</div>
            <p className="mb-2 text-[12.5px] leading-relaxed text-ink-2">{step.desc}</p>
            <div className="mb-3 flex items-center gap-1.5">
              <MapPin size={12} className="shrink-0" style={{ color: categoryColor }} strokeWidth={2} />
              <span className="text-[12px] font-medium text-ink-2">Lives in: {step.liveIn}</span>
            </div>

            <div className="mb-3 flex gap-1">
              {steps.map((_, i) => (
                <div key={i} className="h-1 flex-1 rounded-full transition-colors" style={{ background: i === index ? categoryColor : 'var(--paper-3)' }} />
              ))}
            </div>

            <div className="flex gap-2">
              {!isFirst && (
                <button onClick={() => prev(nav)} className="btn btn-secondary !h-8 flex-1 !text-[12.5px]">
                  <ArrowLeft size={13} strokeWidth={2} /> Back
                </button>
              )}
              <button onClick={() => isLast ? end() : next(nav)} className="btn btn-primary !h-8 flex-[2] !text-[12.5px]">
                {isLast ? 'Done' : 'Next'}
                {!isLast && <ArrowRight size={13} strokeWidth={2} />}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
