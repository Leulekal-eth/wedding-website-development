'use client'

import { type PointerEvent as ReactPointerEvent } from 'react'
import { ScrollReveal } from './scroll-reveal'

const maxTiltDegrees = 9

export function CenterpieceCard({ caption }: { caption: string }) {
  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5
    event.currentTarget.style.setProperty('--tilt-y', `${(horizontal * maxTiltDegrees * 2).toFixed(2)}deg`)
    event.currentTarget.style.setProperty('--tilt-x', `${(-vertical * maxTiltDegrees).toFixed(2)}deg`)
  }

  function resetTilt(event: ReactPointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty('--tilt-x', '0deg')
    event.currentTarget.style.setProperty('--tilt-y', '0deg')
  }

  return (
    <ScrollReveal>
      <figure className="centerpiece-card" onPointerMove={handlePointerMove} onPointerLeave={resetTilt}>
        <img
          src="/images/invitation-centerpiece.jpeg"
          alt="Embroidered gold crowns beside a table lamp, a framed mirror, and soft curtains in warm light"
          loading="lazy"
          decoding="async"
        />
        <figcaption>{caption}</figcaption>
      </figure>
    </ScrollReveal>
  )
}
