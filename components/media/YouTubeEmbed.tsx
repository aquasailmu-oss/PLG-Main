"use client";

import Image from "next/image";
import { useState } from "react";
import { youTubeEmbedUrl, youTubeThumbnailUrl } from "@/lib/youtube";

/**
 * Thumbnail first. The thumbnail is served by our own image optimiser, so the
 * browser makes no request to YouTube until the guest presses play.
 */
export function YouTubeEmbed({ videoId, title }: { videoId: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="video-frame">
      {playing ? (
        <iframe
          src={youTubeEmbedUrl(videoId)}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
          autoFocus
        />
      ) : (
        <button type="button" className="video-facade" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
          <Image src={youTubeThumbnailUrl(videoId)} alt="" fill sizes="(min-width: 1000px) 960px, 100vw" className="object-cover" />
          <span className="video-play" aria-hidden="true" />
          <span className="video-note" aria-hidden="true">
            Plays from YouTube
          </span>
        </button>
      )}
    </div>
  );
}
