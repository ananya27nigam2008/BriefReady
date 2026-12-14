# BriefReady — Round 2 baseline and current implementation notes

## Round 2 baseline
The Round 2 prototype used static HTML, CSS and vanilla JavaScript with regular-expression extraction and a small vague-term dictionary. It did not have a backend, database or connected AI model. A detected phrase was evidence of wording in the request, not proof of truth or client approval.

## Current Round 3 implementation
- Express server serves the web app and exposes `GET /api/health` and `POST /api/analyze`.
- Optional Gemini 2.5 Flash integration is called server-side using the private `GEMINI_API_KEY` environment variable.
- When AI is not configured or unavailable, the browser clearly labels its deterministic rule-based fallback.
- The fallback extracts common project fields, flags selected contradictory login instructions, broad-scope/short-deadline combinations, vague terms and missing fields.
- Generated brief includes evidence wording, missing information, questions, dependencies and scope-risk notes.
- Share links contain read-only snapshots; they do not synchronise edits.
- Version history and approval notes use this browser's localStorage. Approval notes are not verified signatures or multi-user approvals.
- Copy, text download and browser print-to-PDF are provided.

## Current production limitation
The production Railway environment was checked and did not contain a `GEMINI_API_KEY` variable at the time of the latest audit. Therefore the live site was using rule-based fallback, not live Gemini AI. Add the key privately in Railway Variables and test a real request before describing AI analysis as active.

## Verification status
The public repository and latest Railway deployment were verified. The live homepage and static assets returned HTTP 200. Manual checks of every interaction, successful PDF save, live AI response and the automated test suite have not yet been independently completed.

## Run locally
1. Install Node.js 18 or newer.
2. Clone the repository and run `npm install`.
3. Optionally set `GEMINI_API_KEY` as a private environment variable.
4. Run `npm start` and open `http://localhost:3000`.
5. Run `npm test` for the lightweight source-level checks.

Never commit API keys, `.env` files or secrets to GitHub.
