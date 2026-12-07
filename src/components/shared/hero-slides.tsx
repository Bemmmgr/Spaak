"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type Props = {
  images: { src: string; position?: string }[];
  /** Milliseconds each photo stays */
  interval?: number;
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

// Mood photos that cross-fade on their own. A pause button stops them (WCAG 2.2.2),
// hovering or focusing the controls holds them, and visitors who ask for reduced motion start paused.
const HeroSlides = ({ images, interval = 6000 }: Props) => {
  const t = useTranslations("Home");
  const [current, setCurrent] = useState(0);
  // The visitor's own choice wins; until they make one, reduced motion means paused
  const [choice, setChoice] = useState<boolean | null>(null);
  const [held, setHeld] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
  const playing = choice ?? !reducedMotion;

  useEffect(() => {
    if (!playing || held || images.length < 2) return;
    const timer = window.setInterval(() => setCurrent((index) => (index + 1) % images.length), interval);
    return () => window.clearInterval(timer);
  }, [playing, held, images.length, interval]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("slidesLabel")}
      className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-photo"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {images.map((image, index) => (
        <Image
          key={image.src}
          src={image.src}
          alt=""
          fill
          priority={index === 0}
          sizes="(min-width: 768px) 55vw, 100vw"
          className={cn(
            "object-cover transition-opacity duration-1000 motion-reduce:transition-none",
            index === current ? "opacity-100" : "opacity-0",
          )}
          style={{ objectPosition: image.position ?? "center" }}
        />
      ))}

      {images.length > 1 && (
        <div className="absolute right-4 bottom-4 flex items-center gap-2 rounded-full bg-inverse/70 px-2 py-1.5 text-inverse-foreground backdrop-blur-sm">
          {images.map((image, index) => (
            <button
              key={image.src}
              type="button"
              aria-label={t("slide", { n: index + 1, total: images.length })}
              aria-current={index === current ? "true" : undefined}
              onClick={() => setCurrent(index)}
              className="flex size-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-inverse-foreground"
            >
              <span className={cn("block h-1.5 rounded-full bg-inverse-foreground transition-all", index === current ? "w-5" : "w-1.5 opacity-60")} />
            </button>
          ))}
          <button
            type="button"
            aria-label={playing ? t("pause") : t("play")}
            onClick={() => setChoice(!playing)}
            className="flex size-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-inverse-foreground"
          >
            {playing ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
          </button>
        </div>
      )}
    </section>
  );
};

export default HeroSlides;
