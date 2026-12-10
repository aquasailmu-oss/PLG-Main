import { sceneMarkup } from "@/lib/collection-scenes";

/**
 * The picture the door zoom lands on: each scene continues the arch's frame at the end of the zoom
 * (Ocean: glass sky over a gold sun, the boat on the horizon at the centre, paper sea with waves;
 * Island: sand sky with the glass mountain centred). Decorative.
 */
export function CollectionScene({ slug }: { slug: string }) {
  const body = sceneMarkup(slug);
  if (!body) return null;
  return (
    <div className="dz-scene" aria-hidden="true">
      <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  );
}
