/**
 * The project's design diagrams, shown at /diagrams.
 *
 * Each entry pairs the CIS 453 original (what we designed, Spring 2026) with
 * the CIS 454 version (what the app actually does now, Fall 2026), so one
 * page, and one QR code on the poster, shows both.
 *
 * The images are static files in public/diagram-images/. The CIS 453 ones are
 * exported from our Visual Paradigm model; the CIS 454 ones are drawn from
 * the code as it is on main.
 */

export interface Diagram {
  /** Used in the URL: /diagrams/<slug> */
  slug: string;
  title: string;
  kind: "Class" | "Activity" | "Sequence" | "Traceability" | "Architecture";
  /** Who drew the CIS 453 original. */
  author?: string;
  summary: string;
  /** What is different in the CIS 454 version, in one or two sentences. */
  changes: string;
  /** CIS 453 image, if there was one. */
  original?: string;
  /** CIS 454 image. */
  current: string;
}

const original = (slug: string) => `/diagram-images/cis453/${slug}.png`;
const current = (slug: string) => `/diagram-images/cis454/${slug}.png`;

export const DIAGRAMS: Diagram[] = [
  {
    slug: "class-diagram",
    title: "Class diagram",
    kind: "Class",
    summary: "Every class with its attributes, methods and relationships.",
    changes:
      "ImageInput became an abstract class with one subclass per input method. OCREngine, TranslationService and CorrectionManager became server routes and modules. TextRegion and ImageTextReplacer are new, for replacing text inside the image. AreaSelector and LanguageDetector were not built.",
    original: original("class-diagram"),
    current: current("class-diagram"),
  },
  {
    slug: "activity-image-input-ocr",
    title: "Image input and OCR",
    kind: "Activity",
    author: "Adriel",
    summary: "From choosing an image to having its text read.",
    changes:
      "Drag and drop was added as an input. OCR and the scene description now run at the same time, and if one fails the other still shows. The Tesseract offline fallback and the preprocessing steps were dropped.",
    original: original("activity-image-input-ocr"),
    current: current("activity-image-input-ocr"),
  },
  {
    slug: "activity-translation-correction",
    title: "Translation and correction",
    kind: "Activity",
    author: "Chad",
    summary: "Translating the text, then fixing one misread word.",
    changes:
      "Built as designed. Translation is now one batched call, the translated photo appears next to the original, and every correction can be undone.",
    original: original("activity-translation-correction"),
    current: current("activity-translation-correction"),
  },
  {
    slug: "activity-area-selection-language",
    title: "Area selection and language",
    kind: "Activity",
    author: "Mark",
    summary: "Choosing part of the image, then confirming its language.",
    changes:
      "Area selection was not built. The detected language is shown, and the app now replaces the text inside the whole image instead.",
    original: original("activity-area-selection-language"),
    current: current("activity-area-selection-language"),
  },
  {
    slug: "sequence-image-capture-ocr",
    title: "Image capture and OCR",
    kind: "Sequence",
    author: "Adriel",
    summary: "The messages between the input, our server and Google Vision.",
    changes:
      "Calls go through our own server routes, so the API keys never reach the browser. The scene description call runs in parallel.",
    original: original("sequence-image-capture-ocr"),
    current: current("sequence-image-capture-ocr"),
  },
  {
    slug: "sequence-translation-correction",
    title: "Translation and correction",
    kind: "Sequence",
    author: "Chad",
    summary: "Translate once, then re-translate only the corrected segment.",
    changes:
      "Follows the design step for step: tap, inline editor, one segment re-translated, merged back. The undo history is an EditRecord list.",
    original: original("sequence-translation-correction"),
    current: current("sequence-translation-correction"),
  },
  {
    slug: "sequence-area-selection-language",
    title: "Area selection and language",
    kind: "Sequence",
    author: "Mark",
    summary: "From a selected area to a language-aware translation.",
    changes:
      "Area selection was not built. The CIS 454 version shows the image-language flow that replaced it: translating each paragraph and writing it back into the photo.",
    original: original("sequence-area-selection-language"),
    current: current("sequence-area-selection-language"),
  },
  {
    slug: "traceability-adriel",
    title: "Traceability: image input and OCR",
    kind: "Traceability",
    author: "Adriel",
    summary: "User requirements to use cases, system requirements and classes.",
    changes: "Each system requirement now points to the code that meets it, coloured by status: built, partly built or not built.",
    original: original("traceability-adriel"),
    current: current("traceability-adriel"),
  },
  {
    slug: "traceability-chad",
    title: "Traceability: translation and correction",
    kind: "Traceability",
    author: "Chad",
    summary: "User requirements to use cases, system requirements and classes.",
    changes: "Each system requirement now points to the code that meets it, coloured by status. All of them are built.",
    original: original("traceability-chad"),
    current: current("traceability-chad"),
  },
  {
    slug: "traceability-mark",
    title: "Traceability: area selection and language",
    kind: "Traceability",
    author: "Mark",
    summary: "User requirements to use cases, system requirements and classes.",
    changes:
      "Most of these are in the backlog. The source language is detected and shown, and whole-image text replacement was built instead of area selection.",
    original: original("traceability-mark"),
    current: current("traceability-mark"),
  },
  {
    slug: "architecture",
    title: "Architecture",
    kind: "Architecture",
    summary: "How the app is split into View, ViewModel and Model, and which outside services it uses.",
    changes: "New in CIS 454: CIS 453 had no deployment architecture. This maps the built app onto the CIS 453 class stereotypes.",
    current: current("architecture"),
  },
];

export function findDiagram(slug: string): Diagram | undefined {
  return DIAGRAMS.find((d) => d.slug === slug);
}
