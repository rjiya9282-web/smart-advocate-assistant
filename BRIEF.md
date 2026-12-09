# Product Brief: Smart Advocate Assistant

## One-Line Scope
A hyper-minimal web app for independent advocates to manage daily court cases, record quick 2-line hearing notes, and send 1-click automated status updates to clients, eliminating physical diaries and repetitive phone calls.

## User Journey
1. **Morning / Evening Prep:** Advocate opens the app on their phone or laptop and adds upcoming court cases (Case Number, Client Name, Courtroom, Hearing Date, Stage).
2. **In Court:** Advocate views today's cases sorted chronologically by hearing date/courtroom and types a quick 2-line note right after the hearing.
3. **Post-Court Update:** Advocate clicks a single button next to the case to generate and copy a formatted status message to send to the client on WhatsApp.

## Must-Have Features (Core MVP)
1. **Case & Schedule Dashboard:** Add and view cases with Case Number, Client Name, Courtroom Number, Next Hearing Date, and Stage (e.g., Evidence, Argument), sorted chronologically.
2. **Quick Notes Panel:** Attach brief, 2-line notes or orders directly to each case during or right after court.
3. **1-Click Client Update Generator:** A button next to each case that auto-generates a clean status text message template to copy and send via WhatsApp.

## Tech Choice
A simple, responsive web app built with HTML, CSS, and JavaScript using Supabase (or Firebase) for database persistence so cases remain saved across sessions.