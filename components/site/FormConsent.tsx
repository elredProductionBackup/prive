"use client"

import * as React from "react"
import Link from "next/link"
import { FORM_CONSENT } from "@/content/cookies"

// Consent shown directly above the submit button of every form (event popups and membership).
// Wording and mode ("line" or "checkbox") live in content/cookies.ts. On submit, the form calls
// grantConsentOnSubmit() from lib/consent.ts, which does what "Accept all" does.

export const CONSENT_NEEDS_TICK = FORM_CONSENT.mode === "checkbox"

type Props = {
    id: string
    checked: boolean
    onChange: (v: boolean) => void
    error?: string
    className?: string
    style?: React.CSSProperties
    linkStyle?: React.CSSProperties
    errorClassName?: string
    errorStyle?: React.CSSProperties
}

export default function FormConsent({ id, checked, onChange, error, className, style, linkStyle, errorClassName, errorStyle }: Props) {
    const words = (
        <>
            {FORM_CONSENT.text}
            {FORM_CONSENT.policyLead}{" "}
            <Link href="/privacy-policy" target="_blank" style={linkStyle}>
                {FORM_CONSENT.policyLink}
            </Link>
            .
        </>
    )

    if (!CONSENT_NEEDS_TICK)
        return (
            <p id={id} className={className} style={style}>
                {words}
            </p>
        )

    const errId = `${id}-error`
    return (
        <div className={className}>
            <label htmlFor={id} style={{ ...style, display: "flex", alignItems: "flex-start", gap: 10, textAlign: "left", cursor: "pointer" }}>
                <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    aria-invalid={!!error}
                    aria-describedby={error ? errId : undefined}
                    style={{ width: 17, height: 17, margin: "2px 0 0", flexShrink: 0, accentColor: "#ba8a3e", cursor: "pointer" }}
                />
                <span>{words}</span>
            </label>
            {error && (
                <div id={errId} className={errorClassName} style={errorStyle}>
                    {error}
                </div>
            )}
        </div>
    )
}
