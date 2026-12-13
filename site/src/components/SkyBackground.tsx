import { useEffect, useRef } from 'react'
import { clouds } from '../data/clouds'

/**
 * Heller Himmel mit weiße Wolken (SVG: drei Kreise + abgerundetes Rechteck).
 * Scroll-Effekt aus der Referenz: je weiter eine Wolke ins Bild scrollt, desto
 * mehr zieht sie zur Mitte (links startende nach rechts, rechte nach links),
 * maximal 24 % der Seitenbreite. Bei prefers-reduced-motion bleibt die Bewegung aus.
 */
const CLOUD_PATH =
  '<circle cx="55" cy="55" r="30"/><circle cx="100" cy="40" r="38"/><circle cx="146" cy="56" r="27"/><rect x="25" y="55" width="150" height="34" rx="17"/>'

export default function SkyBackground() {
  const rootRef = useRef<HTMLDivElement>(null)
  const cloudRefs = useRef<(SVGSVGElement | null)[]>([])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const els = cloudRefs.current.filter((e): e is SVGSVGElement => e != null)

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduce.matches) return // Bewegung abgeschaltet

    const rootEl: HTMLDivElement = root
    let raf = 0
    function update() {
      raf = 0
      const rect = rootEl.getBoundingClientRect()
      const vh = window.innerHeight
      els.forEach((el, i) => {
        const c = clouds[i]
        const y = rect.top + (c.top / 100) * rect.height
        // Anteil, wie weit die Wolke im Bild ist (0..1)
        const p = Math.max(0, Math.min(1, (vh - y) / vh))
        const dir = c.left + c.width / 2 < 50 ? 1 : -1
        el.style.transform = `translateX(${Math.round(dir * p * 0.24 * rect.width)}px)`
      })
    }
    function queue() {
      if (!raf) raf = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    update()
    return () => {
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="sky-clouds" ref={rootRef} aria-hidden="true">
      {clouds.map((c, i) => (
        <svg
          key={i}
          className="v-cloud"
          ref={(el) => {
            cloudRefs.current[i] = el
          }}
          viewBox="0 0 200 90"
          fill="#FFFFFF"
          style={{
            top: `${c.top}%`,
            left: `${c.left}%`,
            width: `${c.width}%`,
            opacity: c.opacity,
          }}
          dangerouslySetInnerHTML={{ __html: CLOUD_PATH }}
        />
      ))}
      <div className="sky-bottom-fade" />
    </div>
  )
}
