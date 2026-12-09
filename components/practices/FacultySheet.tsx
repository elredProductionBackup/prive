"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "framer-motion"
import { useScrollLock } from "@/lib/site"
import s from "./MainContent.module.css"

// Phones: "See all 16 faculty" button under the drifting rows. Opens a full-screen sheet with every speaker card.
// The sheet is portalled to <body>: the practices box is a CSS container, which would trap a fixed overlay inside it.
export default function FacultySheet({ label, title, avatars, footer, children }: { label: string; title: string; avatars: string[]; footer?: string; children: React.ReactNode }) {
    const [open, setOpen] = useState(false)
    const [mounted, setMounted] = useState(false)
    const openRef = useRef<HTMLButtonElement>(null)
    const closeRef = useRef<HTMLButtonElement>(null)

    useScrollLock(open)
    useEffect(() => setMounted(true), [])

    useEffect(() => {
        if (!open) return
        closeRef.current?.focus({ preventScroll: true })
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [open])

    const close = () => {
        setOpen(false)
        openRef.current?.focus({ preventScroll: true })
    }

    return (
        <>
            <button ref={openRef} type="button" className={s.seeAll} onClick={() => setOpen(true)} aria-haspopup="dialog">
                <span className={s.seeAllFaces} aria-hidden>
                    {avatars.map((src) => (
                        <img key={src} src={src} alt="" loading="lazy" decoding="async" />
                    ))}
                </span>
                {label}
            </button>

            {mounted &&
                createPortal(
                    <AnimatePresence>
                        {open && (
                            <motion.div
                                key="faculty"
                                className="pop-overlay"
                                onClick={close}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.22 }}
                            >
                                <motion.div
                                    role="dialog"
                                    aria-modal="true"
                                    aria-label={title}
                                    className="pop-panel"
                                    onClick={(e) => e.stopPropagation()}
                                    initial={{ opacity: 0, y: 40 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 30 }}
                                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                                >
                                    <button ref={closeRef} type="button" className="pop-close" aria-label="Close" onClick={close}>
                                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                                            <path d="M2.5 2.5l9 9M11.5 2.5l-9 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                                        </svg>
                                    </button>
                                    <div className={`pop-scroll ${s.sheetScroll}`} data-lenis-prevent="">
                                        <h2 className={s.sheetTitle}>{title}</h2>
                                        <div className={s.sheetGrid}>{children}</div>
                                        {footer && <p className={s.sheetMore}>{footer}</p>}
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>,
                    document.body,
                )}
        </>
    )
}
