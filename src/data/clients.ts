// Real HighBuilds clients. Add `logo` and the client strip shows the logo instead of
// the name, with no component change. `src` is a path under /public with a transparent
// background (only its alpha is used: the strip paints it in one color, so a detailed
// logo keeps its shading by turning its tones into alpha, as javela-hermanos.webp does
// from assets/logos/javela-hermanos-color.webp); `ratio` is
// its width / height, so every logo gets a similar visual weight.

export interface Client {
  name: string;
  /** `caption`: the name under the logo, for logos that don't spell it out. */
  logo?: { src: string; ratio: number; caption?: boolean };
}

// Logo files are trimmed to their visible pixels, so each one sits centred.
// Javela's hammer keeps its shading as alpha (tools: tone -> alpha), so in one
// tone it still reads as a hammer, not a blob.
export const clients: Client[] = [
  { name: 'Javela Hermanos', logo: { src: '/logos/javela-hermanos-v2.webp', ratio: 1.435, caption: true } },
  { name: 'Le Morita', logo: { src: '/logos/le-morita-v2.webp', ratio: 1.021 } },
  { name: 'RAC Ingeniería', logo: { src: '/logos/rac-ingenieria-v2.webp', ratio: 1.025 } },
  { name: 'Glassitas', logo: { src: '/logos/glassitas-v2.webp', ratio: 5.158 } },
  { name: 'SoPhIC' },
];
