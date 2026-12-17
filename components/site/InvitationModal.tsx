"use client"

import * as React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { C, CloseIcon, F, Overlay, panelMotion, resetButton, roundBtn, useViewportWidth } from "@/components/events/ui"
import { INVITATION_EVENT, type InvitationRequest, useScrollLock } from "@/lib/site"
import { captureAttribution, readAttribution } from "@/lib/attribution"
import { checkLink, LINK_EXAMPLE } from "@/lib/link"
import { TURNOVER } from "@/content/turnover"
import { EVENT_PRICE, priceFor } from "@/content/event-price"
import { grantConsentOnSubmit } from "@/lib/consent"
import FormConsent, { CONSENT_NEEDS_TICK } from "@/components/site/FormConsent"
import { FORM_CONSENT } from "@/content/cookies"

// "Request an invitation" form. Opened by every Register / I am Interested button
// (requestInvitation() in components/events/ui). Submissions go to /api/invitation.
// On success it pushes `invitation_request_submitted` to the GTM dataLayer, which is
// how Tag Manager / Meta count each request.

type Fields = { firstName: string; lastName: string; email: string; phone: string; city: string; company: string; designation: string; turnover: string; notes: string; website: string }
type Errors = Partial<Record<keyof Fields | "consent", string>>
const EMPTY: Fields = { firstName: "", lastName: "", email: "", phone: "", city: "", company: "", designation: "", turnover: "", notes: "", website: "" }

function validate(f: Fields, askCity: boolean, agreed: boolean): Errors {
    const e: Errors = {}
    if (!f.firstName.trim()) e.firstName = "Please enter your first name."
    if (!f.lastName.trim()) e.lastName = "Please enter your last name."
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Please enter a valid email address."
    const digits = f.phone.replace(/\D/g, "")
    if (!/^[+\d()\-.\s]+$/.test(f.phone.trim()) || digits.length < 8 || digits.length > 15) e.phone = "Please enter a valid phone number, with country code if outside India."
    if (askCity && !f.city) e.city = "Please choose the city you’d like to attend."
    // Must be a real website or LinkedIn link; https:// and www. are optional (see lib/link.ts)
    const link = checkLink(f.company)
    if (!link.ok) e.company = link.error
    if (f.designation.trim().length < 2) e.designation = "Please enter your designation."
    if (!TURNOVER.options.includes(f.turnover)) e.turnover = TURNOVER.error
    if (!f.notes.trim()) e.notes = "Please tell us why you should get complimentary access"
    if (CONSENT_NEEDS_TICK && !agreed) e.consent = FORM_CONSENT.error
    return e
}

const labelStyle: React.CSSProperties = { display: "block", fontSize: 14.5, fontWeight: 600, color: C.text, marginBottom: 7 }
const optional: React.CSSProperties = { fontWeight: 400, color: C.muted, marginLeft: 6 }
const errorStyle: React.CSSProperties = { color: "#A23B2A", fontSize: 13.5, marginTop: 6, lineHeight: 1.4 }
const okStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 6, color: "#3F7A4F", fontSize: 13.5, marginTop: 6, lineHeight: 1.4, minWidth: 0 }
const fixStyle: React.CSSProperties = { ...resetButton, display: "inline", padding: 0, color: C.accent, font: "inherit", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer", wordBreak: "break-all" }

function Field({ id, label, error, opt, after, children }: { id: string; label: string; error?: string; opt?: boolean; after?: React.ReactNode; children: React.ReactNode }) {
    return (
        <div>
            <label htmlFor={id} style={labelStyle}>
                {label}
                {opt && <span style={optional}>(optional)</span>}
            </label>
            {children}
            {error && (
                <div id={`${id}-error`} style={errorStyle}>
                    {error}
                </div>
            )}
            {after}
        </div>
    )
}

const FORM_CSS = `
.inv-input{display:block;width:100%;box-sizing:border-box;height:50px;padding:0 14px;border:1px solid ${C.line};border-radius:10px;background:#fff;color:${C.text};font:inherit;font-size:16px;transition:border-color .15s,box-shadow .15s;appearance:none;-webkit-appearance:none}
select.inv-input{padding-right:40px;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5 6 6.5l5-5' fill='none' stroke='%236B6560' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 16px center}
select.inv-input:invalid{color:#A8A29C}
select.inv-input option{color:${C.text}}
textarea.inv-input{height:auto;min-height:104px;padding:12px 14px;line-height:1.45;resize:vertical}
.inv-input::placeholder{color:#A8A29C}
.inv-input:focus{outline:none;border-color:${C.accent};box-shadow:0 0 0 3px rgba(186,138,62,.18)}
.inv-input[aria-invalid="true"]{border-color:#C0563F}
.inv-scroll{scrollbar-width:none}.inv-scroll::-webkit-scrollbar{display:none}
@keyframes inv-spin{to{transform:rotate(360deg)}}.inv-spin{animation:inv-spin .9s linear infinite}
`

function Panel({ req, onClose }: { req: InvitationRequest; onClose: () => void }) {
    const vw = useViewportWidth()
    const mobile = vw < 640
    const pad = mobile ? 20 : 36
    const price = priceFor(req.eventId) // shown discreetly at the bottom of the form; set in content/event-price.ts
    // Events in 2+ cities (Navin, Oded 2027, Danny…) ask which one; a single city is filled in for them
    const cities = req.cities || []
    const askCity = cities.length > 1
    const [f, setF] = useState<Fields>(() => ({ ...EMPTY, city: cities.length === 1 ? cities[0] : "" }))
    const [errors, setErrors] = useState<Errors>({})
    const [agreed, setAgreed] = useState(false) // only used when the consent is a checkbox
    const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle")
    const [serverError, setServerError] = useState("")
    const firstRef = useRef<HTMLInputElement>(null)
    const companyRef = useRef<HTMLInputElement>(null)
    // The link is checked as it's typed; its message shows once the person leaves the field
    // (or presses Send), then updates on every keystroke so a fix clears it instantly.
    const link = useMemo(() => checkLink(f.company), [f.company])
    const [showLink, setShowLink] = useState(false)
    const linkError = showLink && !link.ok ? link.error : undefined
    const linkFix = showLink && !link.ok ? link.suggestion : undefined
    const formRef = useRef<HTMLFormElement>(null)

    useScrollLock(true)

    useEffect(() => {
        const t = setTimeout(() => firstRef.current?.focus({ preventScroll: true }), 80)
        // Escape closes only this form, not the event popup underneath it
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return
            e.stopImmediatePropagation()
            onClose()
        }
        window.addEventListener("keydown", onKey, true)
        return () => {
            clearTimeout(t)
            window.removeEventListener("keydown", onKey, true)
        }
    }, [onClose])

    const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const v = e.target.value
        setF((p) => ({ ...p, [k]: v }))
        if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }))
    }

    const submit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (status === "sending") return
        const errs = validate(f, askCity, agreed)
        setErrors(errs)
        setShowLink(true)
        if (Object.keys(errs).length) {
            const first = Object.keys(errs)[0]
            formRef.current?.querySelector<HTMLElement>(`#inv-${first}`)?.focus()
            return
        }
        // Same as "Accept all" on the cookie banner: loads Tag Manager now, so the
        // success event below reaches the Meta Lead tag even if the banner was ignored
        grantConsentOnSubmit()
        setStatus("sending")
        setServerError("")
        try {
            const res = await fetch("/api/invitation", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId: req.eventId,
                    firstName: f.firstName.trim(),
                    lastName: f.lastName.trim(),
                    email: f.email.trim(),
                    phone: f.phone.trim(),
                    city: f.city,
                    company: link.ok ? link.url : f.company.trim(), // tidied to https://… so it's clickable in the sheet
                    designation: f.designation.trim(),
                    turnover: f.turnover,
                    notes: f.notes.trim(),
                    website: f.website, // spam trap, left empty by people
                    page: window.location.pathname + window.location.search,
                    attribution: readAttribution(),
                }),
            })
            const data = await res.json().catch(() => ({}))
            if (!res.ok || !data.ok) throw new Error(data.error || "")
            // Counted by Google Tag Manager (and from there, Meta). No personal details in here.
            window.dataLayer = window.dataLayer || []
            window.dataLayer.push({
                event: "invitation_request_submitted",
                practice_id: req.eventId,
                practice_name: req.heading,
            })
            setStatus("done")
        } catch (err) {
            setStatus("error")
            setServerError((err as Error).message || "We couldn’t send your request. Please check your connection and try again.")
        }
    }


    return (
        <Overlay onClose={onClose} padding={mobile ? 0 : 40} zIndex={10000}>
            <style>{FORM_CSS}</style>
            <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="inv-title"
                {...panelMotion}
                onClick={(e) => e.stopPropagation()}
                style={{
                    position: "relative",
                    width: "100%",
                    maxWidth: 560,
                    height: mobile ? "100%" : "auto",
                    maxHeight: "100%",
                    background: "#fff",
                    borderRadius: mobile ? 0 : 28,
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                    boxShadow: "0 30px 80px rgba(0,0,0,0.35)",
                    fontFamily: F.sans,
                    color: C.text,
                }}
            >
                <div className="inv-scroll" data-lenis-prevent="" style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: `${mobile ? 22 : 32}px ${pad}px ${mobile ? 28 : 32}px` }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ color: C.accent, fontSize: 13, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>Request an invitation</div>
                            <h2 id="inv-title" style={{ margin: "8px 0 0", fontFamily: F.serif, fontWeight: 600, fontSize: mobile ? 24 : 28, lineHeight: 1.25 }}>
                                {req.heading}
                            </h2>
                            {req.subheading && <div style={{ marginTop: 6, fontSize: mobile ? 15 : 16, lineHeight: 1.45, color: C.text }}>{req.subheading}</div>}
                            {req.details && <div style={{ marginTop: 6, fontSize: 14.5, lineHeight: 1.45, color: C.muted }}>{req.details}</div>}
                        </div>
                        <motion.button type="button" aria-label="Close" onClick={onClose} whileTap={{ scale: 0.94 }} style={{ ...roundBtn, padding: 0, flexShrink: 0 }}>
                            <CloseIcon />
                        </motion.button>
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                        {status === "done" ? (
                            <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} role="status" aria-live="polite" style={{ marginTop: 32, textAlign: "center", padding: mobile ? "12px 0 0" : "8px 12px 4px" }}>
                                <div style={{ width: 56, height: 56, borderRadius: "50%", background: C.breakBg, color: C.accent, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
                                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
                                        <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>
                                <div style={{ marginTop: 18, fontFamily: F.serif, fontSize: 22, fontWeight: 600 }}>Thank you, {f.firstName.trim()}.</div>
                                <p style={{ margin: "10px auto 0", maxWidth: 380, fontSize: 16, lineHeight: 1.5, color: C.muted }}>
                                    We’ve received your request. The Privé team will be in touch with you shortly.
                                </p>
                                <motion.button type="button" onClick={onClose} whileTap={{ scale: 0.98 }} style={{ ...resetButton, marginTop: 26, height: 50, padding: "0 36px", borderRadius: 999, background: C.accent, color: "#fff", fontSize: 16.5, fontWeight: 500 }}>
                                    Close
                                </motion.button>
                            </motion.div>
                        ) : (
                            <motion.form key="form" ref={formRef} onSubmit={submit} noValidate initial={false} exit={{ opacity: 0 }} style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 18 }}>
                                {/* Both required. Sent separately; the server joins them into "name", so the sheet's Name column is unchanged. */}
                                <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: 18 }}>
                                    <Field id="inv-firstName" label="First name" error={errors.firstName}>
                                        <input ref={firstRef} id="inv-firstName" className="inv-input" type="text" autoComplete="given-name" maxLength={60} value={f.firstName} onChange={set("firstName")} aria-invalid={!!errors.firstName} aria-describedby={errors.firstName ? "inv-firstName-error" : undefined} />
                                    </Field>
                                    <Field id="inv-lastName" label="Last name" error={errors.lastName}>
                                        <input id="inv-lastName" className="inv-input" type="text" autoComplete="family-name" maxLength={60} value={f.lastName} onChange={set("lastName")} aria-invalid={!!errors.lastName} aria-describedby={errors.lastName ? "inv-lastName-error" : undefined} />
                                    </Field>
                                </div>
                                <Field id="inv-email" label="Email" error={errors.email}>
                                    <input id="inv-email" className="inv-input" type="email" inputMode="email" autoComplete="email" maxLength={200} value={f.email} onChange={set("email")} aria-invalid={!!errors.email} aria-describedby={errors.email ? "inv-email-error" : undefined} />
                                </Field>
                                <Field id="inv-phone" label="Phone number" error={errors.phone}>
                                    <input id="inv-phone" className="inv-input" type="tel" inputMode="tel" autoComplete="tel" maxLength={25} placeholder="+91 98765 43210" value={f.phone} onChange={set("phone")} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "inv-phone-error" : undefined} />
                                </Field>
                                {askCity && (
                                    <Field id="inv-city" label="Which city would you like to attend?" error={errors.city}>
                                        <select id="inv-city" className="inv-input" required value={f.city} onChange={set("city")} aria-invalid={!!errors.city} aria-describedby={errors.city ? "inv-city-error" : undefined}>
                                            <option value="" disabled>
                                                Choose a city
                                            </option>
                                            {cities.map((c) => (
                                                <option key={c} value={c}>
                                                    {c}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                )}
                                {/* Only real links pass: "xyz.com", "www.xyz.in", "linkedin.com/in/name" (https:// optional).
                                    Sent as "company" (not "website", which is the spam trap below) so the sheet needs no change. */}
                                <Field
                                    id="inv-company"
                                    label="Company website or LinkedIn"
                                    error={linkError}
                                    after={
                                        linkFix && (
                                        <div style={{ ...errorStyle, color: C.text, marginTop: 4 }}>
                                            Did you mean{" "}
                                            <button
                                                type="button"
                                                style={fixStyle}
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={() => {
                                                    setF((p) => ({ ...p, company: linkFix }))
                                                    setErrors((p) => ({ ...p, company: undefined }))
                                                    companyRef.current?.focus()
                                                }}
                                            >
                                                {linkFix}
                                            </button>
                                            ?
                                        </div>
                                        )
                                    }
                                >
                                    <input
                                        ref={companyRef}
                                        id="inv-company"
                                        className="inv-input"
                                        type="text"
                                        inputMode="url"
                                        autoComplete="url"
                                        autoCapitalize="none"
                                        autoCorrect="off"
                                        spellCheck={false}
                                        maxLength={300}
                                        placeholder={LINK_EXAMPLE}
                                        value={f.company}
                                        onChange={set("company")}
                                        onBlur={() => f.company.trim() && setShowLink(true)}
                                        aria-invalid={!!linkError}
                                        aria-describedby={linkError ? "inv-company-error" : link.ok ? "inv-company-ok" : undefined}
                                    />
                                    {link.ok && (
                                        <div id="inv-company-ok" style={okStyle}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden style={{ flexShrink: 0 }}>
                                                <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                {link.kind === "linkedin" ? "LinkedIn" : "Website"}: {link.pretty}
                                            </span>
                                        </div>
                                    )}
                                </Field>
                                <Field id="inv-designation" label="Designation" error={errors.designation}>
                                    <input id="inv-designation" className="inv-input" type="text" autoComplete="organization-title" maxLength={120} placeholder="e.g. Director, Head of Sales" value={f.designation} onChange={set("designation")} aria-invalid={!!errors.designation} aria-describedby={errors.designation ? "inv-designation-error" : undefined} />
                                </Field>
                                <Field id="inv-turnover" label={TURNOVER.label} error={errors.turnover}>
                                    <select id="inv-turnover" className="inv-input" required value={f.turnover} onChange={set("turnover")} aria-invalid={!!errors.turnover} aria-describedby={errors.turnover ? "inv-turnover-error" : undefined}>
                                        <option value="" disabled>
                                            Choose a range
                                        </option>
                                        {TURNOVER.options.map((o) => (
                                            <option key={o} value={o}>
                                                {o}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                {/* Event fee, shown discreetly above the last question (only for events in content/event-price.ts) */}
                                {price && (
                                    <div style={{ margin: "4px 0 6px", padding: "20px 0 0", borderTop: `1px solid ${C.line}`, textAlign: "center", fontSize: 14, lineHeight: 1.5, color: C.muted }}>
                                        <div style={{ fontSize: 15 }}>
                                            {EVENT_PRICE.label}: {price}
                                        </div>
                                        {EVENT_PRICE.lines.map((l) => (
                                            <div key={l} style={{ marginTop: 4 }}>
                                                {l}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <Field id="inv-notes" label="Tell us why you should get complimentary access" error={errors.notes}>
                                    <textarea id="inv-notes" className="inv-input" maxLength={2000} placeholder="A few lines about you, your work and what you’d bring to the room" value={f.notes} onChange={set("notes")} aria-invalid={!!errors.notes} aria-describedby={errors.notes ? "inv-notes-error" : undefined} />
                                </Field>

                                {/* Spam trap: hidden from people, bots fill it in */}
                                <div aria-hidden style={{ position: "absolute", left: -10000, top: "auto", width: 1, height: 1, overflow: "hidden" }}>
                                    <label htmlFor="inv-website">Website</label>
                                    <input id="inv-website" type="text" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
                                </div>

                                {status === "error" && (
                                    <div role="alert" style={{ ...errorStyle, marginTop: 0, padding: "12px 14px", borderRadius: 10, background: "#FBEFEC", fontSize: 14.5 }}>
                                        {serverError}
                                    </div>
                                )}

                                <FormConsent
                                    id="inv-consent"
                                    checked={agreed}
                                    onChange={(v) => {
                                        setAgreed(v)
                                        if (errors.consent) setErrors((p) => ({ ...p, consent: undefined }))
                                    }}
                                    error={errors.consent}
                                    style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: C.muted, textAlign: "center" }}
                                    linkStyle={{ color: C.label, textUnderlineOffset: 2 }}
                                    errorStyle={errorStyle}
                                />
                                <motion.button
                                    type="submit"
                                    disabled={status === "sending"}
                                    whileTap={{ scale: 0.98 }}
                                    style={{ ...resetButton, height: 54, borderRadius: 999, background: C.accent, color: "#fff", fontSize: 17, fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, opacity: status === "sending" ? 0.8 : 1, cursor: status === "sending" ? "progress" : "pointer" }}
                                >
                                    {status === "sending" && <span aria-hidden className="inv-spin" style={{ width: 16, height: 16, borderRadius: "50%", border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", display: "block" }} />}
                                    {status === "sending" ? "Sending…" : "Apply"}
                                </motion.button>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </Overlay>
    )
}

export default function InvitationModal() {
    const [req, setReq] = useState<InvitationRequest | null>(null)
    const returnFocus = useRef<HTMLElement | null>(null)

    useEffect(() => {
        captureAttribution()
        const onOpen = (e: Event) => {
            returnFocus.current = document.activeElement as HTMLElement
            setReq((e as CustomEvent<InvitationRequest>).detail)
        }
        window.addEventListener(INVITATION_EVENT, onOpen)
        return () => window.removeEventListener(INVITATION_EVENT, onOpen)
    }, [])

    const close = React.useCallback(() => {
        setReq(null)
        setTimeout(() => returnFocus.current?.focus?.({ preventScroll: true }), 0)
    }, [])

    return <AnimatePresence>{req && <Panel key={req.eventId} req={req} onClose={close} />}</AnimatePresence>
}
