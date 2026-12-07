"use client"

import { useEffect } from "react"
import { getLenis } from "@/lib/lenis"

// The ⓘ next to the plan dropdown on the apply form opens the homepage at /#plan-<slug>
// (or /#plans for the whole table). This scrolls to that plan in the pricing table and gives it
// a short gold highlight. Phones: the swipeable cards are slid across to that plan's card.
// The table and cards carry data-plan-col / data-plan-card (see MainContent.tsx).
export default function PlanFocus({ focusClass }: { focusClass: string }) {
    useEffect(() => {
        let clear: number | undefined

        const go = () => {
            const m = window.location.hash.match(/^#plan(?:-([a-z0-9-]+)|s)$/)
            if (!m) return
            const slug = m[1]
            const shown = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0

            const table = document.querySelector<HTMLElement>("[data-plans] table")
            const col = slug ? document.querySelector<HTMLElement>(`[data-plan-col="${slug}"]`) : null
            const card = slug ? document.querySelector<HTMLElement>(`[data-plan-card="${slug}"]`) : null
            const track = document.querySelector<HTMLElement>("#plans-track")

            let target: HTMLElement | null = null
            let lit: HTMLElement[] = []
            if (shown(table)) {
                target = table
                if (col) {
                    // the plan's column: its heading plus its cell in every row below
                    const i = Array.from(col.parentElement!.querySelectorAll("th")).indexOf(col as HTMLTableCellElement)
                    lit = [col, ...Array.from(table!.querySelectorAll<HTMLElement>(`tbody tr > td:nth-of-type(${i + 1})`))]
                }
            } else if (shown(track)) {
                target = track
                if (card) {
                    track!.scrollLeft = card.offsetLeft - (parseFloat(getComputedStyle(track!).paddingLeft) || 0)
                    lit = [card]
                }
            }
            if (!target) return

            // Below the pinned header (its height is the page's scroll-padding-top)
            const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
            const y = target.getBoundingClientRect().top + window.scrollY - pad - 16
            const lenis = getLenis()
            if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
            else window.scrollTo(0, y)

            lit.forEach((el) => el.classList.add(focusClass))
            window.clearTimeout(clear)
            clear = window.setTimeout(() => lit.forEach((el) => el.classList.remove(focusClass)), 2600)
        }

        // Wait for images above the table to settle so the scroll lands in the right place
        const start = () => window.setTimeout(go, 150)
        if (document.readyState === "complete") start()
        else window.addEventListener("load", start, { once: true })
        window.addEventListener("hashchange", go)
        return () => {
            window.removeEventListener("load", start)
            window.removeEventListener("hashchange", go)
            window.clearTimeout(clear)
        }
    }, [focusClass])

    return null
}
