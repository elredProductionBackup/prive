// "Apply for Membership" page (/apply-for-membership). All copy lives here.

import { TIERS } from "./practices"

export const MEMBERSHIP_PATH = "/apply-for-membership"

export const APPLY = {
    titleLines: ["Apply for", "Membership"], // second line is set in italic
    intro: "Privé is a curated enterprise network. Tell us a little about yourself and your enterprise, and we will be in touch to take the conversation forward.",
    steps: [
        { title: "Submit your application", text: "Share a few details about yourself and your enterprise. It takes about three minutes." },
        { title: "A conversation with us", text: "We will connect to understand your enterprise's priorities and explore how Privé can help your teams grow." },
        { title: "Welcome to Privé", text: "Once your membership is confirmed, nominate your representatives and join the next Practice." },
    ],
    formTitle: "About you",
    backgroundLabel: "Help us understand your professional background (share at least one)",
    submit: "Submit Application",
    sending: "Submitting…",
    doneText: "We’ve received your application. The Privé team will be in touch with you shortly to take the conversation forward.",
}

// "Years of Professional Experience" dropdown. Change the wording here; the sheet stores the text as chosen.
export const EXPERIENCE_OPTIONS = ["Less than 5 years", "5 to 10 years", "10 to 15 years", "15 to 20 years", "20 to 25 years", "More than 25 years"]

// "Which membership plan…" dropdown. The plans come from TIERS in content/practices.ts (the pricing
// table), so a new name or price there shows up here too. `text` is what the dropdown shows and what
// the sheet stores; `slug` is used in links, e.g. /apply-for-membership?plan=small-teams picks Small Teams.
// A link like /apply-for-membership?plan=small-teams still opens the form with that plan chosen.
export const PLAN_QUESTION = "Which membership plan are you looking for?"

// Extra words in brackets after a plan's name in the dropdown, by plan name. Leave a plan out for none.
const PLAN_NOTES: Record<string, string> = {
    Select: "Exclusively for the registered individual",
}

const slugOf = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
export const PLAN_OPTIONS = TIERS.map((t) => ({
    slug: slugOf(t.label),
    label: t.label,
    // e.g. "Select – ₹2 lacs (Exclusively for the registered individual)". The price comes before the
    // bracket so it stays visible when a narrow screen cuts the end of the line off.
    text: `${t.label} – ₹${t.amount}${PLAN_NOTES[t.label] ? ` (${PLAN_NOTES[t.label]})` : ""}`,
}))

// The ⓘ next to the dropdown opens the pricing table on the homepage at that plan (new tab).
// "#plan-<slug>" is picked up by components/practices/PlanFocus.tsx; "#plans" = the whole table.
export const planInfoHref = (slug?: string) => `/#${slug ? `plan-${slug}` : "plans"}`

// Floating button shown on every other page
export const APPLY_CTA = "Apply for Membership"
