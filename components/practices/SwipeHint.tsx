"use client"

import { useEffect, useState } from "react"

// "Swipe to compare plans" under the plan cards. Fades away for good once the person has swiped to the last card.
export default function SwipeHint({ target, className, doneClassName, children }: { target: string; className: string; doneClassName: string; children: React.ReactNode }) {
    const [done, setDone] = useState(false)

    useEffect(() => {
        const el = document.getElementById(target)
        if (!el || done) return
        const check = () => {
            if (el.scrollWidth > el.clientWidth && el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) setDone(true)
        }
        el.addEventListener("scroll", check, { passive: true })
        return () => el.removeEventListener("scroll", check)
    }, [target, done])

    return (
        <p className={`${className} ${done ? doneClassName : ""}`} aria-hidden>
            {children}
        </p>
    )
}
