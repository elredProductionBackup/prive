import { NextResponse } from "next/server"
import { EVENTS, cityChoices } from "@/content/events"
import { checkLink } from "@/lib/link"
import { TURNOVER } from "@/content/turnover"

// Receives "I am Interested" / "Request an invitation" submissions from
// components/site/InvitationModal.tsx and saves each one to the Google Sheet through the
// Apps Script web app in scripts/invitation-sheet.gs. Set in the hosting environment:
//
//   INVITATION_WEBHOOK_URL     → the Apps Script Web app URL (ends in /exec)
//   INVITATION_WEBHOOK_SECRET  → the same value as SECRET in the script

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const MAX = { firstName: 60, lastName: 60, email: 200, phone: 25, company: 300, designation: 120, notes: 2000, page: 500 }

// Light per-instance limit so one visitor can't flood the inbox
const hits = new Map<string, number[]>()
function limited(ip: string) {
    const now = Date.now()
    const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60_000)
    recent.push(now)
    hits.set(ip, recent)
    if (hits.size > 5000) hits.clear()
    return recent.length > 8
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")

function fail(error: string, status: number) {
    return NextResponse.json({ ok: false, error }, { status })
}

export async function POST(req: Request) {
    let body: Record<string, unknown>
    try {
        body = await req.json()
    } catch {
        return fail("Something went wrong. Please try again.", 400)
    }

    // Spam trap filled in: pretend it worked, keep nothing
    if (str(body.website, 200)) return NextResponse.json({ ok: true })

    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown"
    if (limited(ip)) return fail("Too many requests. Please wait a few minutes and try again.", 429)

    const firstName = str(body.firstName, MAX.firstName)
    const lastName = str(body.lastName, MAX.lastName)
    const email = str(body.email, MAX.email)
    const phone = str(body.phone, MAX.phone)
    const link = checkLink(str(body.company, MAX.company))
    const designation = str(body.designation, MAX.designation)
    const turnover = str(body.turnover, 40)
    const notes = str(body.notes, MAX.notes)
    const page = str(body.page, MAX.page)
    const eventId = str(body.eventId, 80)

    const digits = phone.replace(/\D/g, "")
    if (!firstName) return fail("Please enter your first name.", 400)
    if (!lastName) return fail("Please enter your last name.", 400)
    const name = `${firstName} ${lastName}` // one "Name" column in the sheet, so the Apps Script needs no change
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("Please enter a valid email address.", 400)
    if (!/^[+\d()\-.\s]+$/.test(phone) || digits.length < 8 || digits.length > 15) return fail("Please enter a valid phone number.", 400)
    if (!link.ok) return fail(link.error, 400)
    const company = link.url // always https://…, clickable in the sheet
    if (designation.length < 2) return fail("Please enter your designation.", 400)
    if (!TURNOVER.options.includes(turnover)) return fail(TURNOVER.error, 400)
    if (!notes) return fail("Please tell us why you should get complimentary access", 400)

    const ev = EVENTS.find((e) => e.id === eventId)
    if (!ev) return fail("This event is no longer open for requests. Please refresh the page.", 400)

    // City: required when the event runs in 2+ cities, and must be one of them
    const choices = cityChoices(ev)
    const picked = str(body.city, 80)
    const city = choices.length === 1 ? choices[0] : choices.find((c) => c === picked) || ""
    if (choices.length > 1 && !city) return fail("Please choose the city you’d like to attend.", 400)

    const dates = (ev.popupDate || (ev.sessions || []).map((s) => s.date).join(", ")).trim()
    const eventName = [ev.speaker?.name, (ev.popupTitle || ev.title).replace(/\*+$/, "")].filter(Boolean).join(" — ")

    const attribution: Record<string, string> = {}
    if (body.attribution && typeof body.attribution === "object") {
        for (const [k, v] of Object.entries(body.attribution as Record<string, unknown>).slice(0, 12)) {
            if (/^[a-z_]{2,20}$/.test(k)) attribution[k] = str(v, 300)
        }
    }

    const submission = {
        submittedAt: new Date().toISOString(),
        eventId,
        event: eventName,
        dates,
        name,
        email,
        phone,
        city,
        company,
        designation,
        turnover,
        notes,
        page,
        utm_source: attribution.utm_source || "",
        utm_medium: attribution.utm_medium || "",
        utm_campaign: attribution.utm_campaign || "",
        utm_content: attribution.utm_content || "",
        utm_term: attribution.utm_term || "",
        fbclid: attribution.fbclid || "",
        gclid: attribution.gclid || "",
        landing_page: attribution.landing_page || "",
        referrer: attribution.referrer || "",
    }

    const webhook = process.env.INVITATION_WEBHOOK_URL?.trim()
    if (!webhook) {
        // Not configured yet: fine while developing, an error once live (so no request is silently lost)
        if (process.env.NODE_ENV !== "production") {
            console.info("[invitation] INVITATION_WEBHOOK_URL not set. Submission:", submission)
            return NextResponse.json({ ok: true })
        }
        console.error("[invitation] INVITATION_WEBHOOK_URL not set; request not saved:", submission)
        return fail("We couldn’t send your request just now. Please email info@theprive.network and we’ll take it from there.", 503)
    }

    try {
        const r = await fetch(webhook, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...submission, secret: (process.env.INVITATION_WEBHOOK_SECRET || "").trim() }),
            signal: AbortSignal.timeout(25_000), // Apps Script can be slow to wake up
        })
        const text = await r.text().catch(() => "")
        // Google Apps Script answers 200 even on script errors, so it replies {"ok":true} on success
        if (!r.ok || /"ok"\s*:\s*false/.test(text)) throw new Error(`sheet ${r.status}: ${text.slice(0, 200)}`)
        return NextResponse.json({ ok: true })
    } catch (err) {
        console.error("[invitation] saving to Google Sheet failed:", err)
        return fail("We couldn’t send your request just now. Please try again, or email info@theprive.network.", 502)
    }
}
