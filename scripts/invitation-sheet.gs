/**
 * Privé — website forms → Google Sheet
 *
 * "I am Interested" / "Request an invitation" (every request):
 *   • adds a row to the "All requests" tab
 *   • adds the same row to a tab named after the event they chose (created automatically)
 *   • keeps a "Summary" tab with the number of requests per event, and per event + city.
 *     It counts the rows in each event's own tab, so deleting a test/dummy row from an event
 *     tab (e.g. Navin's) takes it off the Summary straight away.
 *   • "City" (right after Phone, same order as the form) = the city they picked for events in
 *     2+ cities (Navin, Oded, Danny…), blank otherwise
 *   • "Designation" (right after Company, same order as the form). Required on the form.
 *   • "Company turnover" (right after Designation, same order as the form) = Under ₹5 crore,
 *     ₹5 – 25 crore, ₹25 – 100 crore or Above ₹100 crore. Required on the form.
 *
 * "Apply for Membership" (website sends form: "membership"):
 *   • adds a row to the "Apply for Membership" tab only, with its own columns
 *   • "Membership plan" (right after Company website) = the plan they chose: Select, Delegate,
 *     Small Teams or Enterprise, with its price. Required on the form.
 *   • "Company turnover" (right after Membership plan) = Under ₹5 crore, ₹5 – 25 crore,
 *     ₹25 – 100 crore or Above ₹100 crore. Required on the form.
 *   • never touches "All requests", the event tabs or the Summary
 *
 * Setup (about 5 minutes):
 *  1. Create a new Google Sheet, e.g. "Privé – Interested".
 *  2. Extensions → Apps Script. Delete what's there, paste this whole file, Save.
 *  3. Change SECRET below to a long random string. Save.
 *  4. In the function dropdown at the top pick "setup" → Run. Approve the permissions
 *     (Advanced → Go to project → Allow). This creates the tabs.
 *  5. Deploy → New deployment → gear icon → "Web app".
 *       Execute as: Me        Who has access: Anyone
 *     Deploy, then copy the Web app URL (ends in /exec).
 *  6. In the website's hosting (e.g. Vercel → Settings → Environment Variables) add:
 *       INVITATION_WEBHOOK_URL    = <the Web app URL>
 *       INVITATION_WEBHOOK_SECRET = <the same SECRET as below>
 *     then redeploy the site.
 *
 * After pasting this version: run "setup" once. It inserts the "Company turnover" column after
 * Designation in "All requests" and every event tab (older rows get it blank; answers parked in a
 * "Company turnover (old)" column by the previous version are moved back into it and that column
 * is removed). It also inserts "Membership plan" after Company website and "Company turnover"
 * after Membership plan in the "Apply for Membership" tab, and Designation after Company in any
 * event tab that doesn't have it yet. Then redeploy with a NEW VERSION (see "Editing this script"
 * below), or the website's turnover answers from "I am Interested" are not saved.
 *
 * Summary updating by itself when rows are deleted needs a trigger: run "setup" once more
 * after pasting a new version of this script (safe to re-run, it never adds a trigger twice).
 * There is also a "Privé" menu in the sheet: "Refresh summary" and "Fix missing headers".
 * If a tab's header row gets deleted, it is put back automatically (or use that menu item).
 *
 * Editing this script later: Deploy → Manage deployments → ✏️ → Version: New version → Deploy
 * (the URL stays the same; without a new version the old code keeps running).
 */

const SECRET = "change-me-to-a-long-random-string"
const ALL_TAB = "All requests"
const SUMMARY_TAB = "Summary"
const MEMBERSHIP_TAB = "Apply for Membership"

// I am Interested: [key sent by the website, column header in the sheet]
// Do not reorder or rename: existing rows in every event tab follow this exact order.
// (City was added after Phone in Dec 2026; placeCity() inserts that column into older tabs.
//  Designation was added after Company in Dec 2026; placeDesignation() does the same for it.
//  Company turnover was added after Designation in Dec 2026; placeEventTurnover() does the same.)
const COLUMNS = [
  ["submittedAt", "Submitted at"],
  ["event", "Event"],
  ["dates", "Event dates"],
  ["name", "Name"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["city", "City"],
  ["company", "Company"],
  ["designation", "Designation"],
  ["turnover", "Company turnover"],
  ["notes", "Notes"],
  ["utm_source", "utm_source"],
  ["utm_medium", "utm_medium"],
  ["utm_campaign", "utm_campaign"],
  ["utm_content", "utm_content"],
  ["utm_term", "utm_term"],
  ["fbclid", "fbclid"],
  ["gclid", "gclid"],
  ["landing_page", "Landing page"],
  ["referrer", "Referrer"],
  ["page", "Page"],
  ["eventId", "Event ID"],
]
const HEADERS = COLUMNS.map((c) => c[1])
const DESIGNATION_HEADERS = HEADERS.filter((h) => h !== "Company turnover") // order used before turnover was added
const CITY_HEADERS = DESIGNATION_HEADERS.filter((h) => h !== "Designation") // order used before Designation was added
const OLD_HEADERS = CITY_HEADERS.filter((h) => h !== "City") // order used before City went after Phone

// Apply for Membership: its own tab, its own columns. Do not reorder or rename.
// (Membership plan was added after Company website in Dec 2026; placePlan() inserts that column
//  into the existing tab so older rows stay lined up. Company turnover was added after Membership
//  plan in Dec 2026; placeMembershipTurnover() does the same for it.)
const MEMBERSHIP_COLUMNS = [
  ["submittedAt", "Submitted at"],
  ["name", "Full name"],
  ["email", "Email"],
  ["phone", "Contact number"],
  ["city", "City"],
  ["company", "Company name"],
  ["designation", "Designation"],
  ["experience", "Years of experience"],
  ["linkedin", "LinkedIn profile"],
  ["companyWebsite", "Company website"],
  ["plan", "Membership plan"],
  ["turnover", "Company turnover"],
  ["utm_source", "utm_source"],
  ["utm_medium", "utm_medium"],
  ["utm_campaign", "utm_campaign"],
  ["utm_content", "utm_content"],
  ["utm_term", "utm_term"],
  ["fbclid", "fbclid"],
  ["gclid", "gclid"],
  ["landing_page", "Landing page"],
  ["referrer", "Referrer"],
  ["page", "Page"],
]
const MEMBERSHIP_HEADERS = MEMBERSHIP_COLUMNS.map((c) => c[1])
const PLAN_MEMBERSHIP_HEADERS = MEMBERSHIP_HEADERS.filter((h) => h !== "Company turnover") // order used before turnover was added
const OLD_MEMBERSHIP_HEADERS = PLAN_MEMBERSHIP_HEADERS.filter((h) => h !== "Membership plan") // order used before the plan was added

function doPost(e) {
  const lock = LockService.getScriptLock()
  try {
    const data = JSON.parse(e.postData.contents)
    if (String(data.secret || "").trim() !== SECRET.trim()) return reply({ ok: false, error: "unauthorised: INVITATION_WEBHOOK_SECRET does not match SECRET in the script" })

    lock.waitLock(20000) // two people submitting at once never overwrite each other
    const ss = SpreadsheetApp.getActiveSpreadsheet()

    if (data.form === "membership") {
      tab(ss, MEMBERSHIP_TAB, MEMBERSHIP_HEADERS).appendRow(toRow(MEMBERSHIP_COLUMNS, data))
      lock.releaseLock()
      return reply({ ok: true, form: "membership" })
    }

    const row = toRow(COLUMNS, data)
    tab(ss, ALL_TAB).appendRow(row)
    tab(ss, eventTabName(data)).appendRow(row)
    writeSummary(ss)
    lock.releaseLock()
    return reply({ ok: true })
  } catch (err) {
    try { lock.releaseLock() } catch (_) {}
    return reply({ ok: false, error: String(err) })
  }
}

// One sheet row from the website's data, in the given column order
function toRow(columns, data) {
  return columns.map(([key]) => {
    const v = data[key]
    if (v == null || v === "") return ""
    if (key === "submittedAt") return new Date(v) // real date, shown in the sheet's time zone
    return "'" + String(v) // leading ' stops Sheets treating "+91…" or "=…" as a formula
  })
}

// Open the /exec URL in a browser to check the deployment works
function doGet() {
  return reply({ ok: true, message: "Privé sheet is live. The website should POST here." })
}

// Run once from the editor: creates the tabs and asks for permission to edit the sheet
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  tab(ss, ALL_TAB)
  tab(ss, MEMBERSHIP_TAB, MEMBERSHIP_HEADERS)
  ss.getSheets().forEach(restoreHeader) // put back any deleted header rows
  ss.getSheets().forEach(placeColumns) // City after Phone, Designation after Company, Company turnover after Designation; Membership plan after Company website, Company turnover after Membership plan
  writeSummary(ss)
  // Rebuild the Summary whenever rows are deleted or cells edited by hand
  const has = ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === "refreshSummary")
  if (!has) ScriptApp.newTrigger("refreshSummary").forSpreadsheet(ss).onChange().create()
  const first = ss.getSheets()[0]
  if (first.getName() !== ALL_TAB && first.getName() !== SUMMARY_TAB && first.getLastRow() === 0) ss.deleteSheet(first)
}

// Optional: run from the editor to add a test row without the website
function testRow() {
  const res = doPost({
    postData: {
      contents: JSON.stringify({
        secret: SECRET, submittedAt: new Date().toISOString(), eventId: "test-event",
        event: "TEST — delete me", dates: "1st January", name: "Test Person",
        email: "test@example.com", phone: "+91 98765 43210", company: "Test Co", notes: "Testing",
        city: "Mumbai", designation: "Director", turnover: "₹25 – 100 crore",
      }),
    },
  })
  Logger.log(res.getContent())
}

// Optional: run from the editor to add a test row to the "Apply for Membership" tab
function testMembershipRow() {
  const res = doPost({
    postData: {
      contents: JSON.stringify({
        secret: SECRET, form: "membership", submittedAt: new Date().toISOString(),
        name: "TEST — delete me", email: "test@example.com", phone: "+91 98765 43210", city: "Mumbai",
        company: "Test Co", designation: "Director", experience: "10 to 15 years",
        linkedin: "linkedin.com/in/test", companyWebsite: "test.com", plan: "Small Teams – ₹12 lacs",
        turnover: "₹25 – 100 crore",
      }),
    },
  })
  Logger.log(res.getContent())
}

// Gets a tab by name, creating it with its header row the first time
function tab(ss, name, headers) {
  headers = headers || HEADERS
  let sh = ss.getSheetByName(name)
  if (!sh) {
    sh = ss.insertSheet(name)
    sh.appendRow(headers)
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#F3EEE7")
    sh.setFrozenRows(1)
    sh.getRange("A:A").setNumberFormat("dd mmm yyyy, hh:mm")
    sh.setColumnWidths(1, 8, 170)
  } else if (headers === HEADERS) {
    restoreHeader(sh) // header row deleted by hand: put it back first
    placeColumns(sh) // older tab: insert City / Designation / Company turnover before writing a row
  } else {
    restoreHeader(sh)
    placePlan(sh) // older "Apply for Membership" tab: insert Membership plan
    placeMembershipTurnover(sh) // ...and Company turnover, before writing a row
  }
  return sh
}

// City sits right after Phone (column G), in the same order as the form. Tabs made before that
// get an empty City column inserted there, so their old rows stay lined up. A "City" column left
// at the end by the earlier version has its values moved in; "City date" columns are removed.
// Runs on each request for the tabs it writes to, and on every tab when "setup" is run.
function placeCity(sh) {
  const width = sh.getLastColumn()
  if (width < 7) return
  const head = sh.getRange(1, 1, 1, width).getValues()[0].map(String)
  if (head[0] !== HEADERS[0] || head[1] !== HEADERS[1]) return // not an event tab
  if (head[6] === "City") return // already in place
  if (head[5] !== "Phone") return // unknown layout: leave it alone
  sh.insertColumnAfter(6) // takes the header formatting of Phone
  sh.getRange(1, 7).setValue("City")
  const now = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String)
  for (let c = now.length; c > 7; c--) {
    if (now[c - 1] === "City") {
      const n = sh.getLastRow() - 1
      if (n > 0) sh.getRange(2, c, n, 1).copyTo(sh.getRange(2, 7, n, 1), { contentsOnly: true })
      sh.deleteColumn(c)
    } else if (now[c - 1] === "City date") {
      sh.deleteColumn(c)
    }
  }
}

// Designation sits right after Company (column I), in the same order as the form. Tabs made
// before that get an empty Designation column inserted there, so their old rows stay lined up.
// Runs after placeCity(), which puts Company in column H.
function placeDesignation(sh) {
  const width = sh.getLastColumn()
  if (width < 8) return
  const head = sh.getRange(1, 1, 1, width).getValues()[0].map(String)
  if (head[0] !== HEADERS[0] || head[1] !== HEADERS[1]) return // not an event tab
  if (head[8] === "Designation") return // already in place
  if (head[6] !== "City" || head[7] !== "Company") return // unknown layout: leave it alone
  sh.insertColumnAfter(8) // takes the header formatting of Company
  sh.getRange(1, 9).setValue("Designation")
}

// Membership plan sits right after Company website (column K) in the "Apply for Membership" tab,
// in the same order as the form. A tab made before that gets an empty column inserted there,
// so its old rows stay lined up.
function placePlan(sh) {
  const width = sh.getLastColumn()
  if (width < 10) return
  const head = sh.getRange(1, 1, 1, width).getValues()[0].map(String)
  if (head[0] !== MEMBERSHIP_HEADERS[0] || head[1] !== MEMBERSHIP_HEADERS[1]) return // not the membership tab
  if (head[10] === "Membership plan") return // already in place
  if (head[9] !== "Company website") return // unknown layout: leave it alone
  sh.insertColumnAfter(10) // takes the header formatting of Company website
  sh.getRange(1, 11).setValue("Membership plan")
}

// Company turnover sits right after Membership plan (column L) in the "Apply for Membership" tab.
// A tab made before that gets an empty column inserted there, so its old rows stay lined up.
// Runs after placePlan(), which puts Membership plan in column K.
function placeMembershipTurnover(sh) {
  const width = sh.getLastColumn()
  if (width < 11) return
  const head = sh.getRange(1, 1, 1, width).getValues()[0].map(String)
  if (head[0] !== MEMBERSHIP_HEADERS[0] || head[1] !== MEMBERSHIP_HEADERS[1]) return // not the membership tab
  if (head[11] === "Company turnover") return // already in place
  if (head[10] !== "Membership plan") return // unknown layout: leave it alone
  sh.insertColumnAfter(11) // takes the header formatting of Membership plan
  sh.getRange(1, 12).setValue("Company turnover")
}

// Company turnover sits right after Designation (column J) in "All requests" and every event tab,
// in the same order as the form. Tabs made before that get an empty column inserted there, so their
// old rows stay lined up. The previous version moved any turnover answers out to a
// "Company turnover (old)" column at the far right: those are moved back in and that column removed.
// Runs after placeDesignation(), which puts Designation in column I.
function placeEventTurnover(sh) {
  const width = sh.getLastColumn()
  if (width < 9) return
  const head = sh.getRange(1, 1, 1, width).getValues()[0].map(String)
  if (head[0] !== HEADERS[0] || head[1] !== HEADERS[1]) return // not an event tab
  if (head[9] === "Company turnover") return // already in place
  if (head[8] !== "Designation") return // unknown layout: leave it alone
  sh.insertColumnAfter(9) // takes the header formatting of Designation
  sh.getRange(1, 10).setValue("Company turnover")
  const old = head.indexOf("Company turnover (old)") // 0-based, before the insert
  if (old >= 0) {
    const c = old + 2 // 1-based, after the insert
    const n = sh.getLastRow() - 1
    if (n > 0) {
      const vals = sh.getRange(2, c, n, 1).getValues()
      const cur = sh.getRange(2, 10, n, 1).getValues()
      sh.getRange(2, 10, n, 1).setValues(vals.map((r, i) => [String(r[0]).trim() !== "" ? r[0] : cur[i][0]]))
    }
    sh.deleteColumn(c)
  }
}

// Brings an older tab up to the current column order (each step only touches the tabs it is for)
function placeColumns(sh) {
  placeCity(sh)
  placeDesignation(sh)
  placeEventTurnover(sh)
  placePlan(sh)
  placeMembershipTurnover(sh)
}

function eventTabName(data) {
  // Sheet names can't contain : \ / ? * [ ] and max out at 100 characters
  const name = String(data.event || data.eventId || "Unknown event").replace(/[:\\\/?*\[\]]/g, "-").trim()
  return name.slice(0, 95) || "Unknown event"
}

// Sheet menu: Privé → Refresh summary
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Privé")
    .addItem("Refresh summary", "refreshSummary")
    .addItem("Fix missing headers", "fixHeaders")
    .addToUi()
}

// Menu / editor: put back the header row on every tab where it was deleted or cleared
function fixHeaders() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  const fixed = ss.getSheets().filter(restoreHeader).map((sh) => sh.getName())
  ss.getSheets().forEach(placeColumns)
  writeSummary(ss)
  ss.toast(fixed.length ? "Header row put back on: " + fixed.join(", ") : "All headers are in place.", "Privé", 8)
}

// A tab whose header row was deleted (row 1 is now a request) or cleared (row 1 is empty):
// works out which column order its rows use, puts the matching header in row 1, then
// placeColumns() moves City / Designation / Company turnover / Membership plan into place if needed. Returns true when it fixed something.
function restoreHeader(sh) {
  const name = sh.getName()
  if (name === SUMMARY_TAB || sh.getLastRow() === 0) return false
  const values = sh.getDataRange().getValues()
  const first = values[0].map((v) => (v instanceof Date ? v : String(v).trim()))
  if (first[0] === HEADERS[0]) return false // header is there
  const cleared = first.every((v) => v === "")
  const rows = cleared ? values.slice(1) : values
  if (!rows.length || !(rows[0][0] instanceof Date)) return false // not a request tab

  let headers
  if (name === MEMBERSHIP_TAB) {
    // Rows saved since the plan was added have it in column K ("Small Teams – ₹12 lacs");
    // older rows have utm_source there
    const hasPlan = rows.some((r) => /₹|\blacs\b/i.test(String(r[10] == null ? "" : r[10])))
    // Rows saved since turnover was added have it in column L ("₹25 – 100 crore")
    const hasTurnover = rows.some((r) => /\bcrore\b/i.test(String(r[11] == null ? "" : r[11])))
    headers = hasTurnover ? MEMBERSHIP_HEADERS : hasPlan ? PLAN_MEMBERSHIP_HEADERS : OLD_MEMBERSHIP_HEADERS
  } else {
    // Only tabs this script made: "All requests", or a tab named after the event in its rows
    if (name !== ALL_TAB && name !== eventTabName({ event: rows[0][1] })) return false
    // Event ID ("seeing-past-the-order") is column S in the oldest order, T once City went after
    // Phone, U once Designation followed Company, and V now that Company turnover follows Designation
    const slug = (c) => rows.filter((r) => /^[a-z0-9]+(-[a-z0-9]+)+$/.test(String(r[c] || "").trim())).length
    const s18 = slug(18), s19 = slug(19), s20 = slug(20), s21 = slug(21)
    if (s21 > s20 && s21 > s19 && s21 > s18) {
      headers = HEADERS
    } else if (s20 > s19 && s20 > s18) {
      headers = DESIGNATION_HEADERS.slice() // placeColumns() then inserts Company turnover
    } else if (s19 > s18) {
      headers = CITY_HEADERS.slice()
    } else {
      headers = OLD_HEADERS.slice()
      const used = (c) => rows.some((r) => String(r[c] == null ? "" : r[c]).trim() !== "")
      if (used(19)) headers.push("City") // City at the end, from the earlier version
      if (used(20)) headers.push("City date")
    }
  }

  if (!cleared) sh.insertRowBefore(1)
  sh.getRange(1, 1, 1, sh.getMaxColumns()).clearFormat()
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#F3EEE7")
  if (!cleared) sh.getRange(2, 1, 1, sh.getMaxColumns()).setFontWeight("normal").setBackground(null)
  sh.getRange(2, 1, sh.getMaxRows() - 1, 1).setNumberFormat("dd mmm yyyy, hh:mm")
  sh.setFrozenRows(1)
  placeColumns(sh) // older layouts: insert the newer columns where they belong
  return true
}

// Runs on every change to the sheet (trigger made by setup) and from the menu
function refreshSummary() {
  const lock = LockService.getScriptLock()
  if (!lock.tryLock(15000)) return // a website request is writing; it refreshes the Summary itself
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet()
    ss.getSheets().forEach(restoreHeader) // a header row deleted by hand comes straight back
    writeSummary(ss)
  } finally {
    lock.releaseLock()
  }
}

// Summary = requests counted from each event's own tab (not from "All requests"), so a row
// deleted from an event tab is no longer counted. City is found by its header. Columns A–B: per event. E–G: per event + city.
function writeSummary(ss) {
  const perEvent = []
  const perCity = []
  ss.getSheets().forEach((sh) => {
    const name = sh.getName()
    if (name === ALL_TAB || name === SUMMARY_TAB || name === MEMBERSHIP_TAB) return
    const values = sh.getDataRange().getValues()
    const head = values[0] || []
    if (head[0] !== HEADERS[0] || head[1] !== HEADERS[1]) return // not an event tab
    const col = (h) => head.indexOf(h)
    const nameCol = col("Name"), emailCol = col("Email"), cityCol = col("City")
    const filled = (row, c) => c >= 0 && String(row[c]).trim() !== ""
    let total = 0
    const cities = {}
    values.slice(1).forEach((row) => {
      // A row counts while it still has a date, name or email (fully cleared rows don't count)
      if (!filled(row, 0) && !filled(row, nameCol) && !filled(row, emailCol)) return
      total++
      if (filled(row, cityCol)) {
        const c = String(row[cityCol]).trim()
        cities[c] = (cities[c] || 0) + 1
      }
    })
    if (!total) return
    perEvent.push([name, total])
    Object.keys(cities).sort().forEach((c) => perCity.push([name, c, cities[c]]))
  })
  perEvent.sort((a, b) => b[1] - a[1])
  perCity.sort((a, b) => (a[0] === b[0] ? 0 : a[0] < b[0] ? -1 : 1))

  let sh = ss.getSheetByName(SUMMARY_TAB)
  if (!sh) sh = ss.insertSheet(SUMMARY_TAB, 0)
  sh.clearContents() // also removes the old QUERY formulas from earlier versions
  sh.getRange(1, 1, perEvent.length + 1, 2).setValues([["Event", "Requests"]].concat(perEvent))
  sh.getRange(1, 5, perCity.length + 1, 3).setValues([["Event", "City", "Requests"]].concat(perCity))
  sh.getRange("1:1").setFontWeight("bold")
  sh.setColumnWidth(1, 360)
  sh.setColumnWidth(5, 360)
  sh.setColumnWidth(6, 140)
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}