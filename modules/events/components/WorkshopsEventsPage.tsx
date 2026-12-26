"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  ArrowRight,
  Award,
  CalendarDays,
  CalendarX2,
  Clock,
  FlaskConical,
  Hourglass,
  MessageCircle,
  Users,
} from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import DnaMotif from "@/components/ui/DnaMotif";
import type { EventType } from "@/modules/admin/services/eventService";
import EventRegisterButton from "./EventRegisterButton";
import { formatDay, formatDuration, formatMonth, formatTimeRange } from "../format";

export type ListedEvent = {
  id: string;
  type: EventType;
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  // Passed to the registration form only; never shown on this page.
  fees: number;
  banner: string;
};

type Filter = "All" | EventType;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "All", label: "All" },
  { value: "Workshop", label: "Workshops" },
  { value: "Event", label: "Events" },
];

const HIGHLIGHTS = [
  { icon: FlaskConical, title: "Hands-on learning", text: "Practical sessions on real lab techniques." },
  { icon: Users, title: "Expert mentors", text: "Learn from researchers and industry experts." },
  { icon: Award, title: "e-Certificate", text: "Emailed to every participant afterwards." },
];

const SHORT_DATE = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

function dateRange(startIso: string, endIso: string) {
  const start = SHORT_DATE.format(new Date(startIso));
  const end = SHORT_DATE.format(new Date(endIso));
  return start === end ? start : `${start} – ${end}`;
}

function EventCard({ event, live }: { event: ListedEvent; live: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-transparent hover:shadow-xl">
      {/* Banner: shown whole over a blurred copy, so posters and wide banners both fit. */}
      <div className="relative aspect-16/10 overflow-hidden bg-secondary-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={event.banner}
          alt=""
          aria-hidden
          loading="lazy"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-2xl"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={event.banner}
          alt={event.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold tracking-wide text-primary-700 uppercase shadow-sm">
            {event.type}
          </span>
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-white shadow-lg",
              live ? "bg-rose-600 shadow-rose-600/30" : "bg-primary-600 shadow-primary-600/30",
            )}
          >
            <span className="relative flex h-1.5 w-1.5">
              {live && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />
              )}
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            {live ? "LIVE NOW" : "UPCOMING"}
          </span>
        </div>
      </div>

      <div className="relative flex flex-1 flex-col px-5 pt-12 pb-5">
        {/* Date tile overlapping the banner */}
        <div className="absolute -top-8 left-5 flex h-16 w-16 flex-col items-center justify-center rounded-xl bg-linear-to-br from-primary-500 to-accent-600 text-white shadow-lg ring-4 ring-white">
          <span className="font-heading text-2xl leading-none font-black">{formatDay(event.startAt)}</span>
          <span className="mt-1 text-[10px] font-bold tracking-wider">{formatMonth(event.startAt)}</span>
        </div>

        <h2 className="font-heading text-lg leading-snug font-bold text-secondary-800 [overflow-wrap:anywhere] group-hover:text-primary-700">
          {/* The title link covers the whole card; the Register button sits above it. */}
          <Link href={`/events/${event.id}`} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h2>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-secondary-500">{event.description}</p>

        <ul className="mt-4 mb-5 space-y-2 text-sm text-secondary-600">
          <li className="flex items-center gap-2.5">
            <CalendarDays className="h-4 w-4 shrink-0 text-primary-600" />
            {dateRange(event.startAt, event.endAt)}
          </li>
          <li className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-primary-600" />
            {formatTimeRange(event.startAt, event.endAt)}
          </li>
          <li className="flex items-center gap-2.5">
            <Hourglass className="h-4 w-4 shrink-0 text-primary-600" />
            {formatDuration(event.startAt, event.endAt)}
          </li>
        </ul>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-secondary-100 pt-4">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-700">
            View details
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
          <div className="relative z-10">
            <EventRegisterButton
              eventId={event.id}
              eventName={event.title}
              eventType={event.type}
              fees={event.fees}
              className="btn-primary px-4 py-2.5"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function WorkshopsEventsPage({ events, now }: { events: ListedEvent[]; now: string }) {
  const [filter, setFilter] = useState<Filter>("All");

  const nowMs = new Date(now).getTime();
  const isLive = (event: ListedEvent) => new Date(event.startAt).getTime() <= nowMs;
  const countFor = (value: Filter) =>
    value === "All" ? events.length : events.filter((e) => e.type === value).length;
  const shown = filter === "All" ? events : events.filter((e) => e.type === filter);
  const liveCount = events.filter(isLive).length;

  return (
    <>
      <section className="relative overflow-hidden bg-linear-to-br from-secondary-800 via-secondary-700 to-secondary-600 py-14 text-white sm:py-16">
        <DnaMotif
          segments={7}
          className="pointer-events-none absolute top-0 -right-8 h-full w-32 text-white opacity-[0.07] sm:w-44"
        />
        <div
          aria-hidden
          className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -top-24 right-1/4 h-64 w-64 rounded-full bg-accent-500/25 blur-3xl"
        />
        <div className="container-app relative">
          <Reveal className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-widest text-primary-200 uppercase">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-400" />
              </span>
              Workshops &amp; Events
            </span>
            <h1 className="mt-4 font-heading text-3xl font-extrabold sm:text-4xl lg:text-5xl">
              Upcoming <span className="text-shimmer motion-reduce:animate-none">Workshops &amp; Events</span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-secondary-100 sm:text-base">
              Hands-on workshops, seminars and events to build real research and laboratory skills.
              Pick one, see the details and register in minutes.
            </p>
            {events.length > 0 && (
              <div className="mt-6 flex flex-wrap justify-center gap-2.5 text-xs font-semibold sm:text-sm">
                <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5">
                  {events.length} open for registration
                </span>
                {liveCount > 0 && (
                  <span className="rounded-full border border-rose-300/30 bg-rose-500/20 px-3.5 py-1.5 text-rose-100">
                    {liveCount} live now
                  </span>
                )}
              </div>
            )}
          </Reveal>
        </div>
      </section>

      <section id="upcoming" className="section-py scroll-mt-20 bg-secondary-50/50">
        <div className="container-app">
          {events.length === 0 ? (
            <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-dashed border-secondary-200 bg-white p-10 text-center">
              <CalendarX2 className="h-10 w-10 text-secondary-300" />
              <h2 className="font-heading text-lg font-bold text-secondary-800">
                No upcoming workshops right now
              </h2>
              <p className="text-sm text-secondary-500">
                New workshops and events are added regularly. Contact us to hear about the next one.
              </p>
              <Link href="/contactus" className="btn-primary mt-2">
                <MessageCircle className="h-4 w-4" />
                Contact us
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div role="group" aria-label="Filter by type" className="inline-flex w-fit rounded-full border border-secondary-200 bg-white p-1 shadow-sm">
                  {FILTERS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={filter === value}
                      onClick={() => setFilter(value)}
                      className={clsx(
                        "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                        filter === value
                          ? "bg-secondary-800 text-white"
                          : "text-secondary-600 hover:text-secondary-900",
                      )}
                    >
                      {label}
                      <span
                        className={clsx(
                          "ml-1.5 text-xs",
                          filter === value ? "text-primary-300" : "text-secondary-400",
                        )}
                      >
                        {countFor(value)}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-sm text-secondary-500" aria-live="polite">
                  Showing {shown.length} {shown.length === 1 ? "programme" : "programmes"}, soonest first
                </p>
              </div>

              {shown.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-secondary-200 bg-white p-10 text-center text-sm text-secondary-500">
                  No upcoming {filter === "Workshop" ? "workshops" : "events"} right now.{" "}
                  <button
                    type="button"
                    onClick={() => setFilter("All")}
                    className="font-semibold text-primary-700 hover:underline"
                  >
                    Show all
                  </button>
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((event, index) => (
                    <Reveal key={event.id} delay={(index % 3) * 100} className="h-full">
                      <EventCard event={event} live={isLive(event)} />
                    </Reveal>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Why attend + enquiry */}
          <div className="mt-14 grid gap-6 rounded-3xl bg-white p-6 shadow-soft sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="grid gap-5 sm:grid-cols-3">
              {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-heading text-sm font-bold text-secondary-800">{title}</p>
                    <p className="mt-0.5 text-sm text-secondary-500">{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/contactus" className="btn-outline shrink-0">
              Plan a workshop for your institution
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
