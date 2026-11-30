// "Previously at Privé" carousel.
// type "image" opens a photo gallery (gallery[]); type "video" opens a player (video).
// The card face is `cover`, else the first gallery photo, else a frame from the Cloudinary video.

const CLD = "https://res.cloudinary.com/dtrv7p3gg"

export type Slide = {
    type: "image" | "video"
    title: string
    subtitle: string
    alt?: string // photo description for Google
    gallery?: string[]
    video?: string
    cover?: string
    duration?: string
}

export const SLIDES: Slide[] = [
    {
        type: "image",
        title: "Consumer Judgments and Choices",
        alt: "Jonathan Levav of Stanford Business School leading his two-day session on consumer judgment and choice for business leaders and founders at Privé, November 2026",
        subtitle: "JONATHAN LEVAV SESSION",
        gallery: [
            `https://assets-pretest.elred.io/prive/events/prive-past-jonathan-levav-session-day-1-nov-2026.png`,
            `https://assets-pretest.elred.io/prive/events/prive-past-jonathan-levav-session-day-2-nov-2026.png`,
        ],
    },
    {
        type: "image",
        title: "Get Unstuck: Breaking Through the Middle Management Plateau",
        alt: "Sunder Ramachandran leading the Get Unstuck workshop for middle managers at Privé, November 2026",
        subtitle: "SUNDER RAMACHANDRAN SESSION",
        gallery: [`https://assets-pretest.elred.io/prive/events/prive-past-sunder-ramachandran-session-nov-2026.png`],
    },
    {
        type: "image",
        title: "A One-Day Programme on Finance Management",
        alt: "Dr. Anil Lamba leading the one-day Finance Management programme at Privé, October 2026",
        subtitle: "ANIL LAMBA SESSION",
        gallery: [`https://assets-pretest.elred.io/prive/events/prive-past-anil-lamba-session-oct-2026.jpeg`],
    },
    {
        type: "image",
        title: "Leadership Intelligence in an AI Era",
        alt: "Oded Netzer leading the Leadership Intelligence in an AI Era session at Privé, July 2026",
        subtitle: "ODED NETZER SESSION",
        gallery: [
            `https://assets-pretest.elred.io/prive/website-images/prive-past-oded-netzer-session-jul-2026.jpg`,
            `${CLD}/image/upload/v1790063179/cx7nrz2sdteojh3oaeai_tfdu6y.webp`,
            `${CLD}/image/upload/v1790063185/koff7qlpasmdkjmxweof_yd7coc.webp`,
            `${CLD}/image/upload/v1786339153/ekz2vxs1fbo69ksaoshr_lijkz9.webp`,
            `${CLD}/image/upload/v1786339167/fluu438xcx5okotpglj2_kgcvlh.webp`,
            `${CLD}/image/upload/v1786339169/ktdgfso58h3g77ppbjbn_v9rlik.webp`,
        ],
    },
    {
        type: "image",
        title: "Negotiations, Influence, and Decision-making",
        alt: "Niro Sivanathan leading the Negotiations, Influence, and Decision-making session at Privé, September 2026",
        subtitle: "NIRO SIVANATHAN SESSION",
        gallery: [`https://assets-pretest.elred.io/prive/website-images/prive-past-niro-sivanathan-session-sep-2026.jpg`],
    },
    {
        type: "image",
        title: "On-site Learnings at Zen Technologies",
        alt: "Privé members on an on-site learning visit to Zen Technologies, Hyderabad, 2026",
        subtitle: "HYDERABAD 2026",
        gallery: [
            `https://assets-pretest.elred.io/prive/website-images/prive-past-zen-technologies-visit-hyderabad-2026.png`,
            `${CLD}/image/upload/v1790246201/b0bd724b6b05d144d7ce0787439888a41210f0ca_yan4q7.png`,
            `${CLD}/image/upload/v1790246196/cc36dd1d18cb2f17d65700bae8ebc7cd85a440a6_b4nmrt.png`,
            `${CLD}/image/upload/v1790246195/94b515bc3a61e73124aa3a2218a3dd4ea98a112f_nqhahx.png`,
        ],
    },
    {
        type: "image",
        title: "On-site Learnings at Skyroot",
        alt: "Privé members on an on-site learning visit to Skyroot, Hyderabad, 2026",
        subtitle: "HYDERABAD 2026",
        gallery: [
            `https://assets-pretest.elred.io/prive/website-images/prive-past-skyroot-visit-hyderabad-2026.jpg`,
            `${CLD}/image/upload/v1790246344/523d9f76d0bf1103064ab3708ca9e659e5ee3891_fesbhv.png`,
            `${CLD}/image/upload/v1790062639/skyroot-4_g6wyqa.jpg`,
        ],
    },
    {
        type: "image",
        title: "Alpha Room with Juniper",
        alt: "Privé members at the Alpha Room with Juniper, on-site visit",
        subtitle: "ON-SITE VISIT",
        gallery: [`https://assets-pretest.elred.io/prive/website-images/prive-past-alpha-room-juniper.jpg`],
    },
]