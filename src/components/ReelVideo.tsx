"use client";

import dynamic from "next/dynamic";
import { forwardRef } from "react";
import { resolveReel, type ReelInput } from "@/lib/reel";
import { youtubeEmbed } from "@/lib/youtube";

// Mux Player is ~100kb — never in the first-paint bundle.
const MuxPlayer = dynamic(() => import("@mux/mux-player-react"), {
  ssr: false,
  loading: () => null,
});

export type ReelSource = ReelInput;

/**
 * One player for the whole site. Source priority (see lib/reel.ts):
 * YouTube link → Mux playback ID → uploaded / hosted file.
 * Always poster-first and lazy, so video is never the LCP element.
 */
const ReelVideo = forwardRef<
  HTMLVideoElement,
  {
    source: ReelSource;
    className?: string;
    autoPlay?: boolean;
    loop?: boolean;
    controls?: boolean;
    muted?: boolean;
    title: string;
  }
>(function ReelVideo(
  { source, className = "", autoPlay = false, loop = true, controls = false, muted = true, title },
  ref
) {
  const reel = resolveReel(source);

  if (reel.kind === "youtube") {
    return (
      <iframe
        src={youtubeEmbed(reel.id)}
        title={title}
        className={className}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        style={{ border: 0, width: "100%", height: "100%" }}
      />
    );
  }

  if (reel.kind === "mux") {
    return (
      <MuxPlayer
        playbackId={reel.playbackId}
        streamType="on-demand"
        poster={reel.poster}
        autoPlay={autoPlay ? "muted" : false}
        loop={loop}
        muted={muted}
        playsInline
        preload="metadata"
        title={title}
        className={className}
        style={{ aspectRatio: "9 / 16", width: "100%", height: "100%" }}
      />
    );
  }

  if (reel.kind === "none") {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 bg-carbon text-center ${className}`}>
        <span className="t-label text-paper/35">NO FOOTAGE YET</span>
        <span className="t-label text-paper/20">ADD IT IN ADMIN → VIDEOS</span>
      </div>
    );
  }

  return (
    <video
      ref={ref}
      className={className}
      poster={reel.poster || undefined}
      autoPlay={autoPlay}
      loop={loop}
      muted={muted}
      controls={controls}
      playsInline
      preload="metadata"
      aria-label={title}
    >
      <source src={reel.src} />
      {source.captions && (
        <track kind="captions" src={source.captions} srcLang="en-AU" label="English (Australia)" default />
      )}
    </video>
  );
});

export default ReelVideo;
