// Event fee note shown discreetly near the bottom of the "I am Interested" / "Request an invitation"
// form (components/site/InvitationModal.tsx), just above "Tell us why you should get complimentary access".
// It is no longer shown at the top of the form.
// The note shows ONLY for the events listed in `byEvent` (ids from content/events.ts).
// To show it on another event, add its id with a price; to hide it, remove the line.

export const EVENT_PRICE = {
    label: "Event Fee",
    // Lines shown under the fee, in order
    lines: [
        "Select seats hosted by Privé, by invitation.",
        "Apply to be considered for a complimentary invitation.",
    ],
    byEvent: {
        "oded-netzer": "₹50,000", // Prof. Oded Netzer
        "oded-netzer-2027": "₹50,000", // Prof. Oded Netzer (2027)
        "danny-warshay": "₹50,000", // Danny Warshay
    } as Record<string, string>,
}

export const priceFor = (eventId: string) => EVENT_PRICE.byEvent[eventId] || ""
