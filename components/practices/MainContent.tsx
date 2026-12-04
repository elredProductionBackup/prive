import { CITIES, COPY, FEATURES, SPEAKERS, TIERS, type Speaker, type SpeakerCard, type TierIcon } from "@/content/practices"
import { cld } from "@/lib/cld"
import { rich } from "@/lib/rich"
import ScrollDots from "./ScrollDots"
import SwipeHint from "./SwipeHint"
import s from "./MainContent.module.css"

// Server component: sizes respond to the box width with CSS container queries,
// so there is no layout jump on first load.

const initials = (name: string) =>
    name
        .replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/i, "")
        .split(/\s+/)
        .filter((w) => /^[A-Za-z]/.test(w))
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()

function Photo({ p }: { p: Speaker }) {
    return (
        <div className={s.photo}>
            {p.photo ? (
                <img className={s.photoImg} src={cld(p.photo, 640)} alt={p.name} loading="lazy" decoding="async" style={p.position ? { objectPosition: p.position } : undefined} />
            ) : (
                // Neutral background until a photo is added in content/practices.ts
                <div className={s.placeholder} aria-hidden>
                    <span>{initials(p.name)}</span>
                </div>
            )}
            <div className={s.shade} aria-hidden />
            <span className={s.tag}>{p.name}</span>
        </div>
    )
}

function Card({ c }: { c: SpeakerCard }) {
    const wide = c.people.length > 1
    return (
        <figure className={`${s.card} ${wide ? s.wide : ""}`}>
            <div className={s.frame}>
                {c.people.map((p) => (
                    <Photo key={p.name} p={p} />
                ))}
            </div>
            <span className={s.rule} aria-hidden />
            <figcaption className={s.title}>{c.title}</figcaption>
        </figure>
    )
}

// Phones show the speakers 4 to a slide (2 x 2). A shared card counts as two places.
const SLIDES: SpeakerCard[][] = SPEAKERS.reduce<{ slides: SpeakerCard[][]; used: number }>(
    (acc, c) => {
        const size = c.people.length > 1 ? 2 : 1
        if (!acc.slides.length || acc.used + size > 4) {
            acc.slides.push([])
            acc.used = 0
        }
        acc.slides[acc.slides.length - 1].push(c)
        acc.used += size
        return acc
    },
    { slides: [], used: 0 },
).slides

function TierGlyph({ icon }: { icon: TierIcon }) {
    const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
    return (
        <svg className={s.tierIcon} viewBox="0 0 32 32" aria-hidden>
            {icon === "group" ? (
                <g {...common}>
                    <circle cx="16" cy="10" r="4" />
                    <path d="M9.5 24c0-4 2.9-7 6.5-7s6.5 3 6.5 7" />
                    <circle cx="7.5" cy="12.5" r="3" />
                    <path d="M2.5 23.5c0-3 2.1-5.3 4.8-5.3" />
                    <circle cx="24.5" cy="12.5" r="3" />
                    <path d="M29.5 23.5c0-3-2.1-5.3-4.8-5.3" />
                </g>
            ) : (
                <g {...common}>
                    <circle cx="16" cy="10" r="5" />
                    <path d="M7 27c0-5.2 4-9 9-9s9 3.8 9 9" />
                    {icon === "team" && <path d="M16 18.5l-1.4 2.2L16 25l1.4-4.3z" fill="currentColor" stroke="none" />}
                    {icon === "delegate" && <path d="M13 18.6l3 3 3-3" />}
                </g>
            )}
        </svg>
    )
}

const Tick = () => (
    <svg className={s.tick} viewBox="0 0 24 24" aria-hidden>
        <path d="M4.5 12.5l4.8 4.8L19.5 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
)

function Included({ v }: { v: true | string }) {
    return v === true ? (
        <>
            <Tick />
            <span className="sr-only">Included</span>
        </>
    ) : (
        <span className={s.payUse}>{v}</span>
    )
}

function Price({ amount }: { amount: string }) {
    return (
        <div className={s.price}>
            <span className={s.rupee}>₹</span>
            {amount}
        </div>
    )
}

export default function MainContent() {
    return (
        <div className={s.root}>
            <h2 id="why" className="section-title ruled">{COPY.whyTitle}</h2>
            {COPY.why.map((t, i) => (
                <p key={i} className={s.p}>{rich(t)}</p>
            ))}

            <h2 id="what" className={`section-title ruled ${s.what}`}>{COPY.whatTitle}</h2>
            {COPY.what.map((t, i) => (
                <p key={i} className={s.p}>{rich(t)}</p>
            ))}

            <div className={s.growth}>
                <h2 className={s.growthTitle}>{COPY.growthTitle}</h2>
                <p className={s.growthSub}>{COPY.growthSub}</p>
            </div>

            {/* One grid on tablet/desktop; on phones each group of 4 becomes a swipeable slide */}
            <div id="speakers-track" className={s.grid}>
                {SLIDES.map((slide, i) => (
                    <div key={i} className={s.slide}>
                        {slide.map((c) => (
                            <Card key={c.people.map((p) => p.name).join("+")} c={c} />
                        ))}
                    </div>
                ))}
            </div>
            <ScrollDots target="speakers-track" count={SLIDES.length} className={s.speakerDots} label="speakers slide" />

            <ul className={s.cities} aria-label="Cities">
                {CITIES.map((c) => (
                    <li key={c.name} className={s.city}>
                        <span className={s.cityDisc}>
                            <img src={c.icon} alt="" loading="lazy" decoding="async" />
                        </span>
                        <span className={s.cityName}>{c.name}</span>
                    </li>
                ))}
            </ul>

            {/* Membership comparison: a table on tablet/desktop, swipeable cards on phones */}
            <div className={s.compare}>
                <table className={s.table}>
                    <caption className="sr-only">Membership plans compared</caption>
                    <thead>
                        <tr>
                            <td />
                            {TIERS.map((t) => (
                                <th key={t.label} scope="col">
                                    <TierGlyph icon={t.icon} />
                                    <div className={s.tierLabel}>{t.label}</div>
                                    <div className={s.goldBar} />
                                    <Price amount={t.amount} />
                                    <p className={s.tierDesc}>{t.description}</p>
                                    <p className={s.tierExp}>{t.experiences}</p>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {FEATURES.map((f) => (
                            <tr key={f.title}>
                                <th scope="row">
                                    <div className={s.featTitle}>{f.title}</div>
                                    <div className={s.featText}>{f.text}</div>
                                </th>
                                {f.included.map((v, i) => (
                                    <td key={i}>
                                        <Included v={v} />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div id="plans-track" className={s.plans} role="list" aria-label="Membership plans">
                    {TIERS.map((t, ti) => (
                        <div key={t.label} className={s.plan} role="listitem">
                            <div className={s.planHead}>
                                <TierGlyph icon={t.icon} />
                                <div className={s.tierLabel}>{t.label}</div>
                                <div className={s.goldBar} />
                                <Price amount={t.amount} />
                                <p className={s.tierDesc}>{t.description}</p>
                                <p className={s.tierExp}>{t.experiences}</p>
                            </div>
                            <ul className={s.planList}>
                                {FEATURES.map((f) => (
                                    <li key={f.title}>
                                        <div>
                                            <div className={s.featTitle}>{f.title}</div>
                                            <div className={s.featText}>{f.text}</div>
                                        </div>
                                        <div className={s.planMark}>
                                            <Included v={f.included[ti]} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
                <SwipeHint target="plans-track" className={s.swipe} doneClassName={s.swipeDone}>
                    Swipe to compare plans
                    <svg width="16" height="10" viewBox="0 0 16 10">
                        <path d="M1 5h13M10 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </SwipeHint>
            </div>
        </div>
    )
}
