"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Play } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import DnaMotif from "@/components/ui/DnaMotif";
import MediaLightbox from "./MediaLightbox";
import type { GalleryAlbum, GalleryMedia } from "../types";

export default function AlbumDetailPage({
  album,
  media,
}: {
  album: GalleryAlbum;
  media: GalleryMedia[];
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      <section className="relative overflow-hidden bg-linear-to-br from-secondary-800 via-secondary-700 to-secondary-600 py-12 text-white sm:py-14">
        <DnaMotif
          segments={7}
          className="pointer-events-none absolute top-0 -right-8 h-full w-32 text-white opacity-[0.07] sm:w-44"
        />
        <div
          aria-hidden
          className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl"
        />
        <div className="container-app relative">
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Gallery
          </Link>
          <Reveal className="mt-5 max-w-3xl">
            <h1 className="font-heading text-3xl font-extrabold [overflow-wrap:anywhere] sm:text-4xl">
              {album.title}
              <span className="text-primary-400">.</span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-secondary-100 [overflow-wrap:anywhere] sm:text-base">
              {album.description}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section-py">
        <div className="container-app">
          {media.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-secondary-200 p-10 text-center text-sm text-secondary-500">
              Photos and videos for this album will be added soon.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {media.map((item, index) => (
                <Reveal key={item.id} delay={(index % 4) * 80}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(index)}
                    aria-label={`Open ${item.type} ${index + 1} of ${media.length}`}
                    className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-secondary-100 shadow-sm focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:outline-none"
                  >
                    {item.type === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.url}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <>
                        {/* #t=0.1 makes browsers (incl. iOS Safari) show the first frame */}
                        <video
                          src={`${item.url}#t=0.1`}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-secondary-900/20">
                          <span className="rounded-full bg-white/90 p-3 text-primary-700 shadow-lg transition-transform group-hover:scale-110">
                            <Play className="h-6 w-6 fill-current" />
                          </span>
                        </span>
                      </>
                    )}
                  </button>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {openIndex !== null && (
        <MediaLightbox
          media={media}
          index={openIndex}
          title={album.title}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </>
  );
}
