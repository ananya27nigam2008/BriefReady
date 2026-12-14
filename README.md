# BriefReady

BriefReady helps a team turn an unstructured client request into a reviewable project brief. It keeps stated evidence separate from unknowns and flags possible scope risks.

## Run locally

1. Install Node.js 18 or newer.
2. Clone this repository.
3. In the project folder run `npm install`.
4. Set the environment variable `GEMINI_API_KEY` in your hosting provider or local environment (never commit it).
5. Run `npm start` and open `http://localhost:3000`.

Without a Gemini key, the app uses its labelled rule-based fallback. The key is read only by the server; it is never sent to the browser.

## Working features

- Paste a request or load a sample.
- Server-side Gemini 2.5 Flash analysis when `GEMINI_API_KEY` is configured.
- Rule-based fallback when AI is not configured or unavailable.
- Evidence-backed requirement extraction, missing details and clarification questions.
- Basic heuristic scope-conflict flags and AI-generated dependencies/risks when AI is available.
- Editable brief, copy and text download.
- Browser print-to-PDF export.
- Shareable read-only snapshot link encoded in the URL.
- Local browser version history and local approval/feedback note.
- Responsive interface, empty-input handling and request length validation.

## Architecture

The browser serves static HTML, CSS and JavaScript from the Express server. The browser sends a project request to `POST /api/analyze`. The Express backend calls the Gemini API using the private `GEMINI_API_KEY` environment variable and returns structured JSON. The key is not embedded in client code. If no key is configured, the UI falls back to deterministic rule checks and labels that mode honestly.

## Collaboration limitations

Share links contain a read-only snapshot in the URL; they do not sync edits between users. Version history and approval notes are stored in the current browser's localStorage, not a shared database or legally binding signature. PDF export uses the browser's Print / Save as PDF function. These are lightweight prototype workflows, not multi-user real-time collaboration.

## Testing

Manual checks: empty request; sample request; repeat analysis; edit request; rule-based fallback; text copy/download; share link snapshot; restore local version; print preview; mobile-width layout. The Gemini path requires a valid server-side key and a successful outbound API call. Automated test coverage and cross-account collaboration testing are not included yet.

## Security

Never put the Gemini key in `app.js`, HTML, GitHub, or a public URL. Configure it only as a private server environment variable. Do not commit `.env`.
