# BriefReady — Round 2 Notes

## Project purpose
BriefReady helps teams turn unstructured project requests into clearer working briefs by separating explicit wording from missing information and vague language.

## Implemented in this prototype
- Responsive single-page interface.
- Request input and sample request.
- Rule-based detection for platform, deadline, budget, audience, deliverables, features, and responsibilities.
- Evidence wording displayed for detected matches.
- Missing-field prompts and vague-term flags.
- Editable brief, clarification questions, copy, and text download.

## Implementation and limitations
The current build is a static HTML/CSS/vanilla JavaScript prototype. It uses regular expressions and a small curated vague-term dictionary. It has no backend, database, authentication, or connected AI model/API. Pattern matching can miss paraphrases and may classify a phrase imperfectly. A “Confirmed” label means the relevant wording was detected; it is not a claim of client approval or verified truth.

## Suggested next development stage
1. Add context-aware AI analysis with evidence-grounded extraction while retaining a strict distinction between stated facts and assumptions.
2. Add conflict, dependency, and scope analysis.
3. Add a shareable client approval workflow, version history, and PDF export.

## Quality checks
Open `index.html` in a modern browser. Try the sample request, edit the input, analyse again, edit the generated brief, then test copy and text download. No network connection is needed for the core prototype.