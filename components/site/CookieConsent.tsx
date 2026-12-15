"use client"

import { useCallback, useEffect, useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { COOKIES } from "@/content/cookies"
import { type Consent, CONSENT_SAVED, OPEN_COOKIE_SETTINGS, readConsent, saveConsent } from "@/lib/consent"

// Cookie banner. The first view offers "Accept all" and "Manage preferences"; rejecting is
// done from the preferences view. Shown on a visitor's first visit (and again after 6 months, or when
// CONSENT_VERSION in lib/consent.ts changes). Nothing that tracks is loaded until they choose.
// The footer's "Cookie settings" link reopens it on the preferences view.
// Wording lives in content/cookies.ts; styles are under "Cookie banner" in app/globals.css.

type View = "banner" | "prefs"

// Switches in "Manage preferences" start ON for anyone who hasn't chosen yet. Nothing is
// loaded until they press a button; a returning visitor sees their saved choice instead.
const DEFAULT_PREFS: Consent = { analytics: true, ads: true }

function Switch({ id, checked, onChange, labelledBy, describedBy }: { id: string; checked: boolean; onChange: (v: boolean) => void; labelledBy: string; describedBy: string }) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            className="ck-switch"
            data-on={checked ? "" : undefined}
            onClick={() => onChange(!checked)}
        >
            <span className="ck-knob" />
        </button>
    )
}

export default function CookieConsent() {
    const [open, setOpen] = useState(false)
    const [view, setView] = useState<View>("banner")
    const [prefs, setPrefs] = useState<Consent>(DEFAULT_PREFS)
    const reduce = useReducedMotion()
    const uid = useId()

    useEffect(() => {
        // First visit: show the banner shortly after the page settles
        let t: ReturnType<typeof setTimeout> | undefined
        if (!readConsent()) t = setTimeout(() => setOpen(true), 700)

        const reopen = () => {
            clearTimeout(t)
            setPrefs(readConsent() || DEFAULT_PREFS)
            setView("prefs")
            setOpen(true)
        }
        // Consent given another way (submitting a form): close the banner, or don't open it
        const saved = () => {
            clearTimeout(t)
            setOpen(false)
        }
        window.addEventListener(OPEN_COOKIE_SETTINGS, reopen)
        window.addEventListener(CONSENT_SAVED, saved)
        return () => {
            clearTimeout(t)
            window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen)
            window.removeEventListener(CONSENT_SAVED, saved)
        }
    }, [])

    const choose = useCallback((c: Consent) => {
        setOpen(false)
        saveConsent(c)
    }, [])

    const titleId = `${uid}-title`
    const ease = [0.22, 1, 0.36, 1] as const

    return (
        <AnimatePresence>
            {open && (
                <motion.section
                    key="cookie-banner"
                    role="dialog"
                    aria-modal="false"
                    aria-labelledby={titleId}
                    className="ck-card"
                    data-lenis-prevent=""
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0.2 : 0.55, ease } }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, transition: { duration: 0.3, ease } }}
                    layout={!reduce}
                    transition={{ layout: { duration: 0.4, ease } }}
                >
                    <AnimatePresence mode="wait" initial={false}>
                        {view === "banner" ? (
                            <motion.div key="banner" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.25, delay: 0.1 } }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                                <p className="ck-eyebrow">{COOKIES.eyebrow}</p>
                                <h2 id={titleId} className="ck-title">
                                    {COOKIES.title}
                                </h2>
                                <p className="ck-text">
                                    {COOKIES.text}{" "}
                                    <Link href="/privacy-policy#cookies" className="ck-link">
                                        {COOKIES.policyLink}
                                    </Link>
                                </p>
                                <div className="ck-actions">
                                    <button type="button" className="ck-btn ck-btn-primary" onClick={() => choose({ analytics: true, ads: true })}>
                                        {COOKIES.acceptAll}
                                    </button>
                                    <button type="button" className="ck-btn ck-btn-secondary" onClick={() => setView("prefs")}>
                                        {COOKIES.manage}
                                    </button>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div key="prefs" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.25, delay: 0.1 } }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                                <p className="ck-eyebrow">{COOKIES.eyebrow}</p>
                                <h2 id={titleId} className="ck-title">
                                    {COOKIES.prefsTitle}
                                </h2>
                                <p className="ck-text">{COOKIES.prefsText}</p>

                                <ul className="ck-list">
                                    {COOKIES.categories.map((cat) => {
                                        const nameId = `${uid}-${cat.id}-name`
                                        const descId = `${uid}-${cat.id}-desc`
                                        return (
                                            <li key={cat.id} className="ck-row">
                                                <div className="ck-row-head">
                                                    <span id={nameId} className="ck-row-name">
                                                        {cat.name}
                                                    </span>
                                                    {cat.id === "essential" ? (
                                                        <span className="ck-always">{COOKIES.alwaysOn}</span>
                                                    ) : (
                                                        <Switch
                                                            id={`${uid}-${cat.id}`}
                                                            checked={prefs[cat.id]}
                                                            onChange={(v) => setPrefs((p) => ({ ...p, [cat.id]: v }))}
                                                            labelledBy={nameId}
                                                            describedBy={descId}
                                                        />
                                                    )}
                                                </div>
                                                <p id={descId} className="ck-row-text">
                                                    {cat.text}
                                                </p>
                                            </li>
                                        )
                                    })}
                                </ul>

                                <div className="ck-actions">
                                    <button type="button" className="ck-btn ck-btn-primary" onClick={() => choose(prefs)}>
                                        {COOKIES.save}
                                    </button>
                                    <button type="button" className="ck-btn ck-btn-secondary" onClick={() => choose({ analytics: true, ads: true })}>
                                        {COOKIES.acceptAll}
                                    </button>
                                </div>
                                <button type="button" className="ck-manage" onClick={() => choose({ analytics: false, ads: false })}>
                                    {COOKIES.rejectAll}
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.section>
            )}
        </AnimatePresence>
    )
}
