# Smart Advocate Assistant — Current Features

This document describes only the features currently implemented in the application codebase (`index.html`, `styles.css`, `app.js`, `storage.js`, and `config.js`).

---

## 1. Authentication & Sign-In Gate
- **Supabase Auth Sign-In:** The app requires an authenticated Supabase session before displaying the case diary (`#app-shell` stays hidden behind `#auth-screen` until signed in).
- **Email & Password Login:** Users sign in through `#form-login` using `supabaseClient.auth.signInWithPassword`, with inline error feedback (`#auth-error`) on invalid or incomplete inputs.
- **Unconfigured Setup Guard:** If `config.js` still contains placeholder values instead of a configured Supabase project URL and public `anon` key, the sign-in screen shows a **Supabase Setup Required** notice and disables the login buttons.
- **Sign Out:** Clicking **Sign Out** in the header ends the Supabase session, clears in-memory case/traffic state, resets the active tab, and returns to the sign-in screen.

---

## 2. Shared Demo Account & Safe Sample Restore
- **Dedicated Demo Sign-In:** The sign-in card includes a **Demo Account (Fictional Sample Data)** panel with a **Fill & Sign In with Demo Account** button that signs into the configured shared demo account via Supabase Auth.
- **Relative-Date Fictional Sample Cases:** When the demo account is signed in with zero existing cases, the app automatically seeds 3 fictional sample cases with dates relative to the current local date (`today` and `today + 1 day`):
  - Two cases scheduled for **today** (`CC/1042/2024` for Rajesh Sharma; `OS/512/2023` for Priya Mehra).
  - One case scheduled for **tomorrow** (`ARB/88/2024` for Apex Logistics Ltd.).
- **Safe Sample Restoration:** Clicking **🔄 Restore Sample Cases** (in the header or inside the diagnostics drawer) confirms and upserts only the 3 fictional sample cases back to their default relative dates and notes, leaving any extra cases added by users intact.
- **Shared Demo Safeguard:** When signed into the demo account, the **🗑️ Clear All Storage** button in the diagnostics drawer is hidden/disabled in the UI and blocked in `storage.js` so reviewers cannot wipe shared sample data.

---

## 3. Case List, Chronological Sorting & Hearing Tabs
- **Case Cards:** Each card displays Case Number, Courtroom badge, Client Name, Hearing Date badge (`Today`, `Tomorrow`, `Past Hearing`, or formatted date), Proceeding Stage badge, optional `Note Added` badge, and optional `Possible schedule conflict` badge.
- **Chronological Sorting:** Cases are sorted automatically by `hearingDate` ascending, then `courtroom` alphabetically, then `caseNumber`.
- **Hearing Filter Tabs & Live Counts:**
  - **Today's Hearings (`#tab-today`):** Shows cases where `hearingDate === today`.
  - **Upcoming Hearings (`#tab-upcoming`):** Shows cases strictly after today (`hearingDate > today`).
  - **All Cases (`#tab-all`):** Shows all stored cases for the signed-in user.
  - Each tab displays a live counter badge matching the number of cases in that filter, along with tailored empty states when no cases match.

---

## 4. Adding & Deleting Cases
- **Add Case Form (`#add-case-panel`):** Opens via **`➕ Add New Case`** (or **`➕ Add a Court Case`** in an empty view).
  - Validates required fields (`Case Number`, `Client Name`, `Hearing Date`).
  - Supports preset legal proceeding stages (`Arguments`, `Evidence / Witness Examination`, `Framing of Charges / Issues`, `Bail Hearing`, `Final Hearing / Judgment`, `Notice / Summons`, `Written Statement / Reply`, `Admission / Pre-trial`) or a custom stage input (`-- Custom Stage --`), plus an optional initial hearing note (up to 280 characters).
- **Deleting Cases:** Each case card includes a **🗑️ Delete** button with a confirmation prompt that removes the case from Supabase and updates the dashboard.
- **Note on Case Editing:** While `storage.js` exposes `updateCase(id, updates)`, the current UI only edits a case's **hearing note**; editing Case Number, Client Name, Courtroom, Hearing Date, or Proceeding Stage after creation is not implemented in the UI.

---

## 5. Same-Date Schedule Conflict Warning
- **Live Form Warning:** When the Add Case form opens or when the Hearing Date input changes, the app checks existing loaded cases for matching dates and displays a non-blocking notice (`⚠️ Possible schedule conflict: ...`) listing up to 3 conflicting case numbers while still allowing the user to save.
- **Case Card Conflict Badge:** Any case card whose `hearingDate` is shared with at least one other stored case displays a **`⚠️ Possible schedule conflict`** badge in its metadata row.

---

## 6. Inline Quick Hearing Notes
- **Inline 2-Line Editor:** Clicking **`+ Add Note`**, **`Edit Note`**, or **`✏️ Edit`** opens an inline note editor inside the case card without leaving the dashboard.
- **Courtroom Shorthand Preset Chips:** Eight one-tap chips (`Arguments concluded`, `Adjourned`, `Witness examined`, `Bail granted`, `Notice issued`, `Reply filed`, `Time granted`, `Settlement talks`) populate or append to the note text.
- **Validation, Shortcuts & Feedback:** Enforces a 280-character limit with a live character counter, saves on **Save Note** or `Ctrl+Enter` / `Cmd+Enter`, cancels on **Cancel** or `Escape`, persists via `updateCase(id, { notes })`, and flashes visual save confirmation. Clearing the text and saving removes the displayed note box and `Note Added` badge.

---

## 7. Client Update Draft & Clipboard Copy
- **Client Update Modal (`#client-update-modal`):** Clicking **`💬 Client Update`** on a case card opens a modal containing an editable WhatsApp-style formatted draft built from the selected case's:
  - Client Name
  - Case Number
  - Proceeding Stage
  - Latest Hearing Note (or `"No additional hearing note recorded."` if empty)
  - Next Hearing Date (included when `hearingDate` is present)
- **Copy & Close:** Clicking **`📋 Copy Message`** copies the draft using `navigator.clipboard.writeText` (with a `document.execCommand('copy')` fallback) and displays `Copied ✓` / `Copied to clipboard ✓`. Clicking **Close**, `✕`, the backdrop, or pressing `Escape` closes the modal. The app does not send messages or connect to WhatsApp or any external messaging service.

---

## 8. Supabase Shared Storage & Diagnostics Drawer
- **Shared Cloud Persistence:** Uses `@supabase/supabase-js@2` with only the public `anon` key configured in `config.js`. Case records are stored in `public.cases` and scoped to the signed-in user (`user_id`), enabling the same demo account to view and update the same cases across devices.
- **Diagnostics Drawer (`.diagnostics-drawer`):** A collapsible inspector at the bottom lets authenticated users run a create/delete diagnostic check, restore the 3 sample cases, or list stored cases in an on-screen log console.

---

## 9. In-Product Traffic Dashboard
- **Traffic Tab (`📊 Traffic`):** Displays aggregate product usage metrics stored in `public.traffic_daily_counts` and incremented via the `increment_traffic_event` RPC:
  - **App Visits:** Counts authenticated page loads (recorded once per page load, not unique people).
  - **Cases Added:** Total new cases saved.
  - **Notes Saved:** Total hearing note saves/updates.
  - **Client Updates Copied:** Total client update drafts copied to clipboard.
  - **Recent Daily Activity:** Per-day aggregate breakdown for up to the last 7 active days, with a **🔄 Refresh** button.
- **Non-Blocking Tracking:** Traffic event calls catch and log errors silently so tracking failures never block adding cases, saving notes, or copying client update drafts.
- **Privacy Scope:** The app's traffic table stores daily aggregate event counts only and does **not** store names, case details, IP addresses, or device IDs.
