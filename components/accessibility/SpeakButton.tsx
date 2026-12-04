"use client";

import useVoice from "@/hooks/useVoice";
import Button from "@/components/ui/Button";

interface SpeakButtonProps {
  text: string;
  lang?: string;
  label?: string;
}

function SpeakButton({ text, lang = "en-US", label = "Read aloud" }: SpeakButtonProps) {
  // useVoice: a natural Google voice, with the browser's voice as a fallback.
  const { speak, stop, isSpeaking } = useVoice();

  if (!text.trim()) return null;

  function handleClick() {
    if (isSpeaking) {
      stop();
    } else {
      speak(text, lang);
    }
  }

  return (
    <Button variant="ghost" onClick={handleClick} aria-pressed={isSpeaking}>
      {isSpeaking ? "Stop" : label}
    </Button>
  );
}

export default SpeakButton;