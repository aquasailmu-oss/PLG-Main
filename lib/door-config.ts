// Door-zoom tuning. Focus points are in the arch SVG's 0 0 180 270 viewBox: where the camera aims.
export const DOOR_FOCUS: Record<string, [number, number]> = {
  ocean: [90, 150], // the horizon, where the boat sits
  island: [89, 172], // the mountain face
};

/** Collections that open through the door. Anything else (Sky: coming soon) only nudges. */
export const isDoorOpen = (slug: string) => slug in DOOR_FOCUS;

export const DOOR_TIMING = {
  fadeOut: 350,
  stepForward: 310,
  zoom: 1400,
  pushAt: 0.85, // share of the zoom after which the route change starts
  overlayFade: 450,
  landFallback: 600,
  reverse: 1100,
  reverseFade: 400,
  stagger: 80,
  contentFade: 600,
  reducedFade: 200,
  nudge: 650,
  toast: 2600,
};

export const SKY_MESSAGE = "Sky opens soon. Ask a planner to be told first.";
