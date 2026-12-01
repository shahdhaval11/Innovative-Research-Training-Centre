"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Images, Search, X } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import DnaMotif from "@/components/ui/DnaMotif";
import { GALLERY_QUERY_MAX_LENGTH } from "../constData";
import Pagination from "./Pagination";
import type { GalleryAlbum } from "../types";

// Page 1 and an empty search are left out so the plain /gallery URL stays canonical.
function galleryHref(page: number, query: string): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/gallery?${search}` : "/gallery";
}

function AlbumCard({ album }: { album: GalleryAlbum }) {
  return (
    <Link
      href={`/gallery/${album.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-transparent hover:shadow-xl"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-secondary-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={album.thumbnail}
          alt={album.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="relative flex flex-1 items-start px-5 pt-4 pb-5">
        <span
          aria-hidden
          className="absolute -top-px left-5 h-1 w-10 rounded-b-full bg-linear-to-r from-primary-500 to-accent-500 transition-all duration-300 group-hover:w-20"
        />
        <h2 className="line-clamp-2 font-heading text-base font-bold text-secondary-800 [overflow-wrap:anywhere] group-hover:text-primary-700">
          {album.title}
        </h2>
      </div>
    </Link>
  );
}

export default function GalleryPage({
  albums,
  query,
  page,
  totalPages,
  total,
  pageSize,
}: {
  albums: GalleryAlbum[]; // the current page, newest first
  query: string; // search in the URL
  page: number;
  totalPages: number;
  total: number; // albums matching the search, across all pages
  pageSize: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [input, setInput] = useState(query);
  // The search this component last put in the URL, and the URL search it last saw.
  const [pushedQuery, setPushedQuery] = useState(query);
  const [seenQuery, setSeenQuery] = useState(query);

  // The URL changed without typing (back/forward button): show that search in the box.
  if (query !== seenQuery) {
    setSeenQuery(query);
    if (query !== pushedQuery) {
      setPushedQuery(query);
      setInput(query);
    }
  }

  // Search shortly after typing stops; a new search starts again from page 1.
  useEffect(() => {
    const next = input.trim();
    if (next === query) return;
    const timer = setTimeout(() => {
      setPushedQuery(next);
      startTransition(() => router.replace(galleryHref(1, next), { scroll: false }));
    }, 350);
    return () => clearTimeout(timer);
  }, [input, query, router]);

  const first = (page - 1) * pageSize + 1;
  const last = first + albums.length - 1;
  const galleryEmpty = total === 0 && !query;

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
        <div className="container-app relative">
          <Reveal className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-widest text-primary-200 uppercase">
              Gallery
            </span>
            <h1 className="mt-4 font-heading text-3xl font-extrabold sm:text-4xl">
              Our Gallery
              <span className="text-primary-400">.</span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-secondary-100 sm:text-base">
              Moments from our training programs, workshops, laboratory sessions and events.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section-py">
        <div className="container-app">
          {galleryEmpty ? (
            <p className="rounded-2xl border border-dashed border-secondary-200 p-10 text-center text-sm text-secondary-500">
              Our gallery will be updated soon.
            </p>
          ) : (
            <>
              <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-secondary-400" />
                  <input
                    type="search"
                    value={input}
                    maxLength={GALLERY_QUERY_MAX_LENGTH}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Search albums…"
                    aria-label="Search albums"
                    className="w-full rounded-full border border-secondary-200 bg-white py-2.5 pr-10 pl-10 text-sm text-secondary-800 outline-none placeholder:text-secondary-400 focus:border-primary-600 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {input && (
                    <button
                      type="button"
                      onClick={() => setInput("")}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-secondary-400 hover:text-secondary-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-secondary-500" aria-live="polite">
                  {total === 0
                    ? "0 albums"
                    : `Showing ${first}–${last} of ${total} ${total === 1 ? "album" : "albums"}`}
                </p>
              </div>

              <div className={clsx("transition-opacity", isPending && "opacity-50")}>
                {albums.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-secondary-200 p-10 text-center text-sm text-secondary-500">
                    <Images className="h-8 w-8 text-secondary-300" />
                    <p>No albums match &ldquo;{query}&rdquo;.</p>
                    <button
                      type="button"
                      onClick={() => setInput("")}
                      className="font-semibold text-primary-700 hover:underline"
                    >
                      Clear search
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {albums.map((album, index) => (
                      <Reveal key={album.id} delay={(index % 4) * 100} className="h-full">
                        <AlbumCard album={album} />
                      </Reveal>
                    ))}
                  </div>
                )}
              </div>

              <Pagination
                page={page}
                totalPages={totalPages}
                hrefFor={(target) => galleryHref(target, query)}
              />
            </>
          )}
        </div>
      </section>
    </>
  );
}
