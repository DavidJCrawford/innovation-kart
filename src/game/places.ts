/** Timing splits along the lap; the last one is the finish. */
export const SPLIT_NAMES = ['Waihanga Ln', 'Research campus', 'Back loop', 'Finish'];

/** Where you are, by distance along the route (m). */
const PLACES: [number, string][] = [
  [0, 'Ruakura Lane'], [300, 'Melody Lane'], [600, 'Innovation Park'], [740, 'Waihanga Lane'], [1015, 'Ruakura Lane'],
  [1300, 'Railway crossing'], [1345, 'Ruakura Lane'], [1465, 'Ruakura campus'], [1700, 'The Oval'], [2060, 'Research tower'], [2300, 'Back loop'],
  [2640, 'The paddocks'], [3050, 'Ruakura Lane'], [3150, 'Railway crossing'], [3200, 'The home straight'],
];
export const placeAt = (d: number) => { let n = PLACES[0][1]; for (const [at, name] of PLACES) if (d >= at) n = name; return n; };
