// Real HighBuilds clients. Add `logo` (a path under /public, e.g. '/logos/javela.svg')
// and the rotator shows the logo instead of the name, with no component change.

export interface Client {
  name: string;
  logo?: string;
}

export const clients: Client[] = [
  { name: 'Javela Hermanos' },
  { name: 'Le Morita' },
  { name: 'RAC Ingeniería' },
  { name: 'Glassitas' },
  { name: 'SoPhIC' },
  { name: 'CaDS' },
];
