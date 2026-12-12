// Activities the owner withdrew. Their rows stay in the database, so one returns by removing it here.
// The Mauritian Street Food Experience was part of the city tour, so it goes with it.
export const WITHDRAWN_ITEMS = ["guided-city-tour-port-louis", "alexander-waterfall"];
export const isWithdrawn = (slug: string) => WITHDRAWN_ITEMS.includes(slug);
