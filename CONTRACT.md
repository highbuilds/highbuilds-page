# CONTRACT.md: landing de highbuilds.com

Encargo completo: `prompt-landing.md`. Este contrato reparte ese encargo entre la base y tres módulos y fija lo que comparten. Si algo de aquí choca con `prompt-landing.md`, se para y se pregunta a la sesión orquestadora.

Idioma: textos visibles en español; código, nombres de archivo y comentarios en inglés.
Stack: Astro (estático), pnpm (vía `corepack pnpm` si `pnpm` no está en el PATH), CSS propio. Dependencias permitidas: `astro` y `gsap`. Ninguna más sin pasar por la orquestadora.

## 1. Modelo de datos

No hay base de datos ni backend. Los datos son archivos TypeScript de solo lectura, todos de la base.

### `src/data/pricing.ts`: única fuente de precios

```ts
export type Price =
  | { kind: 'monthly'; amount: number }        // $89.900 / mes
  | { kind: 'per-unit-monthly'; amount: number; unit: string } // $119.900 por caja / mes
  | { kind: 'one-time'; amount: number }       // $490.000 pago único
  | { kind: 'hourly'; amount: number }         // $180.000 / hora
  | { kind: 'from-monthly'; amount: number }   // desde $1.500.000 / mes
  | { kind: 'custom' };                        // A convenir

export type HighbosModuleId = 'crm' | 'quotes' | 'work-orders' | 'inventory' | 'e-invoicing' | 'finance';

export interface HighbosModule { id: HighbosModuleId; name: string; summary: string }
export interface HighbosPlan {
  id: 'basico' | 'esencial' | 'startup' | 'empresa' | 'personalizado';
  name: string;
  price: Price;
  users: number | null;            // null = a medida
  invoicesPerMonth: number | null; // null = a medida
  modules: HighbosModuleId[];
  recommended: boolean;
}

export const highbosModules: HighbosModule[];
export const highbosPlans: HighbosPlan[];      // en orden de la tabla
export const highbosOverageNote: string;       // "Si llegas al tope, no te bloqueamos: …"
export const highpos: { name: 'HighPOS'; price: Price };
export const advisory: { id: 'diagnostico' | 'consultoria' | 'acompanamiento'; name: string; summary: string; price: Price }[];
```

Precios: los de la tabla de `prompt-landing.md`, sin cambios.

Módulos por plan (**decisión mía, provisional**; el encargo no dice cuáles):

| Plan | Módulos | Usuarios | Facturas/mes |
|---|---|---|---|
| Básico | CRM, cotizaciones, facturación electrónica | 3 | 100 |
| Esencial | + órdenes de trabajo, inventario | 5 | 300 |
| Startup (recomendado) | todos (+ finanzas: cartera, gastos, caja) | 10 | 1.000 |
| Empresa | todos | 20 | 2.000 |
| Personalizado | todos, a medida | a medida | a medida |

La facturación electrónica DIAN va en todos los planes.

### `src/lib/format.ts`: única forma de pintar un precio

```ts
export function formatCOP(amount: number): string;       // 89900 -> "$89.900"
export function formatPrice(p: Price): string;           // "$89.900 / mes", "A convenir", "desde $1.500.000 / mes", "$490.000 pago único", "$180.000 / hora", "$119.900 por caja / mes"
export function highbosFromPrice(): Price;               // el plan mensual más barato -> { kind: 'monthly', amount: 89900 }
```

### `src/data/clients.ts`

```ts
export interface Client { name: string; logo?: string } // logo: ruta bajo /public, p. ej. '/logos/javela.svg'
export const clients: Client[]; // Javela Hermanos, Le Morita, RAC Ingeniería, Glassitas, SoPhIC, CaDS
```

### `src/data/site.ts`

```ts
export const navLinks: { label: string; href: string }[];
// Inicio '/', HighBOS '/highbos', HighPOS '/highpos', Asesoría '/asesoria', Servicios '/servicios', Nosotros '/nosotros'
export const legalLinks: { label: string; href: string }[]; // Términos '/terminos', Datos personales '/datos-personales' (las rutas existen, con marcador)
export const cta: {
  team:   { label: 'Hablar con el equipo'; href: '/#contacto' };
  demo:   { label: 'Solicitar demo →';     href: '/?intent=demo#contacto' };
  call:   { label: 'Agenda una llamada';   href: '/?intent=llamada#contacto' };
};
```

`intent` en la URL: el formulario de cierre (m3) lo lee al cargar y preselecciona «qué necesitas». Valores: `demo`, `llamada`. Si no viene o es otro, no preselecciona nada.

## 2. Módulos y archivos

Un archivo tiene un solo dueño. La base crea **stubs** de los archivos de cada módulo para que `index.astro` compile desde el primer commit; tras el commit de la base, cada stub pasa a ser del módulo que lo lista.

### Base (orquestadora)

- `package.json`, `pnpm-lock.yaml`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`
- `src/layouts/BaseLayout.astro`: `<head>` (fuentes Fontshare en dos `<link>`, favicon, meta), `global.css`, `<Nav>`, `<slot/>`, `<Footer>`. Props: `{ title: string; description?: string; navStart?: 'tab' | 'pill' }` (por defecto `'pill'`; la home pasa `'tab'`).
- `src/styles/tokens.css`, `src/styles/global.css`: tokens, reset, tipografía base, `.visually-hidden`, `em, i { font-style: normal }`.
- `src/components/ui/`: `Button.astro`, `Container.astro`, `SectionHeading.astro`, `Logo.astro`, `PagePlaceholder.astro`
- `src/data/*`, `src/lib/format.ts`
- `src/pages/index.astro` (compone las secciones), `src/pages/{highbos,highpos,asesoria,servicios,nosotros,terminos,datos-personales}.astro`
- `public/favicon.svg`, `public/images/` (copias de `referencias/`: `hero-hand-phone.webp`, `character.webp`, `logo-icon.svg`)

### m1: nav, hero, transición y tarjeta «Software a tu medida» (secciones 1 y 2)

- `src/components/nav/**` (incluye `Nav.astro`, que importa el layout)
- `src/components/hero/**` (incluye `Hero.astro`, que importa `index.astro`)
- Puede añadir imágenes procesadas en `public/images/hero/**` (p. ej. un recorte si el alfa no es real).

### m2: secciones de producto (3 a 7)

- `src/components/sections/product/**`: `Pains.astro` (3), `Products.astro` (4), `Connected.astro` (5), `Sectors.astro` (6), `Plans.astro` (7), y lo que necesiten (maquetas HTML/CSS de HighBOS y HighPOS, subcomponentes).

### m3: secciones del estudio, cierre y footer (8 a 13)

- `src/components/sections/studio/**`: `Services.astro` (8), `Advisory.astro` (9), `Process.astro` (10), `Faq.astro` (11), `Closing.astro` (12, con el formulario)
- `src/components/footer/**` (incluye `Footer.astro`, que importa el layout)

Nadie fuera de la base edita `src/data`, `src/lib`, `src/styles`, `src/components/ui`, `src/layouts`, `src/pages` ni `package.json`. Si se necesita un cambio ahí (un token, un precio, una prop de `Button`), se pide a la orquestadora.

## 3. Contratos entre módulos

### Composición de `index.astro` (base)

```astro
<BaseLayout title="HighBuilds · Software, IA y automatización" navStart="tab">
  <Hero />          <!-- m1: secciones 1 y 2 -->
  <Pains />         <!-- m2 -->
  <Products />
  <Connected />
  <Sectors />
  <Plans />
  <Services />      <!-- m3 -->
  <Advisory />
  <Process />
  <Faq />
  <Closing />
</BaseLayout>     <!-- Footer (m3) lo pone el layout -->
```

Ningún componente de sección recibe props: sus datos los importa de `src/data`.

### Cada sección

- Es un único `<section id="…" class="section section--<fondo>">` raíz, con `aria-labelledby` apuntando a su `<h2>`. Solo hay un `<h1>`: el titular del hero.
- Usa `Container` para el ancho y `SectionHeading` para el encabezado, salvo que su diseño pida otra cosa.
- Estilos con `<style>` de Astro (con ámbito). Nada de estilos globales fuera de la base. Ningún componente toca `body`, `html` ni otra sección.
- Fondo e id según esta tabla, para que el ritmo de la página no choque en las fronteras entre módulos:

| # | Componente | `id` | Fondo (`section--…`) |
|---|---|---|---|
| 1–2 | Hero (m1) | `inicio` / `software` | marco tinta + panel lavanda |
| 3 | Pains | `te-suena` | `paper` |
| 4 | Products | `productos` | `cream` |
| 5 | Connected | `conectado` | `ink` |
| 6 | Sectors | `sectores` | `paper` |
| 7 | Plans | `planes` | `cream` |
| 8 | Services | `servicios-estudio` | `paper` |
| 9 | Advisory | `asesoria-franja` | `ink` |
| 10 | Process | `como-trabajamos` | `cream` |
| 11 | Faq | `preguntas` | `paper` |
| 12 | Closing | `contacto` | `lavender` |
| 13 | Footer | — | `ink` |

### UI compartida (base)

```ts
// Button.astro
{ href: string; variant?: 'primary' | 'secondary'; tone?: 'light' | 'dark'; size?: 'md' | 'lg'; type?: 'button' | 'submit' }
// tone 'light' = sobre fondos claros (paper, cream, lavender, blanco); 'dark' = sobre ink. Sin href y con type => <button>.
// Container.astro
{ width?: 'default' | 'narrow' | 'wide' }
// SectionHeading.astro
{ id: string; eyebrow?: string; title: string; lede?: string; align?: 'left' | 'center'; tone?: 'light' | 'dark' }  // id va en el <h2>
// Logo.astro
{ wordmark?: boolean; tone?: 'light' | 'dark'; size?: number }
```

### Tokens (`tokens.css`)

`--ink #1F1F1E`, `--paper #E4E4E4`, `--violet #8A6BFF`, `--lavender #B19CF8`, `--cream #ECE7DC`, `--white #FFFFFF`; `--font-display: 'Chillax'`, `--font-body: 'Satoshi'`; escala tipográfica `--step--1 … --step-5` con `clamp()`; espacios `--space-2xs … --space-3xl`; radios `--radius-s/m/l/xl/pill`; `--frame: 12px`; `--section-pad-y`. Breakpoint móvil: `max-width: 720px` (literal en las media queries).

### Nav ↔ hero (dentro de m1)

`Nav.astro` recibe `start: 'tab' | 'pill'`. En `'tab'` arranca colgando del marco del hero y el script de m1 la lleva a píldora con el scroll. En `'pill'` (subpáginas) es píldora fija desde el principio. La nav expone `data-nav-state="tab|pill"` en su raíz para que el hero pueda leerlo; nadie más depende de eso.

## 4. Invariantes

1. Ningún precio se escribe a mano: todo importe visible sale de `pricing.ts` a través de `formatPrice`/`formatCOP`. Una búsqueda de `\$[0-9]` en `src/components` no devuelve nada.
2. Los clientes salen solo de `clients.ts`. Si un cliente tiene `logo`, se pinta el logo en lugar del nombre sin tocar el componente. No hay otros clientes, testimonios ni cifras de resultados en ninguna parte.
3. Sin scroll horizontal a 375, 1280 y 1440 px.
4. Los seis enlaces de la nav, los legales y los tres CTA llevan a rutas o anclas que existen.
5. Con `prefers-reduced-motion: reduce`: no hay scroll fijo; el hero y la tarjeta se muestran como dos secciones seguidas en su estado final; los logos de clientes quedan fijos; no hay animaciones de entrada en ninguna sección.
6. La transición del hero es reversible: al subir vuelve exactamente al estado inicial, sin saltos.
7. La pantalla del celular y la tarjeta son el mismo elemento del DOM.
8. El formulario no hace ninguna petición de red. Al enviar muestra una confirmación en la página.
9. Sin cursivas. HighBuilds, HighBOS y HighPOS siempre escritos así. Tuteo, sin superlativos. El proveedor tecnológico de la DIAN no se nombra.
10. `pnpm build` termina sin errores ni avisos de tipos, y `pnpm dev` levanta sin errores en consola.
11. Dependencias: solo `astro` y `gsap`.

## 5. Clasificación

- **m1: crítico.** No toca datos ni dinero, pero un fallo suyo (salto al invertir el scroll, desalineación de la pantalla, pin roto en un ancho) es difícil de ver en una revisión de diff y solo aparece en el navegador. Es además la pieza central del encargo.
- **m2: mecánico.** Ningún fallo suyo duplica, pierde ni corrompe una operación, porque solo pinta contenido estático y precios que calcula `src/lib/format.ts` (base). No registra nada ni tiene estado.
- **m3: mecánico.** Ningún fallo suyo duplica, pierde ni corrompe una operación, porque el formulario no envía nada a ningún sitio: enviarlo dos veces o perder un envío no registra ni pierde nada. El resto es contenido estático. Cuando el formulario tenga backend, ese trabajo será crítico (fuera de alcance aquí).

## 6. Orden

1. Base (orquestadora), en `main`.
2. m1, m2 y m3 en paralelo, cada uno en su worktree y rama desde `main`.
3. Revisión de cada módulo (Opus, sesión distinta).
4. Fusión a `main`: m1, m2, m3. Pruebas tras cada fusión. Revisión de conjunto.

Puertos de `pnpm dev` para no chocar: m1 `4331`, m2 `4332`, m3 `4333`, orquestadora `4321`.

## 7. Detalle por módulo

### m1

- Hero según `prompt-landing.md` §Sección 1. Medir la pantalla exacta en la imagen de 2000×1125 (aprox. x 822–1127, y 258–888) y comprobar que el alfa es real; si no, recortar a `public/images/hero/`.
- Transición según §Transición y el boceto `referencias/scroll-sketch.png`. Lectura del boceto que fija este contrato:
  - Tarjeta blanca ancha, centrada, bajo la píldora de la nav. El borde inferior tiene un escalón: la parte izquierda (texto, ~55–60 % del ancho) acaba más arriba; la derecha (personaje) baja más.
  - Bajo la parte izquierda, fuera de la tarjeta, sobre el lavanda: tres huecos de clientes.
  - Personaje a la derecha, cortado por el borde inferior; orejas y parte alta de la cabeza por encima del borde superior. La mano con el celular (a la izquierda de la imagen) cae sobre el escalón y lo tapa. Entra subiendo desde abajo al terminar de formarse la tarjeta.
  - La forma con escalón se anima como un solo elemento (sugerencia: caja que interpola del rectángulo de la pantalla al de la tarjeta, más `clip-path: path()` con la misma estructura de comandos, con el escalón a altura 0 al principio).
- Contenido de la tarjeta: «Software a tu medida», una línea de apoyo redactada por m1, `cta.demo` (primary) y `cta.call` (secondary).
- Rotador de clientes: tres huecos visibles, relevo escalonado y continuo, nombre en Chillax tinta o logo si existe, sin caja, fondo ni borde. Con reduced motion, tres fijos.
- Nav: pestaña con esquinas cóncavas que pasa a píldora flotante de forma continua; móvil ≤720 px con botón de menú y panel. Botón `cta.team` a la derecha.
- Móvil: la tarjeta ocupa el ancho, texto arriba y personaje abajo; el escalón puede desaparecer.
- GSAP + ScrollTrigger, con `gsap.matchMedia()` para reduced motion y móvil.

### m2

- §Secciones 3 a 7 de `prompt-landing.md`. Las maquetas de HighBOS y HighPOS en HTML/CSS (no imágenes), con datos de ejemplo genéricos, sin nombres de clientes reales.
- Products: «desde» de HighBOS con `highbosFromPrice()`, de HighPOS con `highpos.price`. Enlaces a `/highbos` y `/highpos`.
- Connected: recorrido cotización → orden de trabajo → factura electrónica → cartera, y los módulos desde `highbosModules`.
- Sectors: cuatro plantillas; la de restaurantes enlaza a `/highpos`.
- Plans: los cinco de `highbosPlans`, con Startup destacado, y `highbosOverageNote`. CTA de cada plan: `cta.demo` (Personalizado: `cta.call`).

### m3

- §Secciones 8 a 13 de `prompt-landing.md`.
- Services: compacta, enlace a `/servicios`.
- Advisory: las tres modalidades de `advisory` con su precio y un botón `cta.call`; enlace a `/asesoria`.
- Process: cuatro fases, por fases y precio fijo.
- Faq: cinco o seis, con las cuatro obligatorias. `<details>/<summary>` nativo.
- Closing: titular, formulario (nombre, empresa, WhatsApp o correo, qué necesitas) con validación nativa, confirmación en la página sin red, lectura de `?intent=` y los dos CTA.
- Footer: `navLinks` + `legalLinks`, logo y «Hecho en Bogotá».

## 8. Fuera de alcance

- Las páginas HighBOS, HighPOS, Asesoría, Servicios, Nosotros, Términos y Datos personales (solo su ruta con marcador).
- Backend del formulario, analítica, despliegue, publicación.
- Logos reales de clientes (solo el mecanismo para añadirlos).
- Video, blog, portafolio, equipo, chat flotante.
- Pruebas automáticas (ningún módulo es crítico por datos; m1 se verifica en el navegador).
