'use client'

import { useEffect, useRef, type ReactNode } from 'react'

// Progress runs from 0 while the element's bottom edge is at 60% of the viewport
// to 1 once it has moved up past the top portion, so the change happens as it leaves.
const progressStartRatio = 0.6
const progressRangeRatio = 0.5

export function ScrollGraphic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0

    function updateProgress() {
      frame = 0
      const viewportHeight = window.innerHeight
      const { bottom } = node!.getBoundingClientRect()
      const raw = (viewportHeight * progressStartRatio - bottom) / (viewportHeight * progressRangeRatio)
      const progress = Math.min(1, Math.max(0, raw))
      node!.style.setProperty('--graphic-progress', progress.toFixed(3))
    }

    function requestUpdate() {
      if (!frame) frame = requestAnimationFrame(updateProgress)
    }

    updateProgress()
    window.addEventListener('scroll', requestUpdate, { passive: true })
    window.addEventListener('resize', requestUpdate)
    return () => {
      window.removeEventListener('scroll', requestUpdate)
      window.removeEventListener('resize', requestUpdate)
      cancelAnimationFrame(frame)
    }
  }, [])

  return <div ref={ref}>{children}</div>
}
