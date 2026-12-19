// Real HighBuilds clients. Add `logo` and the client strip shows the logo instead of
// the name, with no component change. `src` is a path under /public with a transparent
// background (only its alpha is used: the strip paints it in one color, so a detailed
// logo keeps its shading by turning its tones into alpha, as javela-hermanos.webp does
// from assets/logos/javela-hermanos-color.webp); `ratio` is
// its width / height, so every logo gets a similar visual weight.

export interface Client {
  name: string;
  logo?: { src: string; ratio: number };
}

export const clients: Client[] = [
  { name: 'Javela Hermanos', logo: { src: '/logos/javela-hermanos.webp', ratio: 1.55 } },
  { name: 'Le Morita', logo: { src: '/logos/le-morita.webp', ratio: 1.023 } },
  { name: 'RAC Ingeniería', logo: { src: '/logos/rac-ingenieria.webp', ratio: 1.027 } },
  { name: 'Glassitas', logo: { src: '/logos/glassitas.webp', ratio: 5.172 } },
  { name: 'SoPhIC' },
  { name: 'CaDS' },
];
