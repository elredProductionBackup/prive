// "Apply for Membership" form: the company turnover dropdown.
// Used by the form (app/apply-for-membership/ApplyForm.tsx) and checked by the API
// (app/api/membership/route.ts), so change the wording here only. The text chosen is what
// lands in the "Company turnover" column of the "Apply for Membership" tab in the Google Sheet.

export const TURNOVER = {
    label: "Company’s Annual Turnover",
    error: "Choose your company’s annual turnover.",
    options: ["Under ₹5 crore", "₹5 – 25 crore", "₹25 – 100 crore", "Above ₹100 crore"],
}
