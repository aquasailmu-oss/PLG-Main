import { SCENE_PHOTOS, sceneMarkup } from "@/lib/collection-scenes";
import { SceneSlides } from "./SceneSlides";

/**
 * The picture the door zoom lands on: each scene continues the arch's frame at the end of the zoom
 * (Ocean: glass sky over a gold sun, the boat on the horizon at the centre, paper sea with waves;
 * Island: sand sky with the glass mountain centred). Decorative.
 */
export function CollectionScene({ slug }: { slug: string }) {
  const photos = SCENE_PHOTOS[slug];
  if (photos && photos.length > 1) return <SceneSlides photos={photos} />;
  const photo = photos?.[0];
  if (photo) {
    return (
      <div className="dz-scene" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- the door zoom draws the same file in an overlay */}
        <img src={photo.src} srcSet={`${photo.small} 1200w, ${photo.src} 2400w`} sizes="100vw" alt="" width={2400} height={1277} fetchPriority="high" style={{ objectPosition: photo.pos }} />
      </div>
    );
  }
  const body = sceneMarkup(slug);
  if (!body) return null;
  return (
    <div className="dz-scene" aria-hidden="true">
      <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  );
}
