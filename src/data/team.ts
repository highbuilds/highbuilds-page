// The team, one section per member built like the hero of that member's
// portfolio (MemberHero.astro). Shown on /equipo and in the Equipo section of
// /nosotros (TeamStack.astro). To add a member: an entry here, a square
// portrait in /public/media/team and their profile in worker/profiles.js
// under the same slug (their chat answers from it, in their voice).

export interface TeamMember {
  /** Section id, and the chat's topic in worker/profiles.js. */
  slug: string;
  /** The poster's big name, one word per line on phones. */
  name: string[];
  fullName: string;
  city?: string;
  /** Pill next to the name. */
  badge?: 'Founder' | 'Cofounder' | 'Socio' | 'Interno' | 'Mascota';
  /** Their post, top right of the poster. */
  title: string;
  /** Line at the bottom of the poster. */
  role: string;
  /** The portfolio the poster opens; without it the poster is not a link. A path or #anchor stays on the site. */
  portfolio?: string;
  /** The poster's hover pill, if not "Visitar portfolio". */
  cta?: string;
  /** Where "Ver proyectos" goes, if not the portfolio's front page. */
  projects?: string;
  /** Portrait, square, under /public. */
  photo: string;
  /** Public address for "write to them". */
  email: string;
  /** CV card in the chat: the PDF under /public (Kaleina answers from its text, worker/profiles.js). */
  cv?: { href: string; role: string; facts: { label: string; text: string }[] };
  /** Kaleina's own section: she speaks about herself, with the site's prompt. */
  self?: boolean;
  /** Not one of the stacked posters: reached from the phone's inbox, shown on the last one. */
  extra?: boolean;
  /** Alt text of the portrait, when it is not a portrait. */
  photoAlt?: string;
  /** Questions offered before the first message. */
  questions: string[];
}

const TEAM_EMAIL = 'equipo@highbuilds.com';

export const team: TeamMember[] = [
  {
    slug: 'kaleina',
    name: ['Kaleina'],
    fullName: 'Kaleina',
    badge: 'Mascota',
    title: 'Agente IA · HighBuilds',
    role: 'Mascota oficial · Asistente IA',
    portfolio: 'https://kaleina.jugo.workers.dev',
    photo: '/media/team/kaleina-poster.webp',
    email: TEAM_EMAIL,
    self: true,
    questions: ['¿Qué haces en HighBuilds?', '¿Eres una IA?', '¿Qué servicios ofrecen?'],
  },
  {
    slug: 'kevin',
    name: ['Kevin', 'Rodríguez'],
    fullName: 'Kevin Rodríguez Riveros',
    city: 'Bogotá, CO',
    badge: 'Founder',
    title: 'CTO · HighBuilds',
    role: 'Ingeniero de sistemas · IA y arneses',
    portfolio: 'https://kevin.highbuilds.com/',
    projects: 'https://kevin.highbuilds.com/#proyectos',
    photo: '/media/team/kevin-poster.webp',
    email: 'kevin@highbuilds.com',
    cv: {
      href: '/cv/kevin-rodriguez-cv.pdf',
      role: 'CTO de HighBuilds · Ingeniero de Sistemas',
      facts: [
        { label: 'Ahora', text: 'CTO de HighBuilds SAS, software e IA para empresas' },
        { label: 'Formación', text: 'Ingeniería de Sistemas, grado en dic 2026' },
      ],
    },
    questions: ['¿Qué haces en HighBuilds?', '¿Qué experiencia tienes?', '¿Qué tecnologías manejas?', '¿Estás disponible para contratar?'],
  },
  {
    slug: 'angel',
    name: ['Ángel', 'Ortiz'],
    fullName: 'Ángel Ortiz',
    badge: 'Cofounder',
    title: 'CEO · HighBuilds',
    role: 'Data Analyst Engineer · Datos y analítica',
    portfolio: 'https://untildead.github.io/Portafolio/',
    photo: '/media/team/angel-poster.webp',
    email: TEAM_EMAIL,
    questions: ['¿Qué haces en HighBuilds?', '¿Qué herramientas manejas?', '¿Dónde veo tu trabajo?', '¿Estás disponible para contratar?'],
  },
  {
    slug: 'christian',
    name: ['Christian', 'Zarate'],
    fullName: 'Christian Zarate',
    badge: 'Socio',
    title: 'CISO · HighBuilds',
    role: 'Cybersecurity Engineer · Seguridad',
    photo: '/media/team/christian-poster.webp',
    email: TEAM_EMAIL,
    questions: ['¿Qué haces en HighBuilds?', '¿Qué herramientas manejas?', '¿En qué te especializas?', '¿Estás disponible para contratar?'],
  },
  {
    slug: 'pablo',
    name: ['Pablo', 'Rincón'],
    fullName: 'Pablo Rincón',
    badge: 'Socio',
    title: 'CFO · HighBuilds',
    role: 'Frontend Developer · Código e interfaz',
    portfolio: 'https://portafolio-pablo.jugo.workers.dev',
    photo: '/media/team/pablo-poster.webp',
    email: TEAM_EMAIL,
    questions: ['¿Qué haces en HighBuilds?', '¿Qué tecnologías manejas?', '¿Dónde veo tu trabajo?', '¿Estás disponible para contratar?'],
  },
  {
    slug: 'sebastian',
    name: ['Sebastián', 'Rico'],
    fullName: 'Sebastián Rico',
    badge: 'Interno',
    title: 'COO · HighBuilds',
    role: 'Marketing Developer · Marketing y desarrollo',
    portfolio: 'https://sebastian.highbuilds.com',
    photo: '/media/team/juan-poster.webp',
    email: TEAM_EMAIL,
    questions: ['¿Qué haces en HighBuilds?', '¿Qué herramientas manejas?', '¿Dónde veo tu trabajo?', '¿Estás disponible para contratar?'],
  },
  {
    slug: 'erick',
    name: ['Erick', 'Montero'],
    fullName: 'Erick Montero',
    title: 'Backend Developer · HighBuilds',
    role: 'Código y bases de datos',
    extra: true,
    portfolio: 'https://github.com/Giiooms',
    photo: '/media/team/erick-poster.webp',
    email: TEAM_EMAIL,
    questions: ['¿Qué haces en HighBuilds?', '¿Qué tecnologías manejas?', '¿Dónde veo tu trabajo?', '¿Estás disponible para contratar?'],
  },
];
