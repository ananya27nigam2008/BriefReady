# BriefReady

BriefReady is a lightweight browser-based prototype that turns a rough project request into a structured working brief. It highlights detected details as Confirmed, items not found as Missing, and vague wording that needs clarification.

## Run locally

1. Download or clone this repository.
2. Keep `index.html`, `styles.css`, and `app.js` in the same folder.
3. Open `index.html` in a modern browser.

No installation, backend, database, or API key is required.

## Features

- Paste a project request or load a sample.
- Detect wording about platform, deadline, budget, audience, deliverables, features, and responsibilities.
- Show evidence phrases for detected details.
- Flag selected vague terms for clarification.
- Generate an editable brief and client questions.
- Copy or download the generated brief.

## Technical note

This version uses deterministic JavaScript regular expressions and a curated list of vague terms. It does **not** connect to an AI model or external API. “Confirmed” means a matching phrase was found in the request; it does not mean the client has formally approved the requirement. Human review is necessary.