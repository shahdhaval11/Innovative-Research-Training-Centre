"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Award, CalendarDays, Clock, Sparkles } from "lucide-react";
import EventRegisterButton from "@/modules/events/components/EventRegisterButton";
import { formatDay, formatMonth, formatTimeRange } from "@/modules/events/format";

type PublicEvent = {
  id: string;
  type: "Event" | "Workshop";
  title: string;
  startAt: string;
  endAt: string;
  banner: string;
  // Passed to the registration form only; never shown in this section.
  fees: number;
};

// One featured event plus up to two more beside it.
const MAX_ITEMS = 3;

const TICKER = [
  "Registrations open",
  "Live workshops",
  "Hands-on lab skills",
  "Expert mentors",
  "e-Certificate for every participant",
];
const KINETIC_TOP = ["Upcoming Workshops", "Hands-on Labs"];
const KINETIC_BOTTOM = ["Learn · Practise · Get Certified", "Live Now"];

const SHORT_DATE = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

function countdownParts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return [
    { value: pad(Math.floor(s / 86400)), label: "Days" },
    { value: pad(Math.floor((s % 86400) / 3600)), label: "Hours" },
    { value: pad(Math.floor((s % 3600) / 60)), label: "Mins" },
    { value: pad(s % 60), label: "Secs" },
  ];
}

// The banner is shown whole (posters and wide banners alike) over a blurred copy of itself.
function BannerFrame({ src, alt, className }: { src: string; alt: string; className: string }) {
  return (
    <div className={`relative overflow-hidden bg-secondary-900 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] object-contain"
      />
    </div>
  );
}

// A row of huge outlined words drifting behind the panel.
function KineticRow({ words, reverse, className }: { words: string[]; reverse?: boolean; className: string }) {
  const items = [...words, ...words, ...words, ...words];
  return (
    <div aria-hidden className={`pointer-events-none absolute left-0 flex w-max whitespace-nowrap ${className}`}>
      <div
        className={`flex ${reverse ? "animate-marquee-reverse" : "animate-[marquee_40s_linear_infinite]"} motion-reduce:animate-none`}
      >
        {items.map((word, i) => (
          <span
            key={i}
            className="text-outline-faint pr-12 font-heading text-7xl leading-none font-black tracking-tight uppercase sm:text-8xl lg:text-[140px]"
          >
            {word} ✦
          </span>
        ))}
      </div>
    </div>
  );
}

export default function UpcomingWorkshops() {
  const [events, setEvents] = useState<PublicEvent[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [inView, setInView] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    fetch("/api/events")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed"))))
      .then((data) => setEvents(data.events as PublicEvent[]))
      .catch(() => setEvents([]));
  }, []);

  // Countdown clock.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Draw the headline underline once the section scrolls into view.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [events]);

  // Drop anything that has ended since the page loaded.
  const visible = (events ?? []).filter((e) => new Date(e.endAt).getTime() > now).slice(0, MAX_ITEMS);

  // Nothing to show while loading, on error, or when no event is upcoming.
  if (visible.length === 0) return null;

  const [featured, ...others] = visible;
  const started = new Date(featured.startAt).getTime() <= now;
  const target = new Date(started ? featured.endAt : featured.startAt).getTime();
  const countdown = countdownParts(target - now);

  return (
    <section ref={sectionRef} className="section-py">
      <div className="container-app">
        <div className="relative overflow-hidden rounded-[28px] bg-secondary-800 text-white shadow-[0_40px_80px_-40px_rgba(11,27,51,0.6)]">
          {/* Ambient glows */}
          <div
            aria-hidden
            className="animate-float pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-primary-500/25 blur-3xl motion-reduce:animate-none"
          />
          <div
            aria-hidden
            className="animate-float pointer-events-none absolute -right-24 -bottom-32 h-112 w-112 rounded-full bg-accent-500/30 blur-3xl [animation-delay:-3.5s] motion-reduce:animate-none"
          />

          {/* Kinetic outlined lettering */}
          <KineticRow words={KINETIC_TOP} className="top-16" />
          <KineticRow words={KINETIC_BOTTOM} reverse className="bottom-2" />

          {/* Ticker */}
          <div aria-hidden className="relative flex h-11 items-center overflow-hidden bg-primary-600">
            <div className="animate-marquee flex w-max motion-reduce:animate-none">
              {[...TICKER, ...TICKER].map((text, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-3 px-6 text-xs font-extrabold tracking-[0.14em] whitespace-nowrap uppercase"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary-200" />
                  {text}
                </span>
              ))}
            </div>
          </div>

          <div className="relative px-5 py-10 sm:px-10 lg:px-14 lg:py-14">
            {/* Heading */}
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold tracking-wider text-primary-200 uppercase">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-400" />
                  </span>
                  Workshops &amp; Events
                </span>
                <h2 className="mt-4 font-heading text-3xl leading-[1.1] font-black tracking-tight sm:text-4xl lg:text-5xl">
                  Don&apos;t miss our next
                  <br />
                  <span className="relative inline-block">
                    <span className="text-shimmer motion-reduce:animate-none">live workshop.</span>
                    <svg
                      aria-hidden
                      viewBox="0 0 360 22"
                      preserveAspectRatio="none"
                      className="absolute -bottom-3 left-0 h-3 w-full sm:h-4"
                    >
                      <path
                        d="M4 15 C 90 4, 200 4, 356 12"
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray="420"
                        strokeDashoffset={inView ? 0 : 420}
                        className="transition-[stroke-dashoffset] delay-300 duration-[1600ms] ease-out motion-reduce:transition-none"
                      />
                    </svg>
                  </span>
                </h2>
              </div>
              <Link
                href="/workshops-events"
                className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-xl border border-white/25 px-5 text-sm font-bold text-white transition-colors hover:bg-white hover:text-secondary-800 sm:self-auto"
              >
                View all workshops
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className={`mt-10 grid gap-6 lg:mt-12 ${others.length > 0 ? "lg:grid-cols-12" : ""}`}>
              {/* Featured event, wrapped in a slowly turning glow border */}
              <div
                className={`group relative overflow-hidden rounded-3xl p-[2px] transition-transform duration-300 hover:-translate-y-1.5 ${others.length > 0 ? "lg:col-span-7" : ""}`}
              >
                <div
                  aria-hidden
                  className="animate-spin-slow absolute top-1/2 left-1/2 aspect-square w-[300%] -translate-x-1/2 sm:w-[160%] -translate-y-1/2 bg-[conic-gradient(from_0deg,#34d399,#ffffff,#8b6fd6,#0b1b33,#34d399)] opacity-70 motion-reduce:animate-none"
                />
                <div className="relative grid h-full overflow-hidden rounded-[22px] bg-secondary-800 sm:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr]">
                  <div className="relative">
                    <BannerFrame
                      src={featured.banner}
                      alt={featured.title}
                      className="h-64 sm:h-full sm:min-h-[430px]"
                    />
                    <span
                      className={`absolute top-4 left-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-extrabold tracking-[0.12em] text-white shadow-lg ${started ? "bg-rose-600 shadow-rose-600/40" : "bg-primary-600 shadow-primary-600/40"}`}
                    >
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                      </span>
                      {started ? "LIVE NOW" : "UPCOMING"}
                    </span>
                  </div>

                  <div className="flex flex-col p-6 sm:p-7">
                    <span className="self-start rounded-lg bg-primary-400/15 px-2.5 py-1 text-xs font-bold text-primary-300">
                      {featured.type}
                    </span>
                    <h3 className="mt-3.5 font-heading text-xl leading-snug font-extrabold sm:text-2xl">
                      {featured.title}
                    </h3>
                    <div className="mt-4 space-y-2 text-sm text-secondary-200">
                      <p className="flex items-center gap-2.5">
                        <CalendarDays className="h-4 w-4 shrink-0 text-primary-400" />
                        {SHORT_DATE.format(new Date(featured.startAt))} – {SHORT_DATE.format(new Date(featured.endAt))}
                      </p>
                      <p className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0 text-primary-400" />
                        {formatTimeRange(featured.startAt, featured.endAt)}
                      </p>
                    </div>

                    <p className="mt-6 mb-2.5 text-xs font-bold tracking-wider text-rose-300 uppercase">
                      {started ? "Registration closes in" : "Starts in"}
                    </p>
                    <div className="grid grid-cols-4 gap-2.5" role="timer" aria-label={started ? "Time until registration closes" : "Time until it starts"}>
                      {countdown.map((part) => (
                        <div
                          key={part.label}
                          className="rounded-xl border border-white/10 bg-white/[0.07] py-2.5 text-center"
                        >
                          <div className="font-heading text-2xl leading-none font-black tabular-nums sm:text-[28px]">
                            {part.value}
                          </div>
                          <div className="mt-1.5 text-[10px] font-semibold tracking-wider text-secondary-300 uppercase">
                            {part.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-6">
                      <EventRegisterButton
                        eventId={featured.id}
                        eventName={featured.title}
                        eventType={featured.type}
                        fees={featured.fees}
                        className="btn relative overflow-hidden rounded-xl bg-primary-500 px-6 font-extrabold text-secondary-900 shadow-[0_10px_30px_-8px_rgba(16,185,129,0.7)] before:absolute before:inset-y-0 before:left-0 before:w-1/3 before:animate-sheen before:bg-linear-to-r before:from-transparent before:via-white/60 before:to-transparent hover:bg-primary-400 motion-reduce:before:animate-none"
                      />
                      <Link
                        href={`/events/${featured.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-300 hover:text-primary-200"
                      >
                        View detail
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* More events */}
              {others.length > 0 && (
                <div className="flex flex-col gap-4 lg:col-span-5">
                  <p className="text-xs font-bold tracking-[0.12em] text-secondary-300 uppercase">
                    Also open for registration
                  </p>
                  {others.map((event) => (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      className="group/card overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] transition-all duration-300 hover:-translate-y-1 hover:border-primary-400/40 hover:bg-white/[0.09]"
                    >
                      <BannerFrame src={event.banner} alt={event.title} className="h-36" />
                      <div className="flex gap-4 p-4 sm:p-5">
                        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-linear-to-br from-primary-500 to-accent-600">
                          <span className="font-heading text-xl leading-none font-black">
                            {formatDay(event.startAt)}
                          </span>
                          <span className="mt-1 text-[10px] font-bold tracking-wider">
                            {formatMonth(event.startAt)}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-heading text-base leading-snug font-bold">{event.title}</p>
                          <p className="mt-1.5 text-xs text-secondary-300">
                            {event.type} · {formatTimeRange(event.startAt, event.endAt)}
                          </p>
                          <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary-300">
                            View detail
                            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                  <div className="flex items-center gap-3.5 rounded-2xl border border-accent-400/30 bg-accent-500/15 px-4 py-3.5">
                    <Award className="h-6 w-6 shrink-0 text-accent-400" />
                    <p className="text-sm leading-snug text-secondary-100">
                      <strong className="text-white">e-Certificate</strong> emailed to every participant
                      after the workshop.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
