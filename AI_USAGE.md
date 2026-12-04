# AI usage disclosure

We used Claude (Anthropic) during Sprint 1 to help scaffold the Next.js project, draft boilerplate configuration, and write the initial pass of code comments explaining design decisions.

**What AI helped with:**
- Initial project scaffolding (Next.js config, Tailwind tokens, ESLint/Prettier setup, CI workflow)
- First-draft implementations of the auth service layer and shared UI components
- Comment drafting explaining the "why" behind decisions already made by the team (e.g., pop-up vs. redirect for Google sign-in, guest-session trade-offs)
- Drafting this Sprint 1 setup documentation and the Jira process checklist

**What the team did:**
- All product decisions (auth methods, guest mode behavior, accessibility requirements, design tokens) were made by the team before any code was written — see `CHAT_HANDOFF.md` and `SPRINT_PLAN.md` in the project history
- Every file was reviewed, and in several cases modified, by the person who owns that story before merging
- Task division, Jira setup, and sprint process follow the course's grading rubrics, applied by the team
- Testing (manual verification against acceptance criteria, on real devices) was done by hand, not by AI

**Why we're noting this here:** the codebase moves faster than a from-scratch first sprint normally would, and we'd rather be upfront about why than have it look unexplained. If your course has a specific AI-use policy for CIS 454, check with the instructor about disclosure format — this file is a starting point, not a substitute for whatever the syllabus requires.

## Sprints 2–12 and final submission

After Sprint 1 we kept using Claude for the rest of the project. It drafted:
- the per-sprint coding guides, including the full files for each story;
- the unit tests for FileUpload, ObjectDescription, ClipboardPaste and LiveAnnouncer;
- the `ImageInput` class hierarchy (abstract class and three subclasses) and its tests;
- the dark theme, landing page and navigation changes (PR #45) and the Gemini model fix;
- the translated-image feature, drag-and-drop, the natural-voice route, the diagrams pages and the CIS 454 versions of our diagrams;
- the first draft of the final report and the presentation notes.

What the team did: the product decisions, the sprint planning and the Jira work were ours. Each member ran the tests, read the code credited to them, tested it in the app, and committed it from their own account after review. The decision to add the `ImageInput` classes came from comparing our code with the CIS 453 CRC cards. The hours, sprint data and screenshots in the report are from our own Jira and GitHub.
