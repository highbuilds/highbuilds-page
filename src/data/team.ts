// The team page (/equipo): one section per member, built like the hero of
// that member's portfolio. Copy taken from each portfolio; add a member here
// when their portfolio's hero is ready, and their CV to worker/profiles.js
// under the same slug.

export interface TeamMember {
  /** Section id on /equipo. */
  slug: string;
  /** The poster's big name, one word per line on phones. */
  name: [string, string];
  fullName: string;
  city?: string;
  /** Top right of the poster. */
  title: string;
  /** Line at the bottom of the poster. */
  role: string;
  /** The portfolio the poster opens. */
  portfolio: string;
  /** Where "Ver proyectos" goes, if not the portfolio's front page. */
  projects?: string;
  /** Portrait, square, under /public. */
  photo: string;
  /** Public address for "write to them". */
  email: string;
  /** CV in PDF, under /public. Kaleina answers from its text (worker/profiles.js). */
  cv?: string;
  /** Questions offered before the first message. */
  questions: string[];
}

export const team: TeamMember[] = [
  {
    slug: 'kevin',
    name: ['Kevin', 'Rodríguez'],
    fullName: 'Kevin Rodríguez Riveros',
    city: 'Bogotá, CO',
    title: 'CEO y CTO · HighBuilds',
    role: 'Ingeniero de sistemas · IA y arneses',
    portfolio: 'https://kevin.highbuilds.com/',
    projects: 'https://kevin.highbuilds.com/#proyectos',
    photo: '/media/team/kevin-poster.webp',
    email: 'kevin@highbuilds.com',
    cv: '/cv/kevin-rodriguez-cv.pdf',
    questions: ['¿Qué hace en HighBuilds?', '¿Qué experiencia tiene?', '¿Qué tecnologías maneja?'],
  },
  {
    slug: 'angel',
    name: ['Ángel', 'Ortiz'],
    fullName: 'Ángel Ortiz',
    title: 'Cofounder · HighBuilds',
    role: 'Data Analyst Engineer · Datos y analítica',
    portfolio: 'https://untildead.github.io/Portafolio/',
    photo: '/media/team/angel-poster.webp',
    email: 'equipo@highbuilds.com',
    questions: ['¿Qué hace en HighBuilds?', '¿Qué herramientas maneja?', '¿Dónde veo su trabajo?'],
  },
];
