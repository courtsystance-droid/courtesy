"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const FADE_DURATION_MS = 700;
const AUTO_FADE_DELAY_MS = 2400;

export default function IntroSplash({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<"playing" | "fading" | "done">("playing");
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);
  const hasStartedFadeRef = useRef(false);
  const autoFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const notifyComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  const clearTimers = useCallback(() => {
    if (autoFadeTimerRef.current) {
      clearTimeout(autoFadeTimerRef.current);
      autoFadeTimerRef.current = null;
    }
    if (doneTimerRef.current) {
      clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
  }, []);

  const startFadeOut = useCallback(() => {
    if (hasStartedFadeRef.current) return;
    hasStartedFadeRef.current = true;
    clearTimers();
    setPhase("fading");
    notifyComplete();
    doneTimerRef.current = setTimeout(() => {
      setPhase("done");
    }, FADE_DURATION_MS);
  }, [clearTimers, notifyComplete]);

  useEffect(() => {
    // Langsung lewati intro jika perangkat mengaktifkan kurangi animasi
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hasStartedFadeRef.current = true;
      notifyComplete();
      doneTimerRef.current = setTimeout(() => setPhase("done"), 0);
      return clearTimers;
    }

    // Bantu trigger autoplay di browser mobile dan redam warning jika diblokir
    videoRef.current?.play().catch(() => {});

    // Mulai transisi masuk tepat saat logo di video mulai memudar (~2.4 detik)
    autoFadeTimerRef.current = setTimeout(() => {
      startFadeOut();
    }, AUTO_FADE_DELAY_MS);

    return clearTimers;
  }, [clearTimers, notifyComplete, startFadeOut]);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden={phase === "fading"}
      className={`fixed inset-0 z-[100] bg-black flex items-center justify-center transition-opacity duration-700 ease-out ${
        phase === "fading" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        src="/intro.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onEnded={startFadeOut}
        onError={startFadeOut}
        className="w-full h-full max-w-4xl max-h-[85vh] object-contain pointer-events-none"
      />

      <button
        type="button"
        onClick={startFadeOut}
        aria-label="Lewati animasi intro"
        className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 text-[11px] uppercase tracking-widest text-white/70 hover:text-white transition-colors px-3.5 py-1.5 rounded-full border border-white/20 hover:border-white/40 cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}