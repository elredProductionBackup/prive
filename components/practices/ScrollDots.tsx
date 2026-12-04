"use client"

import { useEffect, useState } from "react"
import s from "./ScrollDots.module.css"

// Dots under a horizontal scroll-snap track (found by id). Shows which slide is in view; tap a dot to go there.
export default function ScrollDots({ target, count, className = "", label = "slide" }: { target: string; count: number; className?: string; label?: string }) {
    const [active, setActive] = useState(0)

    useEffect(() => {
        const el = document.getElementById(target)
        if (!el) return
        let raf = 0
        const update = () => {
            cancelAnimationFrame(raf)
            raf = requestAnimationFrame(() => {
                const step = stepOf(el)
                if (!step) return
                setActive(Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / step))))
            })
        }
        update()
        el.addEventListener("scroll", update, { passive: true })
        window.addEventListener("resize", update)
        return () => {
            cancelAnimationFrame(raf)
            el.removeEventListener("scroll", update)
            window.removeEventListener("resize", update)
        }
    }, [target, count])

    const go = (i: number) => {
        const el = document.getElementById(target)
        if (!el) return
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        el.scrollTo({ left: i * stepOf(el), behavior: reduce ? "auto" : "smooth" })
    }

    if (count < 2) return null
    return (
        <div className={`${s.dots} ${className}`}>
            {Array.from({ length: count }, (_, i) => (
                <button
                    key={i}
                    type="button"
                    className={`${s.dot} ${i === active ? s.active : ""}`}
                    aria-label={`Go to ${label} ${i + 1} of ${count}`}
                    aria-current={i === active ? "true" : undefined}
                    onClick={() => go(i)}
                />
            ))}
        </div>
    )
}

// Distance from one slide to the next (slide width + gap)
function stepOf(el: HTMLElement) {
    const [a, b] = Array.from(el.children) as HTMLElement[]
    if (a && b) return b.offsetLeft - a.offsetLeft
    return el.clientWidth
}
