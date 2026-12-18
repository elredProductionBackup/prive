// Member testimonials (components/site/Testimonials.tsx).
// Each entry needs a video and a cover image. `role` is optional (e.g. "Founder, Acme").
// To add one: upload `<slug>.mp4` + `<slug>-cover.png` to the folder below and add a row.
// To reorder: move rows. To hide one: delete or comment out its row.

// Folder the files live in. Change this one line if they sit somewhere else.
export const TESTIMONIAL_BASE = "https://assets-pretest.elred.io/prive/testimonials"

export type Testimonial = {
    name: string
    role?: string
    video: string
    cover: string
}

// "ritu-david" → { video: ".../prive-testimonial-ritu-david.mp4", cover: ".../prive-testimonial-ritu-david-cover.png" }
const files = (slug: string) => ({
    video: `${TESTIMONIAL_BASE}/prive-testimonial-${slug}.mp4`,
    cover: `${TESTIMONIAL_BASE}/prive-testimonial-${slug}-cover.png`,
})

export const TESTIMONIALS: Testimonial[] = [
    { name: "Shrenik Ghodawat", role: "Sanjay Ghodawat Group", ...files("shrenik-ghodawat") },
    { name: "Ritu David", ...files("ritu-david") },
    { name: "Gaurangi Desai Mehra", role: "Apar Industries Limited", ...files("gaurangi-desai-mehra") },
    { name: "Ojas Kharabanda", role: "Nivia Sports", ...files("ojas") },
]
