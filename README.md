# BriefReady

BriefReady turns a client's rough project request into an evidence-grounded working brief. It separates what the client explicitly said from ambiguity, missing information, potential contradictions and scope risks.

## Run locally
1. Install Node.js 18 or newer.
2. Clone this repository.
3. Run `npm install`.
4. Set `GEMINI_API_KEY` as a private environment variable (never commit it).
5. Run `npm start` and open `http://localhost:3000`.

Without a key, the app uses its clearly labelled deterministic rule-based fallback.

## Working capabilities
- Paste a request or load the built-in bakery sample.
- Optional context-aware Gemini analysis through a server-side API endpoint (requires a valid `GEMINI_API_KEY` in Railway).
- Evidence-backed extraction of stated and unclear requirements.
- Missing information and client clarification questions.
- Basic rule-based conflict and scope-risk checks; deeper contextual analysis when Gemini is configured.
- Editable project brief, copy, text download and browser print-to-PDF.
- Shareable read-only snapshot link.
- Local browser version history and a clearly labelled local approval/feedback note (not a verified signature).
- Responsive interface, empty-input handling, request length validation, API timeout and basic rate limiting.

## Architecture
The Express server serves the static HTML, CSS and browser JavaScript. The browser sends a request to `POST /api/analyze`. The server calls Gemini 2.5 Flash using the private `GEMINI_API_KEY` environment variable and returns structured JSON. The key is never included in browser code. If the key is absent or the AI endpoint fails, the browser runs a labelled rule-based fallback. `GET /api/health` reports whether the server has a key configured without exposing it.

## Collaboration boundaries
Share links encode a read-only snapshot in the URL; they do not synchronise edits between users. Version history and approval notes are stored in the current browser's localStorage, not a shared database. Approval is a local prototype record, not a verified signature or a multi-user approval workflow. PDF export uses the browser's Print / Save as PDF.

## Testing
Run `npm test` for the lightweight server/security source checks. Manually verify empty input, the sample request, repeat analysis, fallback mode, AI mode with a valid server key, text copy/download, share link, local version restore, print preview and mobile layout. The current production environment has not been configured with `GEMINI_API_KEY`, so production analysis uses the rule-based fallback until a valid private key is added in Railway. Real AI integration requires a valid private key and successful outbound API access. Cross-account collaboration and formal user testing are not included.

## Security
Never put the Gemini key in `app.js`, HTML, GitHub or a public URL. Configure it only in the hosting provider's private service variables. Do not commit `.env`.
