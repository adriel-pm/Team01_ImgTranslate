/**
 * "What it does" -- the four things ImgTranslate gives back for one photo.
 *
 * Every sentence here describes something the app does today (Sprint 12):
 *  - Reads the text   -> Google Cloud Vision OCR, one box per word
 *  - Translates it    -> Google Cloud Translation, eight languages in the picker
 *  - Describes scene  -> Gemini, answered in the language the user picked
 *  - Speaks it aloud  -> browser SpeechSynthesis plus voice-first mode
 * If one of those changes, change this copy too.
 */

type FeatureIconName = "text" | "translate" | "scene" | "speak";

interface Feature {
  title: string;
  body: string;
  icon: FeatureIconName;
}

const features: Feature[] = [
  {
    title: "Reads the text",
    body: "Finds every word in the photo and outlines it, so you can see exactly what was read.",
    icon: "text",
  },
  {
    title: "Translates it",
    body: "Into any of eight languages. English is the default, and you can change it at any time.",
    icon: "translate",
  },
  {
    title: "Describes the scene",
    body: "Names the objects and the setting around the text, in the language you picked.",
    icon: "scene",
  },
  {
    title: "Speaks it aloud",
    body: "Every result has a Listen button. Voice-first mode adds large buttons and full keyboard control.",
    icon: "speak",
  },
];

interface FeatureIconProps {
  icon: FeatureIconName;
}

function FeatureIcon({ icon }: FeatureIconProps) {
  // 24px line icons drawn in the current text colour, so they follow the theme.
  const common = {
    viewBox: "0 0 24 24",
    className: "h-5 w-5",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
  };

  if (icon === "text") {
    // a photo frame with three lines of text inside
    return (
      <svg {...common}>
        <path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3" />
        <path d="M8 10h8M8 13h8M8 16h5" />
      </svg>
    );
  }
  if (icon === "translate") {
    return (
      <svg {...common}>
        <path d="M4 6h8M8 4v2M6 6c0 4 3 7 6 8M10 6c-.5 3-2.5 6-6 8" />
        <path d="M13 20l4-9 4 9M14.5 17h5" />
      </svg>
    );
  }
  if (icon === "scene") {
    // a landscape inside a frame: sun and two hills
    return (
      <svg {...common}>
        <rect x="3.5" y="5" width="17" height="14" rx="2" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="M4 17l5-4 4 3 3-2 4 3" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 10h3l4-4v12l-4-4H4z" />
      <path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

interface FeaturesProps {
  className?: string;
}

function Features({ className = "" }: FeaturesProps) {
  return (
    // gap-px on a line-coloured background draws hairline dividers between cells
    <ul
      className={`grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 ${className}`}
    >
      {features.map((feature) => (
        <li key={feature.title} className="flex gap-4 bg-paper p-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-wash text-accent">
            <FeatureIcon icon={feature.icon} />
          </span>
          <div>
            <h3 className="text-[15px] font-medium text-ink">{feature.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{feature.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default Features;
