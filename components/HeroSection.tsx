"use client";
import Image from "next/image";

import { useEffect, useRef, useState } from "react";
import { ArrowDownRight } from "lucide-react";

const MARQUEE_ITEMS = [
  "Courtesy Stance — CPM 2 Indonesia",
  "Curated Private Garage",
  "Bespoke Livery Studio",
  "Editorial Automotive Cinematography",
  "Clean Fitment Over Noise",
];

const RESET_TRANSFORM =
  "perspective(1000px) rotateY(0deg) rotateX(0deg) translate3d(0, 0, 0)";

export default function HeroSection({
  isRevealed = true,
}: {
  isRevealed?: boolean;
}) {
  const parallaxRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !parallaxRef.current
    ) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      if (!parallaxRef.current) return;
      parallaxRef.current.style.transform = `perspective(1000px) rotateY(${(
        x * 9
      ).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translate3d(${(
        x * 12
      ).toFixed(1)}px, ${(y * 8).toFixed(1)}px, 0)`;
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (parallaxRef.current) {
      parallaxRef.current.style.transform = RESET_TRANSFORM;
    }
  };

  return (
    <section
      id="hero-section"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-svh flex flex-col justify-between pt-28 pb-10 px-6 md:px-12 overflow-hidden bg-obsidian text-silver"
    >
      <h1 className="sr-only">
        COURTESY STANCE — Car Parking Multiplayer 2 Collective
      </h1>

      {/* Background Artwork dari public/hero-bg.jpeg */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none overflow-hidden bg-black"
      >
        <Image
          src="/hero-bg.jpeg"
          alt=""
          fill
          sizes="100vw"
          unoptimized
          loading="eager"
          fetchPriority="high"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
          className={`object-cover object-center contrast-125 transition-all duration-1000 ease-out ${
            isRevealed ? "opacity-50 scale-105" : "opacity-0 scale-115"
          }`}
        />

        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(0,0,0,0.2) 0%, rgba(10,10,12,0.82) 72%, var(--color-obsidian, #0a0a0c) 100%)",
          }}
        />
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-obsidian/90 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-36 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent" />
      </div>

      {/* Top Metadata Tag */}
      <div
        className={`max-w-7xl mx-auto w-full z-10 flex items-center justify-between text-[11px] uppercase tracking-widest-xl text-silver/65 transition-all duration-700 delay-200 ${
          isRevealed ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3"
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-chrome" />
          <span>Car Parking Multiplayer 2 Collective</span>
        </div>
        <span className="hidden sm:inline text-silver/50">
          EST. 2024 • STANCE &amp; CULTURE
        </span>
      </div>

      {/* Logo Chrome dari public/courtsy-logo.jpeg (3 lapis terpisah agar animasi tidak bentrok) */}
      <div className="max-w-5xl mx-auto w-full my-auto z-10 flex flex-col items-center justify-center py-6">
        <div
          className={`w-full max-w-[660px] transition-all duration-1000 ease-out ${
            isRevealed ? "opacity-100 scale-100" : "opacity-0 scale-90"
          }`}
        >
          <div className="emblem-float w-full flex items-center justify-center">
            <div
              ref={parallaxRef}
              style={{ transform: RESET_TRANSFORM }}
              className="w-full select-none flex items-center justify-center will-change-transform transition-transform duration-150 ease-out"
            >
              {logoError ? (
                <span className="font-serif font-extrabold text-5xl sm:text-6xl md:text-7xl tracking-widest text-white text-center">
                  COURTESY
                </span>
              ) : (
                <Image
                  src="/courtsy-logo.jpeg"
                  alt="Courtesy Stance Logo"
                  width={1200}
                  height={600}
                  sizes="(max-width: 768px) 90vw, 720px"
                  unoptimized
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setLogoError(true)}
                  className="w-full h-auto object-contain mix-blend-screen contrast-125 brightness-110 drop-shadow-[0_12px_35px_rgba(255,255,255,0.18)]"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hero Bottom Grid Info & CTA */}
      <div
        className={`max-w-7xl mx-auto w-full z-10 transition-all duration-700 delay-300 ${
          isRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end pt-6 border-t border-white/10">
          <div className="md:col-span-6">
            <p className="text-base md:text-lg text-silver/80 font-light leading-relaxed max-w-xl">
              Ruang apresiasi otomotif virtual. Kami merawat estetika{" "}
              <span className="text-white font-normal">fitment stance</span>,
              presisi livery, dan sinematografi dalam satu kolektif yang santai
              dan berkelas.
            </p>
          </div>
          <div className="md:col-span-6 flex flex-wrap md:justify-end gap-4">
            <a
              href="#showroom"
              className="px-7 py-3.5 rounded-full bg-zinc-200 text-black font-bold text-sm hover:bg-white transition-all flex items-center gap-2.5 shadow-lg"
            >
              <span>Jelajahi Unit</span>
              <ArrowDownRight className="w-4 h-4" />
            </a>
            <a
              href="#services"
              className="px-7 py-3.5 rounded-full border border-white/20 text-silver text-sm font-medium hover:border-white/50 hover:text-white transition-all backdrop-blur-sm"
            >
              Layanan Kreatif
            </a>
          </div>
        </div>

        <div className="w-full overflow-hidden border-y border-white/10 py-3.5 mt-10 bg-white/[0.02] backdrop-blur-sm">
          <div className="animate-marquee flex w-max items-center whitespace-nowrap text-xs uppercase tracking-widest text-silver/60">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                aria-hidden={idx === 1}
                className="flex items-center gap-10 pr-10 shrink-0"
              >
                {MARQUEE_ITEMS.map((text) => (
                  <div key={text} className="flex items-center gap-10 shrink-0">
                    <span>{text}</span>
                    <span className="text-white">✦</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}