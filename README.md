# ImgTranslate

**Read anything you can point a camera at.** ImgTranslate pulls the text out of a photo, translates it, describes the rest of the scene, and reads all of it aloud. It was designed from the start for blind and low-vision users, not as a translator with accessibility added at the end.

**Live app:** https://team01-img-translate.vercel.app (choose "Continue as guest" to try it without an account)

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue?logo=typescript)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore%20%7C%20Storage-orange?logo=firebase)
![Status](https://img.shields.io/badge/status-course%20release%20complete-brightgreen)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Contents
- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Status](#status)
- [Why this project exists](#why-this-project-exists)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Academic context](#academic-context)
- [Engineering process](#engineering-process)
- [Team](#team)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [AI use](#ai-use)
- [License](#license)

## What it does

1. **Give it an image** by camera, file upload, or pasting a screenshot. Every input method goes through the same checks: it must be an image, and under 10 MB.
2. **Auto mode** runs two things at once: Google Cloud Vision finds every word and where it is on the photo, and Gemini describes the scene. If one fails, the other result still shows. Text-only and objects-only modes are one toggle away.
3. **Translation** into the language you pick (English by default), shown side by side with the original.
4. **Read aloud** in the right voice for the language, using the browser's own speech engine.
5. **Tap-to-correct:** OCR makes mistakes. Tap a misread word on the photo, fix it, and only that one segment is re-translated. Undo puts it back.
6. **Translated image:** next to the original photo, a copy with the original text erased and the translation written in its place (each speech bubble or sign line, in the original colour and size). Download it or open it full size.

You can also drag an image file onto the page. Read-aloud uses natural Google voices, with the browser's voice as a fallback.

Keyboard: **Space** extracts, **R** reads the result again, **Escape** stops speech. Screen readers hear each change ("Processing image", "Results ready") through a live region.

## Screenshots

| Landing | Translate: original and translated image |
|---|---|
| ![Landing](docs/screenshots/landing.png) | ![Translate results](docs/screenshots/translate.png) |

| Tap-to-correct | Settings (voice-first mode) |
|---|---|
| ![Tap-to-correct](docs/screenshots/correct.png) | ![Settings](docs/screenshots/settings.png) |

## Status

Course release, December 2026. This table is what is on `main`, not what is planned.

| Feature | Status |
|---|---|
| Sign-in: email and password, Google, guest; password reset; protected pages | Done |
| Firestore user profiles and security rules | Done |
| Image input: upload, camera (with fallback), clipboard paste, shared validation | Done |
| Image storage in Firebase, auto-delete after 7 days by default | Done |
| OCR with word bounding boxes and low-confidence flags (Google Cloud Vision) | Done |
| Scene description (Gemini), Auto / Text only / Objects only modes | Done |
| Translation with language picker (Google Cloud Translation) | Done |
| Read aloud, voice-first mode, keyboard shortcuts, live announcements | Done |
| Tap-to-correct with single-segment re-translation and undo | Done |
| Translated copy of the image (text erased and replaced) | Done |
| Drag-and-drop input, natural voices | Done |
| Unit, component and accessibility tests in CI | Done |
| Area selection and language auto-detection | Not built (backlog) |
| Saved translation history | Not built (the History page is a placeholder) |
| Installable / offline (PWA) | Not built (backlog) |

Known limitation: if a corrected word appears more than once in the text, only its first occurrence is replaced in the full text.

## Why this project exists

Most translation apps treat accessibility as an afterthought. ImgTranslate's voice-first mode (read-aloud for every result, a simplified interface, full keyboard control) was a requirement from the original CIS 453 design. The scene description exists to give a blind or low-vision user the context a sighted user gets for free by looking.

## Tech stack

- **Frontend:** Next.js 14 (App Router), TypeScript (strict), Tailwind CSS
- **Backend:** Firebase Authentication, Firestore, Storage; Next.js API routes for every Google call
- **APIs:** Google Cloud Vision (OCR), Google Cloud Translation, Gemini (scene description), Web Speech API (read-aloud)
- **Testing:** Vitest, React Testing Library, axe-core
- **Deployment:** Vercel; GitHub Actions CI
- **Project management:** Jira (Scrum), 12 one-week sprints

## Architecture

The code follows the MVVM split from the CIS 453 class diagram:

```
lib/         Model: types, Firebase calls, business logic. No JSX.
hooks/       ViewModel: React state that calls lib/.
components/  View: JSX only. Never calls Firebase or Google directly.
app/         Routes. app/(authed)/ holds every signed-in page; app/api/ holds the server routes.
```

The browser never sees a Google API key. It calls our own routes (`/api/ocr`, `/api/translate`, `/api/identify`), and only the server holds the keys. The OCR route only accepts images from our own Firebase Storage bucket.

The `ImageInput` class from the CIS 453 design is an abstract class in `lib/imageInput.ts`, with one subclass per input method (`FileImageInput`, `CameraImageInput`, `ClipboardImageInput`). They share one validation path.

## Design diagrams

Every CIS 453 design diagram next to its CIS 454 as-built version: **https://team01-img-translate.vercel.app/diagrams**. The CIS 454 versions are drawn from Mermaid sources in `docs/diagrams/`, so they can be edited as text and re-rendered with `npx @mermaid-js/mermaid-cli -i file.mmd -o file.png -c cfg.json -b white -s 2`.

## Academic context

A two-semester project at Syracuse University, Team TM01:

- **CIS 453, Software Engineering I (Spring 2026):** requirements and design. Use cases, activity diagrams, CRC cards, class and sequence diagrams in Visual Paradigm, and traceability from user requirements to classes.
- **CIS 454, Software Engineering II (Fall 2026):** the design built in 12 one-week Scrum sprints, tracked in Jira.

## Engineering process

- **Scrum:** one-week sprints in Jira, with a rotating Scrum Master and a sprint report each sprint.
- **CI:** every pull request must pass type-checking, linting, tests and a production build before it can merge. Vercel builds a preview for every pull request.
- **Kickoff pattern:** each sprint starts with one shared pull request that adds the types, the service and empty placeholder components. Then each person replaces one placeholder, so four people work in parallel without editing the same file.

## Team

- **Adriel Pacheco:** team lead, architecture, tap-to-correct
- **Chad Saunders:** file upload, OCR and scene description displays
- **Mark Vu:** camera capture, OCR bounding boxes, text-to-speech, tests
- **Andy Kocak:** guest sign-in, clipboard paste, the translate page pipeline, keyboard shortcuts

## Getting started

```bash
git clone https://github.com/adriel-pm/Team01_ImgTranslate.git
cd Team01_ImgTranslate
npm install
cp .env.example .env.local   # fill in the Firebase config and the two server keys
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript, strict |
| `npm run lint` | ESLint |
| `npm run test` | Vitest |
| `npm run build` | Production build |

Server-only variables: `GOOGLE_CLOUD_API_KEY` (Vision, Translation and Text-to-Speech), `GEMINI_API_KEY`, and optionally `GEMINI_MODEL` (defaults to `gemini-flash-latest`). Never give them a `NEXT_PUBLIC_` prefix.

## Project structure

```
app/          Routes and server API routes
components/   View layer: input, output, correction, accessibility, layout, ui
hooks/        ViewModel layer
lib/          Model layer: types, services, the ImageInput classes
test/         Test setup and the accessibility test
docs/         Component notes, setup notes, screenshots
artifacts/    Per-sprint evidence for course grading
```

## AI use

We used Claude (Anthropic) throughout the project to draft code, tests and documentation. Every member reviewed, ran and committed the code credited to them. See [AI_USAGE.md](AI_USAGE.md) for what AI did and what the team did.

## License

MIT. See [LICENSE](LICENSE).
