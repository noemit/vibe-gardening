"use client";

import { AMBIENT_AUDIO_URL } from "@/lib/constants";
import { useEffect, useRef } from "react";

/**
 * Looped nature soundscape. Loads only after the first pointer interaction so we
 * avoid fetching ~24MB until the user opts in implicitly, and to satisfy autoplay policies.
 */
export function AmbientAudio() {
  const startedRef = useRef(false);

  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.volume = 0.22;
    audio.preload = "none";

    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      audio.src = AMBIENT_AUDIO_URL;
      void audio.play().catch(() => {});
    };

    window.addEventListener("pointerdown", start, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", start);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);

  return null;
}
