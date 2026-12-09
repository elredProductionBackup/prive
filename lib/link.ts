// Smart check for "Company website or LinkedIn" fields.
//
// People type links the easy way: "yourcompany.com", "www.xyz.in", "linkedin.com/in/ravi"
// all pass, no https:// needed. Things that aren't links (a company name, an email
// address, "NA"), LinkedIn links that don't lead to a profile or company page, and
// common typos (linkdin.com, xyz.con, xyz,com) are caught with a clear message and,
// where we can tell what was meant, a one-tap suggestion.
//
// Used by the form (live feedback) and by the API route (same rules on the server).

export type LinkKind = "linkedin" | "website"
export type LinkResult =
    | { ok: true; kind: LinkKind; url: string; pretty: string; error?: undefined; suggestion?: undefined }
    | { ok: false; error: string; suggestion?: string; kind?: undefined; url?: undefined; pretty?: undefined }

export const LINK_EXAMPLE = "yourcompany.com or linkedin.com/in/yourname"
const EMPTY_MSG = "Please enter your company website or LinkedIn link."
const NOT_A_LINK = `That doesn’t look like a link. Please enter your company website or LinkedIn, like ${LINK_EXAMPLE}.`
const LI_PROFILE_HINT = "like linkedin.com/in/yourname or linkedin.com/company/yourcompany"

const FREE_MAIL = new Set([
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "ymail.com", "hotmail.com", "outlook.com", "outlook.in",
    "live.com", "msn.com", "icloud.com", "me.com", "aol.com", "rediffmail.com", "rediff.com", "proton.me", "protonmail.com",
    "zoho.com", "zohomail.in", "mail.com", "gmx.com",
])
const PLACEHOLDERS = new Set([
    "example.com", "example.org", "example.net", "example.in", "yourcompany.com", "mycompany.com", "company.com", "companyname.com",
    "yourwebsite.com", "website.com", "domain.com", "test.com", "xyz.com", "abc.com", "yourname.com",
])
const SEARCH_SITES = /^(google|bing|duckduckgo|yahoo)$/
const SOCIAL = new Set(["instagram.com", "facebook.com", "fb.com", "x.com", "twitter.com", "youtube.com", "threads.net", "wa.me", "whatsapp.com"])
// Endings people mistype, and what they meant
const TLD_FIX: Record<string, string> = {
    con: "com", cpm: "com", cim: "com", cmo: "com", comm: "com", coom: "com", vom: "com", xom: "com", ocm: "com", c0m: "com",
    ccom: "com", comn: "com", cok: "com", inn: "in", ogr: "org", orgg: "org", nte: "net", nett: "net",
}
// "NA", "none", "-" and the like
const FILLER = /^(n\/?a|nil|none|no|nope|null|nothing|test|abc|xyz|asdf|qwerty|na-|not-?available|tbd|later|pending|self|private|confidential)$/i
const LI_SECTIONS = new Set(["in", "company", "school", "showcase", "pub"])
const LI_OTHER = new Set(["feed", "login", "home", "jobs", "mynetwork", "messaging", "notifications", "search", "signup", "help", "learning", "groups", "events", "posts", "pulse", "redir", "authwall", "checkpoint", "uas", "sales", "talent", "premium", "my-items", "me"])

const LABEL = /^[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?$/u
const TLD = /^(?:\p{L}{2,24}|xn--[a-z0-9-]{2,59})$/u
const trimEdges = (s: string) => s.replace(/^[<"'“‘(\[{]+/, "").replace(/[>"'”’)\]},;:!?]+$/, "").replace(/\.+$/, "")

// linkdin, linkedn, lnkedin, linkedln, linkedinn… (one slip), plus a few common two-slip ones.
// Kept tight so real names like linkedge.com aren't flagged.
const looksLikeLinkedIn = (name: string) => name !== "linkedin" && (dist(name, "linkedin") <= 1 || ["linkdn", "lnkdin", "linkdin", "linkedine", "linkid", "linkedinn"].includes(name) || /^linked-in$/.test(name))

function dist(a: string, b: string) {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i)
    for (let i = 1; i <= a.length; i++) {
        let prev = row[0]
        row[0] = i
        for (let j = 1; j <= b.length; j++) {
            const tmp = row[j]
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
            prev = tmp
        }
    }
    return row[b.length]
}

// Only offer a suggestion we know will pass
function suggest(error: string, candidate: string): LinkResult {
    const r = parse(candidate)
    return r.ok ? { ok: false, error, suggestion: r.pretty } : { ok: false, error }
}

function linkedIn(rest: string): LinkResult {
    const path = rest.replace(/[?#].*$/, "") // drop ?utm_source=share… and the like
    let segs = path.split("/").filter(Boolean)
    if (["mwlite", "m", "comm"].includes((segs[0] || "").toLowerCase())) segs = segs.slice(1)
    const first = (segs[0] || "").toLowerCase()

    if (!segs.length) return { ok: false, error: `That’s just LinkedIn’s home page. Open your profile or company page and copy its link, ${LI_PROFILE_HINT}.` }
    if (LI_SECTIONS.has(first)) {
        if (!segs[1]) return { ok: false, error: `Add your name after /${first}/, ${LI_PROFILE_HINT}.` }
        const keep = first === "pub" ? segs.slice(1) : [segs[1]]
        const p = `linkedin.com/${first}/${keep.join("/")}`
        return { ok: true, kind: "linkedin", url: `https://www.${p}`, pretty: p }
    }
    if (first === "feed" || first === "home" || first === "mynetwork") return { ok: false, error: `That’s your LinkedIn feed. Open your profile or company page and copy its link, ${LI_PROFILE_HINT}.` }
    if (first === "posts" || first === "pulse") return { ok: false, error: `That’s a link to a LinkedIn post. Please share your profile or company page instead, ${LI_PROFILE_HINT}.` }
    // "linkedin.com/ravi-sharma": the /in/ is missing
    if (segs.length === 1 && !LI_OTHER.has(first) && /^[\p{L}\p{N}][\p{L}\p{N}_%-]{1,99}$/u.test(segs[0])) {
        return suggest("LinkedIn profile links have /in/ in them.", `linkedin.com/in/${segs[0]}`)
    }
    return { ok: false, error: `That LinkedIn link doesn’t open a profile or company page. Copy the link from your profile, ${LI_PROFILE_HINT}.` }
}

function parse(input: string): LinkResult {
    let v = trimEdges(input)
    // Scheme is optional; also forgive htps://, https//, http:/ and friends
    v = v.replace(/^(?:[a-z]{3,8}[:;]+\/*|h[a-z]{2,5}\/\/+)/i, "")
    // www. is optional (and ww. / wwww. are typos of it)
    let www = ""
    const w = v.match(/^w{2,4}[.,](?=[^/?#]*\.)/i)
    if (w) {
        www = "www."
        v = v.slice(w[0].length)
    }

    const m = v.match(/^([^/?#]*)(.*)$/) as RegExpMatchArray
    let host = m[1].toLowerCase().replace(/:\d{1,5}$/, "").replace(/\.+$/, "")
    let rest = m[2]

    if (!host) return { ok: false, error: NOT_A_LINK }
    if (host.includes("@")) return { ok: false, error: "That’s an email address, not a link." }
    if (host.includes(",")) return suggest("Use a dot (.) in links, not a comma.", host.replace(/,+/g, ".") + rest)
    if (/\.\./.test(host)) return suggest("That link has two dots in a row.", host.replace(/\.{2,}/g, ".") + rest)
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return { ok: false, error: "Please enter your website’s name, not an IP address." }
    if (host === "localhost") return { ok: false, error: NOT_A_LINK }

    if (!host.includes(".")) {
        if (FILLER.test(host)) return { ok: false, error: `Please enter a link to your company website or LinkedIn, like ${LINK_EXAMPLE}.` }
        if (host === "linkedin" || looksLikeLinkedIn(host)) return suggest("That’s missing the .com.", `linkedin.com${rest}`)
        if (/^[\p{L}\p{N}-]{2,63}$/u.test(host) && /\p{L}/u.test(host)) {
            return { ok: false, error: `Add your website’s ending too, like ${host}.com or ${host}.in.` }
        }
        return { ok: false, error: NOT_A_LINK }
    }

    const labels = host.split(".")
    if (!labels.every((l) => LABEL.test(l) || l.startsWith("xn--"))) return { ok: false, error: "That link has characters websites can’t have. Please check it." }
    const tld = labels[labels.length - 1]
    if (TLD_FIX[tld]) return suggest("Check the ending of your link.", [...labels.slice(0, -1), TLD_FIX[tld]].join(".") + rest)
    if (host.endsWith(".co.ni")) return suggest("Check the ending of your link.", host.slice(0, -6) + ".co.in" + rest)
    if (!TLD.test(tld)) return { ok: false, error: `Check the ending of your link. It should look like ${LINK_EXAMPLE}.` }

    // The part people own: xyz.com, xyz.co.in
    const sld = labels.length >= 3 && /^(co|com|org|net|ac|gov|edu|firm|gen|ind)$/.test(labels[labels.length - 2]) && tld.length === 2
    const base = labels.slice(sld ? -3 : -2).join(".")
    const name = labels[labels.length - (sld ? 3 : 2)]

    // LinkedIn
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return linkedIn(rest)
    if (base === "lnkd.in") {
        if (!rest.replace(/[?#].*$/, "").split("/").filter(Boolean).length) return { ok: false, error: `That short link is incomplete. Please paste the full LinkedIn link, ${LI_PROFILE_HINT}.` }
        const p = `lnkd.in${rest.replace(/\/+$/, "")}`
        return { ok: true, kind: "linkedin", url: `https://${p}`, pretty: p }
    }
    if (name === "linkedin" || looksLikeLinkedIn(name)) {
        return suggest("Check the spelling: LinkedIn links start with linkedin.com.", `linkedin.com${rest}`)
    }

    // Links that aren't a company's own
    if (FREE_MAIL.has(base)) return { ok: false, error: `${base} is an email service, not your company’s website. Please enter your company website or LinkedIn, like ${LINK_EXAMPLE}.` }
    if (SEARCH_SITES.test(name)) return { ok: false, error: "That’s a search page. Please enter your company’s own website or your LinkedIn link." }
    if (PLACEHOLDERS.has(base)) return { ok: false, error: "That looks like an example link. Please enter your company’s real website or your LinkedIn link." }
    const restPath = rest.replace(/[?#].*$/, "").replace(/\/+$/, "")
    if (SOCIAL.has(base) && !restPath) return { ok: false, error: "Please add the full link to your page, or share your company website or LinkedIn instead." }

    // A website
    rest = rest.replace(/^\/+$/, "").replace(/\/+(?=[?#]|$)/, "")
    const pretty = host + rest
    return { ok: true, kind: "website", url: `https://${www}${host}${rest}`, pretty }
}

export function checkLink(raw: string): LinkResult {
    let v = (raw || "").trim().replace(/^mailto:/i, "")
    if (!v) return { ok: false, error: EMPTY_MSG }
    if (v.length > 300) return { ok: false, error: "That link is too long. Please shorten it." }

    // An email address instead of a link: offer the company domain when it isn't Gmail & co.
    const em = trimEdges(v).match(/^[^\s@/]+@([^\s@/]+\.[\p{L}]{2,})$/u)
    if (em) {
        const d = em[1].toLowerCase()
        if (FREE_MAIL.has(d)) return { ok: false, error: `That’s an email address. Please enter your company website or LinkedIn link, like ${LINK_EXAMPLE}.` }
        return suggest("That’s an email address, not a link.", d)
    }

    if (/\s/.test(v)) {
        // "my site is xyz.com" → just the link
        const linkish = v
            .split(/\s+/)
            .map(trimEdges)
            .filter((t) => /\./.test(t) && parse(t).ok)
        if (linkish.length === 1) return suggest("Please enter just the link, without other words.", linkish[0])
        // "xyz . com" → no spaces
        const joined = v.replace(/\s+/g, "")
        if (/\./.test(v) && parse(joined).ok) return suggest("Links can’t have spaces in them.", joined)
        if (!/[./]/.test(v)) return { ok: false, error: `That looks like a name, not a link. Please enter your company’s website or LinkedIn, like ${LINK_EXAMPLE}.` }
        return { ok: false, error: "Links can’t have spaces in them. Please check it." }
    }

    return parse(v)
}
