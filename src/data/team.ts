// The team page (/equipo): one section per member, built like the hero of
// that member's portfolio. Copy taken from each portfolio; add a member here
// when their portfolio's hero is ready.

export interface TeamMember {
  /** Section id on /equipo. */
  slug: string;
  /** The poster's big name, one word per line on phones. */
  name: [string, string];
  fullName: string;
  city: string;
  /** Top right of the poster. */
  title: string;
  /** Line at the bottom of the poster. */
  role: string;
  /** The portfolio the poster opens. */
  portfolio: string;
  /** Portrait, square, under /public. */
  photo: string;
  /** Opening line of the sheet; <em> marks the highlighted words. */
  intro: string;
  cv: { role: string; href: string; facts: { label: string; text: string }[] };
  /** The portfolio's sections, linked from the sheet. */
  sections: { label: string; hash: string }[];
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
    photo: '/media/team/kevin-poster.webp',
    intro:
      'Hola, soy <em>Kevin</em>. Construyo <em>agentes de IA</em> y software de punta a punta, del modelo de datos al despliegue.',
    cv: {
      role: 'CEO y CTO de HighBuilds · Ingeniero de Sistemas',
      href: '/cv/kevin-rodriguez-cv.pdf',
      facts: [
        { label: 'Ahora', text: 'Dirijo HighBuilds SAS, software e IA para empresas' },
        { label: 'Formación', text: 'Ingeniería de Sistemas, grado en dic 2026' },
      ],
    },
    sections: [
      { label: 'Sobre mí', hash: '#sobre-mi' },
      { label: 'Proceso', hash: '#proceso' },
      { label: 'Proyectos', hash: '#proyectos' },
      { label: 'Contacto', hash: '#contacto' },
    ],
  },
];
