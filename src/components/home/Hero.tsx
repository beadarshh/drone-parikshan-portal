"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import Ticker from "./Ticker";

type Slide = {
  image: string;
  alt: string;
  position: string;
  title: string;
  text: string;
  cta: { label: string; href: string };
};

const slides: Slide[] = [
  {
    image: "/images/hero.jpg",
    alt: "A large drone and clouds against a blue sky",
    position: "object-[center_40%]",
    title: "Book a drone testing site for your next flight",
    text: "Choose a testing site, the date and time, and send one booking request. The site owner approves it and your booking is confirmed.",
    cta: { label: "Find a testing site", href: "/sites" },
  },
  {
    image: "/images/hero-2.jpg",
    alt: "A drone flying in a clear blue sky",
    position: "object-right",
    title: "Select the pads and items you need",
    text: "See each testing site on a map, then pick its pads and runway, and add power, charging, lodging or meals in the same request.",
    cta: { label: "Browse testing sites", href: "/sites" },
  },
  {
    image: "/images/hero-3.jpg",
    alt: "A fixed-wing drone close up against clouds",
    position: "object-right",
    title: "Register your organisation to start booking",
    text: "Create an operator account, add your drones and book your first testing site in a few steps.",
    cta: { label: "Register", href: "/register" },
  },
];

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Full-width image slider with the "latest updates" ticker over its bottom edge.
export default function Hero() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(subscribeMotion, reducedMotion, () => true);
  const playing = !paused && !reduced;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => window.clearInterval(id);
  }, [playing]);

  const go = (n: number) => setIndex((n + slides.length) % slides.length);

  return (
    <section aria-roledescription="carousel" aria-label="Highlights" className="relative w-full overflow-hidden bg-slate-900">
      <h1 className="sr-only">Drone Parikshan Portal: book drone testing sites online</h1>

      <div className="relative h-[28rem] w-full sm:h-[24rem] md:h-[460px]" aria-live={playing ? "off" : "polite"}>
        {slides.map((s, i) => (
          <div
            key={s.title}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            inert={i !== index}
            aria-hidden={i !== index}
            className={`absolute inset-0 transition-opacity duration-700 ${i === index ? "opacity-100" : "opacity-0"}`}
          >
            <Image
              src={s.image}
              alt={s.alt}
              fill
              priority={i === 0}
              sizes="100vw"
              className={`object-cover ${s.position}`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-gov-navy/90 via-gov-navy/55 to-transparent" />
            <div className="relative page-container flex h-full flex-col justify-start px-4 pb-28 pt-8 text-white sm:justify-center sm:pb-24 sm:pt-0">
              <h2 className="max-w-2xl text-2xl font-semibold leading-tight sm:text-3xl md:text-4xl">{s.title}</h2>
              <p className="mt-3 max-w-xl text-base font-normal text-blue-50 sm:mt-4 md:text-lg">{s.text}</p>
              <Link
                href={s.cta.href}
                className="mt-6 inline-block w-fit rounded bg-white px-7 py-3 text-base font-semibold text-gov-navy no-underline transition hover:bg-gray-100"
              >
                {s.cta.label}
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="absolute bottom-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/40 px-3 py-1 text-white backdrop-blur">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={playing ? "Pause slideshow" : "Play slideshow"}
          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/20"
        >
          {playing ? (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <rect x="1" y="1" width="3.5" height="10" />
              <rect x="7.5" y="1" width="3.5" height="10" />
            </svg>
          ) : (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <path d="M2 1l9 5-9 5z" />
            </svg>
          )}
        </button>
        {slides.map((s, i) => (
          <button
            key={s.title}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index}
            className="flex h-6 w-5 items-center justify-center"
          >
            <span className={`block h-2.5 w-2.5 rounded-full border border-white ${i === index ? "bg-accent-soft border-accent-soft" : "bg-transparent"}`} />
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => go(index - 1)}
        aria-label="Previous slide"
        className="absolute left-2 top-[40%] z-20 hidden h-10 w-8 sm:flex -translate-y-1/2 items-center justify-center bg-black/40 text-white hover:bg-black/60"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <path d="M15 4 7 12l8 8" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        aria-label="Next slide"
        className="absolute right-2 top-[40%] z-20 hidden h-10 w-8 sm:flex -translate-y-1/2 items-center justify-center bg-black/40 text-white hover:bg-black/60"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <path d="m9 4 8 8-8 8" />
        </svg>
      </button>

      <Ticker />
    </section>
  );
}
