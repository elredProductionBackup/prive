// "I am Interested" form: the company turnover dropdown.
// Used by the form (components/site/InvitationModal.tsx) and checked by the API
// (app/api/invitation/route.ts), so change the wording here only. The text chosen is what
// lands in the "Company turnover" column of the Google Sheet.

export const TURNOVER = {
    label: "Company’s annual turnover",
    placeholder: "Choose a turnover range",
    error: "Please choose your company’s annual turnover.",
    options: ["Under ₹5 crore", "₹5 – 25 crore", "₹25 – 100 crore", "Above ₹100 crore"],
}
