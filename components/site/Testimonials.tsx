"use client"

import { useEffect, useRef, useState } from "react"
import { TESTIMONIALS, type Testimonial } from "@/content/testimonials"
import s from "./Testimonials.module.css"

type Props = {
    title?: string
    /** Optional line under the title */
    intro?: string
    items?: Testimonial[]
    /** Section id (for links / aria). Change it if you use the component twice on a page. */
    id?: string
    /** Card shape of the videos, e.g. "9 / 16" for vertical, "4 / 5", "16 / 9" */
    aspect?: string
    /** Show the name over the card. Off by default because the covers already carry the name. */
    showNames?: boolean
    /** Extra class for the <section>, e.g. to change its background on another page */
    className?: string
}

/**
 * Self-contained "testimonials" section. Drop it anywhere:
 *   <Testimonials />
 *   <Testimonials title="Hear from members" items={TESTIMONIALS.slice(0, 2)} />
 * Only one video plays at a time; a video pauses when scrolled out of view.
 */
export default function Testimonials({ title = "In their words", intro, items = TESTIMONIALS, id = "testimonials", aspect = "9 / 16", showNames = false, className = "" }: Props) {
    const [playing, setPlaying] = useState<number | null>(null)
    const videos = useRef<(HTMLVideoElement | null)[]>([])
    const rowRef = useRef<HTMLDivElement>(null)
    const [page, setPage] = useState(0)
    const sectionRef = useRef<HTMLElement>(null)
    const [shown, setShown] = useState(false)

    // Fade the cards in once the section scrolls into view.
    // (Handled here, not with the site-wide data-reveal, because React re-renders these cards
    //  on play/pause and would wipe the class that data-reveal adds — the card vanished.)
    useEffect(() => {
        const el = sectionRef.current
        if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(true)
        const io = new IntersectionObserver(([e]) => e.isIntersecting && (setShown(true), io.disconnect()), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 })
        io.observe(el)
        return () => io.disconnect()
    }, [])

    // Pause everything else when one starts
    const play = (i: number) => {
        videos.current.forEach((v, j) => j !== i && v && !v.paused && v.pause())
        const v = videos.current[i]
        if (!v) return
        if (v.paused) v.play().catch(() => {})
        else v.pause()
    }

    // Pause a video once it leaves the screen
    useEffect(() => {
        if (!("IntersectionObserver" in window)) return
        const io = new IntersectionObserver((entries) => entries.forEach((e) => !e.isIntersecting && (e.target as HTMLVideoElement).pause()), { threshold: 0.25 })
        videos.current.forEach((v) => v && io.observe(v))
        return () => io.disconnect()
    }, [items.length])

    // Mobile dots follow the swipe position
    const onScroll = () => {
        const el = rowRef.current
        if (!el || !el.firstElementChild) return
        const step = (el.firstElementChild as HTMLElement).offsetWidth + 14
        setPage(Math.min(items.length - 1, Math.round(el.scrollLeft / step)))
    }
    const goTo = (i: number) => {
        const el = rowRef.current
        const card = el?.children[i] as HTMLElement | undefined
        if (el && card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: "smooth" })
    }

    if (!items.length) return null

    return (
        <section ref={sectionRef} id={id} className={`${s.section} ${className}`} aria-labelledby={`${id}-title`}>
            <div className={s.head}>
                <h2 id={`${id}-title`} className="section-title center">{title}</h2>
                {intro && <p className={s.intro}>{intro}</p>}
            </div>

            <div ref={rowRef} className={s.row} onScroll={onScroll} style={{ "--count": items.length, "--aspect": aspect } as React.CSSProperties}>
                {items.map((t, i) => {
                    const on = playing === i
                    return (
                        <figure key={t.video} className={`${s.card} ${shown ? s.in : ""} ${on ? s.isPlaying : ""}`} style={{ "--delay": `${i * 90}ms` } as React.CSSProperties}>
                            <video
                                ref={(el) => {
                                    videos.current[i] = el
                                }}
                                className={s.video}
                                src={t.video}
                                poster={t.cover}
                                playsInline
                                preload="none"
                                controls={on}
                                controlsList="nodownload noplaybackrate"
                                disablePictureInPicture
                                onPlay={() => setPlaying(i)}
                                onPause={() => setPlaying((p) => (p === i ? null : p))}
                                onEnded={(e) => {
                                    e.currentTarget.currentTime = 0
                                    e.currentTarget.load() // show the cover again
                                }}
                                aria-label={`Video testimonial from ${t.name}`}
                            />

                            {!on && (
                                <button type="button" className={`${s.overlay} ${showNames ? s.withNames : ""}`} onClick={() => play(i)} aria-label={`Play ${t.name}'s testimonial`}>
                                    <span className={s.play} aria-hidden>
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
                                    </span>
                                    {showNames && (
                                        <figcaption className={s.caption}>
                                            <span className={s.rule} aria-hidden />
                                            <span className={s.name}>{t.name}</span>
                                            {t.role && <span className={s.role}>{t.role}</span>}
                                        </figcaption>
                                    )}
                                </button>
                            )}
                        </figure>
                    )
                })}
            </div>

            {items.length > 1 && (
                <div className={s.dots}>
                    {items.map((t, i) => (
                        <button key={t.video} type="button" onClick={() => goTo(i)} aria-label={`Show ${t.name}`} aria-current={i === page} className={`${s.dot} ${i === page ? s.dotOn : ""}`} />
                    ))}
                </div>
            )}
        </section>
    )
}
