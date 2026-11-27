import { parseYouTubeId } from "@/lib/youtube";
import { YouTubeEmbed } from "./YouTubeEmbed";

/** Renders nothing at all without a valid link (build plan 13.13). */
export function WatchSection({ url, title }: { url: string | null; title: string }) {
  const id = parseYouTubeId(url);
  if (!id) return null;
  return (
    <section aria-labelledby="watch-heading" className="on-navy bg-abyss text-cream">
      <div className="mx-auto max-w-[1000px] px-4 section">
        <p className="t-kicker">Film</p>
        <h2 id="watch-heading" className="t-h2">
          Watch
        </h2>
        <div className="mt-6">
          <YouTubeEmbed videoId={id} title={title} />
        </div>
      </div>
    </section>
  );
}
