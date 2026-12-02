/**
 * The three things a user does, in order. A real sequence, so it is an
 * ordered list -- a screen reader announces "list, 3 items" and the order.
 *
 * Shared by the landing page and the home page, so the product is described
 * in the same words in both places.
 */

interface Step {
  title: string;
  body: string;
  icon: "camera" | "translate" | "listen";
}

const steps: Step[] = [
  { title: "Point and shoot", body: "Take a photo, upload one, or paste a screenshot.", icon: "camera" },
  {
    title: "Read and translate",
    body: "The text is pulled out, translated, and the scene is described.",
    icon: "translate",
  },
  {
    title: "Listen or fix",
    body: "Hear any result read aloud, or tap a misread word to correct it.",
    icon: "listen",
  },
];

interface StepIconProps {
  icon: Step["icon"];
}

function StepIcon({ icon }: StepIconProps) {
  // 24px line icons drawn in the text colour, so they follow the theme.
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

  if (icon === "camera") {
    return (
      <svg {...common}>
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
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
  return (
    <svg {...common}>
      <path d="M4 10h3l4-4v12l-4-4H4z" />
      <path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

interface HowItWorksProps {
  className?: string;
}

function HowItWorks({ className = "" }: HowItWorksProps) {
  return (
    <ol className={`grid gap-6 sm:grid-cols-3 ${className}`}>
      {steps.map((step) => (
        <li key={step.title} className="border-t border-line pt-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-wash text-accent">
            <StepIcon icon={step.icon} />
          </span>
          <h3 className="mt-3 text-[15px] font-medium text-ink">{step.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}

export default HowItWorks;
