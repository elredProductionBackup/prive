// The company turnover dropdown, shared by both forms:
//   • "Apply for Membership" (app/apply-for-membership/ApplyForm.tsx, checked by app/api/membership/route.ts)
//   • "I am Interested" / "Request an invitation" (components/site/InvitationModal.tsx, checked by
//     app/api/invitation/route.ts)
// Change the wording here only. The text chosen is what lands in the "Company turnover" column of
// the Google Sheet ("Apply for Membership" tab, and "All requests" + each event tab).

export const TURNOVER = {
    label: "Company’s Annual Turnover",
    error: "Choose your company’s annual turnover.",
    options: ["Under ₹5 crore", "₹5 – 25 crore", "₹25 – 100 crore", "Above ₹100 crore"],
}
