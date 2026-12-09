# Smart Advocate Assistant — Design Overview

## Purpose
Smart Advocate Assistant is a lightweight, single-page web application built to help independent advocates manage daily court hearings without physical diaries or repetitive client status calls. It focuses on three core workflows: viewing a chronologically sorted hearing schedule, recording brief post-hearing notes, and copying formatted client status drafts.

## Target Users
- **Independent Advocates:** Practicing lawyers checking daily courtroom appearances, taking quick 2-line notes in court corridors, and sharing concise case updates with clients.
- **Evaluators / Reviewers:** Reviewers signing into the dedicated shared demo account to test cross-device persistence, conflict warnings, notes, client update drafts, and aggregate traffic counts.

---

## Visual Style & Color Palette

The interface uses a clean, high-contrast legal palette defined as CSS custom properties in `styles.css`:

| Role | CSS Variable / Value | Usage |
| :--- | :--- | :--- |
| **Primary Brand** | `--primary: #12233f`, `--primary-light: #1e3660`, `--primary-dark: #0a1424` | Sign-in and dashboard header gradient, headings, primary action buttons |
| **Gold Accent** | `--accent: #c59b27`, `--accent-hover: #b0891e` | Add New Case CTA, Demo sign-in CTA, Save Note button, header restore button |
| **App Canvas & Surfaces** | `--bg-app: #f4f6fa`, `--surface: #ffffff`, `--surface-alt: #f8fafc` | Page background, elevated cards, secondary rows |
| **Borders & Text** | `--border: #e2e8f0`, `--text-main: #0f172a`, `--text-muted: #64748b` | Card/form dividers, high-contrast body copy, secondary labels |
| **Today Highlight** | `--today-bg: #fef3c7`, `--today-border: #f59e0b`, `--today-text: #92400e` | Left accent border on today's case cards, "Today" badge, setup/conflict notices |
| **Courtroom & Stage Badges** | `--court-badge-bg: #e0e7ff`, `--court-badge-text: #3730a3`, `--stage-badge-bg: #f1f5f9`, `--stage-badge-text: #334155` | Courtroom hall pills and proceeding stage tags |
| **Hearing Notes Highlight** | `--note-bg: #fefce8`, `--note-border: #fef08a`, `--note-text: #713f12` | Inline court note display box and `Note Added` / `Edit Note` indicators |
| **Schedule Conflict Badge** | `#fff7ed` background, `#fdba74` border, `#9a3412` text | `Possible schedule conflict` badge on cards sharing a hearing date |
| **Semantic Status** | `--success: #10b981`, `--warning: #f59e0b`, `--danger: #ef4444` | Active connection indicator, saved feedback, destructive/error states |
| **Client Update Preview** | `#efeae2` frame, `#e7ffdb` bubble, `#128c7e` Copy button | WhatsApp-inspired message preview inside the Client Update modal |

### Typography & Touch Ergonomics
- **Font Stack:** System UI sans-serif (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`) for fast rendering without external font requests, paired with `ui-monospace` for the diagnostics console.
- **Tap Targets & Shape:** Rounded corners (`6px`, `10px`, `14px`) with soft shadows and `min-height: 44px` on `.btn` controls (`38px` on card footer buttons) for comfortable one-handed mobile use.

---

## Layout & Main Screens

1. **Authentication Gate (`#auth-screen`)**
   - Centered card (`max-width: 440px`) over a soft gradient backdrop (`#edf2f9` $\rightarrow$ `#f4f6fa` $\rightarrow$ `#fef9eb`).
   - Displays a **Supabase Setup Required** notice (`#auth-setup-banner`) and disables sign-in if `config.js` still contains placeholder values.
   - Includes an email/password sign-in form (`#form-login`), inline error banner (`#auth-error`), and a **Demo Account** panel (`#demo-account-box`) with a one-click fill-and-sign-in action.
   - Remains visible—keeping `#app-shell` hidden—until a valid Supabase Auth session is active.

2. **Authenticated Application Shell (`#app-shell`)**
   - Single-column centered container (`max-width: 860px`, `16px` outer padding) composed of:
     - **App Header (`.app-header`):** Brand title/icon, live Supabase storage status badge, signed-in user email pill, **Restore Sample Cases** button, and **Sign Out** button.
     - **Dashboard Controls (`.dashboard-controls`):** Today's schedule summary (`#current-date-heading`, `#schedule-subheading`), **`➕ Add New Case`** toggle, collapsible **`#add-case-panel`** form, and 4 navigation tabs (**Today's Hearings**, **Upcoming Hearings**, **All Cases**, **📊 Traffic**).
     - **Main View (`.case-list-container`):** Switches cleanly between loading state (`#cases-loading`), chronological **Case Cards** (`#case-cards-list`) with expandable inline note editors, tailored **Empty States** (`#empty-state`), and the **Product Traffic & Usage** dashboard (`#traffic-dashboard`).
     - **Storage Diagnostics Drawer (`.diagnostics-drawer`):** Collapsible `<details>` panel at the bottom containing storage test actions and a live event console.

3. **Client Update Draft Modal (`#client-update-modal`)**
   - Full-screen dimmed backdrop (`rgba(10, 20, 36, 0.55)` with subtle blur) centering a `520px` max-width dialog.
   - Contains a WhatsApp-style editable `<textarea>` preview, live `Copied to clipboard ✓` status badge, **Close** button, and **Copy Message** button.

---

## Responsive Behavior

The stylesheet uses a mobile-first layout with three breakpoint enhancements in `styles.css`:

- **Base (`< 540px`):** Single-column stacked header, controls, 1-column Add Case form, 2-column Traffic summary grid (`.traffic-stats-grid`), horizontally scrollable tab bar (`overflow-x: auto`), and stacked daily traffic rows.
- **`@media (min-width: 540px)`:** `.controls-top` aligns the daily schedule heading and **`Add New Case`** button horizontally.
- **`@media (min-width: 600px)`:** `.form-grid` expands to 2 columns (with Proceeding Stage and Initial Note spanning both columns), and `.traffic-daily-row` arranges the date and event count pills on a single horizontal row.
- **`@media (min-width: 640px)`:** `.app-header` places branding on the left and session/storage controls on the right, and `.traffic-stats-grid` expands to a 4-column card row.
