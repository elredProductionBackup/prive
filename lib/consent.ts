// Cookie consent: what the visitor allowed, and switching tracking on or off to match.
//
// How it works
//   • Google Tag Manager (and so the Meta Pixel, Google Analytics and every other tag inside it)
//     is NOT loaded until the visitor allows analytics or advertising cookies.
//   • Google Consent Mode v2 starts with everything denied (set in app/layout.tsx, before
//     anything else runs) and is updated to match the visitor's choice.
//   • Each choice is also pushed to the dataLayer as `cookie_consent_update`, with
//     `consent_analytics` and `consent_ads` (true/false), for use as GTM triggers.
//   • The choice is kept for 6 months in a first-party cookie, then the banner asks again.
//
// The inline script in app/layout.tsx reads the same cookie on every page load, so a
// returning visitor's choice is applied before the page finishes loading.

export type Consent = { analytics: boolean; ads: boolean }

export const CONSENT_COOKIE = "prive_consent"
export const CONSENT_VERSION = "1" // bump to ask everyone again (e.g. after adding a new kind of tracking)
const MAX_AGE = 60 * 60 * 24 * 182 // about 6 months
export const OPEN_COOKIE_SETTINGS = "prive:cookie-settings"
export const CONSENT_SAVED = "prive:consent-saved" // tells the cookie banner to close

declare global {
    interface Window {
        dataLayer?: Object[]
        gtag?: (...args: unknown[]) => void
        __priveLoadGtm?: () => void
    }
}

// "1.1.0" = version 1, analytics allowed, advertising not allowed
export function readConsent(): Consent | null {
    if (typeof document === "undefined") return null
    const m = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`))
    const parts = m ? decodeURIComponent(m[1]).split(".") : []
    if (parts.length !== 3 || parts[0] !== CONSENT_VERSION) return null
    return { analytics: parts[1] === "1", ads: parts[2] === "1" }
}

export function saveConsent(next: Consent) {
    const before = readConsent()
    const value = [CONSENT_VERSION, next.analytics ? 1 : 0, next.ads ? 1 : 0].join(".")
    const secure = location.protocol === "https:" ? "; Secure" : ""
    document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`
    window.dispatchEvent(new Event(CONSENT_SAVED))

    // Taking back a permission: remove the cookies those tools set, then reload the page so
    // the tags already running stop as well
    const withdrawn = (before?.analytics && !next.analytics) || (before?.ads && !next.ads)
    if (withdrawn) {
        clearTrackingCookies(next)
        location.reload()
        return
    }

    applyConsent(next)
    if (next.analytics || next.ads) window.__priveLoadGtm?.()
}

export function applyConsent(c: Consent) {
    const ads = c.ads ? "granted" : "denied"
    window.gtag?.("consent", "update", {
        analytics_storage: c.analytics ? "granted" : "denied",
        ad_storage: ads,
        ad_user_data: ads,
        ad_personalization: ads,
    })
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({ event: "cookie_consent_update", consent_analytics: c.analytics, consent_ads: c.ads })
}

// Google Analytics: _ga, _ga_*, _gid. Google Ads: _gcl_*. Meta Pixel: _fbp, _fbc.
function clearTrackingCookies(keep: Consent) {
    const names = document.cookie.split("; ").map((c) => c.split("=")[0])
    const doomed = names.filter((n) => (!keep.analytics && /^(_ga|_ga_.+|_gid|_gat.*)$/.test(n)) || (!keep.ads && /^(_gcl_.+|_fbp|_fbc)$/.test(n)))
    const host = location.hostname
    const domains = ["", host, "." + host, "." + host.split(".").slice(-2).join(".")]
    for (const n of doomed) for (const d of domains) document.cookie = `${n}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ""}`
}

// Form submissions (event popups and membership). The consent line or box above every
// submit button (components/site/FormConsent.tsx) counts as "Accept all": this runs the same
// step as that button (saves the consent cookie, updates Google Consent Mode, loads GTM) and
// closes the cookie banner. Called once the form passes its checks, BEFORE it is sent, so GTM
// is loading while the request is in flight and the Meta Lead tag catches the success event.
export function grantConsentOnSubmit() {
    const c = readConsent()
    if (c?.analytics && c?.ads) return
    saveConsent({ analytics: true, ads: true })
}

// Footer "Cookie settings" link
export function openCookieSettings() {
    window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))
}
