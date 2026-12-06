'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { preload } from 'react-dom'
import { Cinzel, Cormorant_Garamond, Noto_Serif_Ethiopic } from 'next/font/google'
import styles from './royal-intro.module.css'

const caps = Cinzel({ subsets: ['latin'], weight: ['400', '500'], display: 'swap' })
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500'], display: 'swap' })
const ethiopic = Noto_Serif_Ethiopic({ subsets: ['ethiopic'], weight: ['400', '500'], display: 'swap' })

const coupleImageSrc = '/images/royal-couple.jpg'
const introSeenKey = 'royal-intro-seen'
const closeDelayMs = 1700
const cornerPath = 'M4 4H70M4 4V70M14 14H50M14 14V50M14 50C14 30 30 14 50 14M26 26c12 0 20 8 20 19 0 9-11 11-15 4-3-5 2-11 7-8'
const corners = ['tl', 'tr', 'bl', 'br'] as const
const psalmText = 'እግዚአብሔርን ከእኔ ጋር ታላቅ አድርጉት፥ በአንድነትም ስሙን ከፍ ከፍ እናድርግ።'
const psalmCitation = 'መዝሙረ ዳዊት 34:3'

export function hasSeenRoyalIntro() {
  try {
    return window.sessionStorage.getItem(introSeenKey) === 'true'
  } catch {
    return false
  }
}

export function markRoyalIntroSeen() {
  try {
    window.sessionStorage.setItem(introSeenKey, 'true')
  } catch {
    // Storage can be unavailable in private browsing; the intro then simply replays next time.
  }
}

function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(' ')
}

type RoyalIntroProps = {
  onComplete: () => void
}

type IntroPhase = 'invitation' | 'psalm'

export function RoyalIntro({ onComplete }: RoyalIntroProps) {
  const [phase, setPhase] = useState<IntroPhase>('invitation')
  const [closing, setClosing] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const closeTimerRef = useRef<number | undefined>(undefined)

  preload(coupleImageSrc, { as: 'image' })

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => () => window.clearTimeout(closeTimerRef.current), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (closing || !canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const context = canvas.getContext('2d')
    if (!context) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const particleCount = window.matchMedia('(max-width: 600px)').matches ? 26 : 48
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: (0.6 + Math.random() * 1.8) * dpr,
      speed: 0.00012 + Math.random() * 0.0003,
      phase: Math.random() * Math.PI * 2,
    }))

    let width = 0
    let height = 0
    const resize = () => {
      width = canvas.width = window.innerWidth * dpr
      height = canvas.height = window.innerHeight * dpr
    }
    resize()
    window.addEventListener('resize', resize)

    const startedAt = performance.now()
    let frame = 0
    const draw = (now: number) => {
      const fadeIn = Math.min((now - startedAt) / 1500, 1)
      context.clearRect(0, 0, width, height)
      for (const particle of particles) {
        particle.y -= particle.speed
        if (particle.y < -0.02) particle.y = 1.02
        const twinkle = 0.5 + 0.5 * Math.sin(now / 600 + particle.phase)
        context.beginPath()
        context.fillStyle = `rgba(224,184,90,${fadeIn * (0.25 + 0.5 * twinkle)})`
        context.shadowColor = '#E8C766'
        context.shadowBlur = 8 * dpr
        context.arc(
          particle.x * width + Math.sin(now / 2000 + particle.phase) * 12,
          particle.y * height,
          particle.r,
          0,
          Math.PI * 2,
        )
        context.fill()
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [closing])

  function openPsalm() {
    setPhase('psalm')
  }

  function close() {
    if (closeTimerRef.current !== undefined) return
    setClosing(true)
    closeTimerRef.current = window.setTimeout(onComplete, closeDelayMs)
  }

  return (
    <section
      className={cx(styles.intro, closing && styles.open)}
      style={{
        '--royal-caps': caps.style.fontFamily,
        '--royal-serif': serif.style.fontFamily,
        '--royal-ethiopic': ethiopic.style.fontFamily,
      } as CSSProperties}
      aria-label="Wedding invitation introduction"
    >
      <div className={cx(styles.door, styles.l)} aria-hidden="true" />
      <div className={cx(styles.door, styles.r)} aria-hidden="true" />

      <div className={styles.stage}>
        <div className={styles.bg} aria-hidden="true" />
        <div className={cx(styles.tilet, styles.t)} aria-hidden="true" />
        <div className={cx(styles.tilet, styles.b)} aria-hidden="true" />
        <canvas ref={canvasRef} className={styles.fx} aria-hidden="true" />
        <div className={styles.sweep} aria-hidden="true" />

        <svg className={styles.frame} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
          <rect className={styles.f1} x="0" y="0" width="1" height="1" pathLength={1} vectorEffect="non-scaling-stroke" />
          <rect className={styles.f2} x=".012" y=".008" width=".976" height=".984" pathLength={1} vectorEffect="non-scaling-stroke" />
        </svg>

        {corners.map((position) => (
          <svg key={position} className={cx(styles.corner, styles[position])} viewBox="0 0 120 120" aria-hidden="true">
            <path pathLength={1} d={cornerPath} />
          </svg>
        ))}

        <svg className={styles.cross} viewBox="0 0 48 48" aria-hidden="true">
          <path d="M20 6h8v14h14v8H28v14h-8V28H6v-8h14z" />
          <path d="M24 17l7 7-7 7-7-7z" />
          <circle cx="24" cy="3" r="2.6" />
          <circle cx="24" cy="45" r="2.6" />
          <circle cx="3" cy="24" r="2.6" />
          <circle cx="45" cy="24" r="2.6" />
        </svg>

        {phase === 'invitation' ? (
          <>
            <div className={styles.couple} role="img" aria-label="Illustrated bride and groom in royal purple and gold crowns">
              <i />
              <b />
            </div>

            <div className={cx(styles.panel, styles.introPanel)}>
              <p className={styles.kick}>A ROYAL CELEBRATION OF LOVE</p>
              <h1 className={styles.names}>
                Dn. Eng. Atnatewos
                <em>&amp;</em>
                Dr. Rekik
              </h1>
              <button className={styles.btn} type="button" onClick={openPsalm}>OPEN INVITATION</button>
            </div>
          </>
        ) : (
          <div className={styles.panel}>
            <p className={styles.psalmText} lang="am">{psalmText}</p>
            <p className={styles.psalmCitation} lang="am">{psalmCitation}</p>
            <button className={cx(styles.btn, styles.psalmBtn)} type="button" onClick={close} autoFocus>
              OPEN INVITATION
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
