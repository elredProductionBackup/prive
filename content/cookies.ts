// Consent above the submit button of every form (event popups and membership), shown by
// components/site/FormConsent.tsx. Submitting counts as "Accept all" on the cookie banner.
//   mode "line":     a line of text, no extra click (default)
//   mode "checkbox": an unticked box the visitor must tick before submitting (stricter)
export const FORM_CONSENT = {
    mode: "line" as "line" | "checkbox",
    text: "By submitting, you agree to Privé contacting you and using these details to measure our campaigns",
    policyLead: ", as set out in our", // followed by the "Privacy Policy" link
    policyLink: "Privacy Policy",
    error: "Please tick the box to continue.",
}

// Cookie banner wording (components/site/CookieConsent.tsx). Edit the text here.
// The category ids ("essential", "analytics", "ads") are used by the code: don't rename them.

export const COOKIES = {
    eyebrow: "Cookies",
    title: "Your privacy, your choice",
    text: "We use essential cookies to run this website. With your permission, we also use analytics and advertising cookies from Google and Meta to understand how the site is used, measure our campaigns and show you relevant Privé programmes on other platforms.",
    policyLink: "Privacy Policy",

    acceptAll: "Accept all",
    rejectAll: "Reject all",
    manage: "Manage preferences",

    prefsTitle: "Cookie preferences",
    prefsText: "Choose which cookies we may use. Essential cookies are always on, as the website and its forms need them to work. You can change your choice at any time from Cookie settings at the foot of every page.",
    alwaysOn: "Always on",
    save: "Save preferences",

    categories: [
        {
            id: "essential",
            name: "Essential",
            text: "Keep the website secure, remember your cookie choice and let the enquiry and membership forms work. They are not used to track you.",
        },
        {
            id: "analytics",
            name: "Analytics",
            text: "Help us understand which pages and programmes draw interest and how visitors move through the site, so we can improve it. Provided by Google Analytics.",
        },
        {
            id: "ads",
            name: "Advertising",
            text: "Let Meta (Facebook and Instagram) and Google measure our ads, see which campaigns lead to enquiries, and show you Privé programmes and events on their platforms. They are told that a form was sent, not what you wrote in it.",
        },
    ] as const,
}
