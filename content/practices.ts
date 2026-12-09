// Homepage intro: Why / What copy, the speaker grid, cities and the membership comparison table.
// **bold** works in the copy. Change text here; no layout code needed.

const ASSETS = "https://assets-pretest.elred.io/prive/website-images"
const CDN = "https://res.cloudinary.com/dtrv7p3gg/image/upload"

export const COPY = {
    whyTitle: "Why join Privé?",
    why: [
        "You have ambitions for your business. Achieving them takes a team that can spot opportunities, win customers and turn plans into results.",
        "Privé brings owners, leaders and teams together to answer one question: **How can we unlock the next stage of growth for your business**?",
    ],
    whatTitle: "What do we do?",
    what: [
        "Privé is an enterprise network built to help businesses grow. Through Practices led by leading professors, practitioners and business leaders, your team works on real growth challenges and brings better thinking back to the business.",
    ],
    growthTitle: "36 Learning Experiences a year. One Focus: Growth.",
    // "\n" starts a new line on wider screens
    growthSub: "Every Practice explores the technology shaping the subject—and how it can drive revenue, efficiency and scale.",
    // Phones: the line under the drifting speaker rows, and the button that opens the full list
    speakersLine: "",
    seeAll: "See all faculty", // {n} is replaced with the number of people in SPEAKERS
    sheetTitle: "Our Faculty",
    // Line after the speakers: under the grid on tablet/desktop, and at the end of the
    // "See all faculty" sheet on phones. Set to "" to hide it.
    moreFaculty: "Additional Faculty to Be Announced",
    // Top-left corner of the plans table (tablet/desktop), above the feature names
    plansTitle: "Membership Plans",
    plansSub: "Compare what each plan includes. Every membership runs for 12 months.",
}

/* ---------- Speaker grid ----------
   One card per entry. Put two people in `people` for a shared card (it is drawn wider).
   photo: "" shows a neutral background until a picture is added.
   Use "\n" in `title` to force a line break. */

export type Speaker = { name: string; photo: string; position?: string } // position = CSS object-position, default "center top"
// featured: true = the international business-school faculty. They come first in the grid and in
// "See all faculty", and on phones they make up the whole top drifting row.
export type SpeakerCard = { people: Speaker[]; title: string; featured?: boolean }

export const SPEAKERS: SpeakerCard[] = [
    // Featured faculty, in the order they appear (top row on phones)
    { featured: true, people: [{ name: "Jonathan Levav", photo: `${ASSETS}/prive-faculty-jonathan-levav-stanford.jpg` }], title: "Stanford Business School*" },
    { featured: true, people: [{ name: "Niro Sivanathan", photo: `${ASSETS}/prive-faculty-niro-sivanathan-lbs.png` }], title: "London Business School*" },
    { featured: true, people: [{ name: "Oded Netzer", photo: `${ASSETS}/prive-faculty-oded-netzer-columbia.jpg` }], title: "Columbia Business School*" },
    { featured: true, people: [{ name: "Gaurav Chiplunkar", photo: `${CDN}/v1796385664/ab684b954b4e437ce32c943020f95a3bb399fb5e_1_qklw7b.png` }], title: "University of Virginia*" },

    { featured: true, people: [{ name: "Amir Goldberg", photo: `${ASSETS}/prive-faculty-amir-goldberg-stanford.png` }], title: "Stanford Business School*" },
    { featured: true, people: [{ name: "Florin Vasvari", photo: `${CDN}/v1794912658/Florin_Vasvari_s5dyid.png` }], title: "London Business School*" },
    { featured: true, people: [{ name: "Danny Warshay", photo: `${ASSETS}/prive-faculty-danny-warshay-brown.jpg` }], title: "Brown University*" },

    // Everyone else (rows 2 and 3 on phones)
    { people: [{ name: "Rajesh Srivastav", photo: `${CDN}/v1794912659/Rajesh_Srivastav_jpqbl2.png` }], title: "Former CEO, JK Helene Curtis | Bestselling author" },

    { people: [{ name: "C K Venkataraman", photo: `${CDN}/v1794912659/C_K_Venkataraman_f3wq3c.png` }], title: "Former Managing Director, Titan" },
    { people: [{ name: "Shiv Shivakumar", photo: `${CDN}/v1794912658/Shiv_Shivakumar_kcbqt9.png` }], title: "Former Chairperson & CEO, PepsiCo India" },
    { people: [{ name: "Navin Chander", photo: `${ASSETS}/prive-expert-navin-chander.png` }], title: "12+ years of experience at Walmart" },
    { people: [{ name: "Dr. Anil Lamba", photo: `${CDN}/v1794912660/anil-lamba-new_uk9buy.png` }], title: "Financial Literacy Activist | Bestselling Author" },

    {
        people: [
            { name: "Kranti Saran", photo: `${CDN}/v1794912658/Kranti_Saran_lqlbve.png` },
            { name: "Gaurav C. Garg", photo: `${CDN}/v1794912659/Gaurav_C._Garg_z81sba.png` },
        ],
        title: "Ashoka University",
    },
    { people: [{ name: "Syed Ata Hasnain", photo: `${CDN}/v1794921255/e995acf378ee907460f4d5567a47b0954b0c3735_1_z79cm8.png` }], title: "Ex GOC, Kashmir\nCurrent Gov. of Bihar" },
    { people: [{ name: "Francesc Miralles", photo: `${CDN}/v1795065783/ikigai-_1_zif6yb.png` }], title: "Co-author of Ikigai" },
]

/* ---------- Cities ---------- */
export const CITIES = [
    { name: "Mumbai", icon: "/images/cities/mumbai.png" },
    { name: "Delhi", icon: "/images/cities/delhi.png" },
    { name: "Hyderabad", icon: "/images/cities/hyderabad.png" },
    { name: "Bengaluru", icon: "/images/cities/bengaluru.png" },
]

/* ---------- Membership comparison ----------
   icon: "person" | "delegate" | "team" | "group"
   In FEATURES, `included` has one value per tier, in the order of TIERS:
   true = tick, or any text (e.g. "Pay per use"). */

export type TierIcon = "person" | "delegate" | "team" | "group"

export const TIERS: { label: string; amount: string; description: string; experiences: string; icon: TierIcon }[] = [
    {
        label: "Select",
        amount: "2 lacs",
        description: "Access is exclusively for the registered individual and cannot be transferred or assigned to a nominee.",
        experiences: "24 Experiences of Transformational Learning",
        icon: "person",
    },
    {
        label: "Delegate",
        amount: "6 lacs",
        description: "One nominated representative from the company at each workshop",
        experiences: "36 Experiences of Transformational Learning",
        icon: "delegate",
    },
    {
        label: "Small Teams",
        amount: "12 lacs",
        description: "Two nominated representatives from the company at each workshop",
        experiences: "72 Person Experiences of Transformational Learning",
        icon: "team",
    },
    {
        label: "Enterprise",
        amount: "18 lacs",
        description: "Up to four nominated representatives from across the enterprise may attend each workshop, allowing greater flexibility across functions and teams.",
        experiences: "144 Person Experiences of Transformational Learning",
        icon: "group",
    },
]

export const FEATURES: { title: string; text: string; included: (true | string)[] }[] = [
    { title: "Practices", text: "Problem solving workshops focused on growth and technology", included: [true, true, true, true] },
    { title: "Growth Cohort", text: "Small peer groups working through growth challenges together.", included: [true, true, true, true] },
    { title: "Insights", text: "Candid conversations with leading business minds.", included: [true, true, true, true] },
    { title: "Immersions", text: "Curated offsite learning and business immersions.", included: ["Pay per use", true, true, true] },
    { title: "Signature Practises", text: "Problem solving workshops with world class international faculty", included: ["Pay per use", true, true, true] },
]
