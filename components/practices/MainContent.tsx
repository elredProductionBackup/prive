import { CITIES, COPY, FEATURES, SPEAKERS, TIERS, type Speaker, type SpeakerCard, type TierIcon } from "@/content/practices"
import { cld } from "@/lib/cld"
import { PLAN_OPTIONS } from "@/content/membership"
import PlanFocus from "./PlanFocus"
import { rich } from "@/lib/rich"
import FacultySheet from "./FacultySheet"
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

function Photo({ p, mini = false }: { p: Speaker; mini?: boolean }) {
    return (
        <div className={s.photo}>
            {p.photo ? (
                <img className={s.photoImg} src={cld(p.photo, mini ? 320 : 640)} alt={p.name} loading="lazy" decoding="async" style={p.position ? { objectPosition: p.position } : undefined} />
            ) : (
                // Neutral background until a photo is added in content/practices.ts
                <div className={s.placeholder} aria-hidden>
                    <span>{initials(p.name)}</span>
                </div>
            )}
            {!mini && (
                <>
                    <div className={s.shade} aria-hidden />
                    <span className={s.tag}>{p.name}</span>
                </>
            )}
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

/* ---- Phones: drifting speaker rows ----
   Everyone in SPEAKERS (a shared card gives two people). The top row is the featured faculty
   (featured: true in content/practices.ts); everyone else is dealt into rows 2 and 3.
   Rows drift in alternating directions; touching a row pauses it. */
type Person = Speaker & { title: string; featured: boolean }
const PEOPLE: Person[] = SPEAKERS.flatMap((c) => c.people.map((p) => ({ ...p, title: c.title.replace(/\n/g, " "), featured: !!c.featured })))
const REST = PEOPLE.filter((p) => !p.featured)
const ROWS: Person[][] = [PEOPLE.filter((p) => p.featured), REST.filter((_, i) => i % 2 === 0), REST.filter((_, i) => i % 2 === 1)].filter((r) => r.length)
const FACES = PEOPLE.filter((p) => p.photo).slice(0, 3).map((p) => cld(p.photo, 96))

function MiniCard({ p }: { p: Person }) {
    return (
        <div className={s.mCard}>
            <div className={s.mFrame}>
                <Photo p={p} mini />
                <div className={s.shade} aria-hidden />
                <div className={s.mText}>
                    <span className={s.mName}>{p.name}</span>
                    <span className={s.mRole}>{p.title}</span>
                </div>
            </div>
        </div>
    )
}

function Marquee() {
    return (
        <div className={s.marquee}>
            {ROWS.map((row, r) => (
                <div key={r} className={s.mRow} style={{ "--dur": `${row.length * 8}s`, "--delay": `${-r * 7}s` } as React.CSSProperties} data-dir={r % 2 ? "right" : "left"}>
                    <div className={s.mTrack}>
                        {/* The row twice, so the loop has no seam. The copy is hidden from screen readers. */}
                        <div className={s.mSet}>
                            {row.map((p) => (
                                <MiniCard key={p.name} p={p} />
                            ))}
                        </div>
                        <div className={`${s.mSet} ${s.mCopy}`} aria-hidden>
                            {row.map((p) => (
                                <MiniCard key={p.name} p={p} />
                            ))}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}

const cards = SPEAKERS.map((c) => <Card key={c.people.map((p) => p.name).join("+")} c={c} />)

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

            {/* Tablet/desktop: one grid of every speaker card */}
            <div className={s.grid}>{cards}</div>

            {/* Phones: drifting rows, a line, and a button that opens every card in a full-screen sheet */}
            <div className={s.phoneSpeakers}>
                <Marquee />
                <p className={s.speakersLine}>{COPY.speakersLine}</p>
                <FacultySheet label={COPY.seeAll.replace("{n}", String(PEOPLE.length))} title={COPY.sheetTitle} avatars={FACES} footer={COPY.moreFaculty}>
                    {cards}
                </FacultySheet>
            </div>

            {/* Tablet/desktop only; on phones this line is at the end of the "See all faculty" sheet */}
            {COPY.moreFaculty && <p className={s.moreFaculty}>{COPY.moreFaculty}</p>}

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
            <div className={s.compare} data-plans="">
                {/* Opened from the ⓘ on the apply form (/#plan-select): scrolls to that plan and highlights it */}
                <PlanFocus focusClass={s.focus} />
                <table className={s.table}>
                    <caption className="sr-only">Membership plans compared</caption>
                    <thead>
                        <tr>
                            <td className={s.corner}>
                                <div className={s.cornerTitle}>{COPY.plansTitle}</div>
                                <div className={s.goldBar} />
                                <p className={s.cornerSub}>{COPY.plansSub}</p>
                            </td>
                            {TIERS.map((t, i) => (
                                <th key={t.label} scope="col" data-plan-col={PLAN_OPTIONS[i].slug}>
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
                        <div key={t.label} className={s.plan} role="listitem" data-plan-card={PLAN_OPTIONS[ti].slug}>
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
