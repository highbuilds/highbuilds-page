# Salida a producción: highbuilds.com

Estado al 2026-12-19: todo el trabajo está en la rama `footer-highbuilds` (subida).
`main` es un antecesor directo, así que la unión es un fast-forward sin conflictos.
Nada de esto está publicado todavía: highbuilds.com sigue saliendo del repo viejo
`highbuilds/highbuilds-preview`.

## 1. Antes de publicar (contenido)

Ya resuelto: aviso de cookies, globo de Kaleina, Blog de Nosotros con artículos reales,
portafolios sin enlace a la 404, planes y tablas de HighBOS y HighPOS, razón social y
NIT en Términos, Datos personales y el pie.

Queda por decidir (no bloquea el despliegue):

- [ ] Precios de HighBOS y HighPOS: provisionales en `src/data/pricing.ts`. El reparto de
      módulos por plan sigue a `highbuilds/highbos` (`src/core/tenancy/plans.ts`).
- [ ] Imagen para redes (`public/assets/og-image.jpg`): es la del sitio viejo.
- [ ] Video del celular del hero cayendo por delante de «El día a día» (Ángel).
- [ ] Portafolios de Christian Zarate y Juan Rico (`src/components/sections/about/Team.astro`).

## 2. Unir la rama a `main`

```powershell
git checkout main
git pull
git merge --ff-only footer-highbuilds
git push origin main
```

En este repo, `main` todavía no publica nada; empieza a publicar en el paso 3.

## 3. Cambiar el Worker en Cloudflare (Kevin)

El Worker se llama `highbuilds`, el mismo nombre que `wrangler.jsonc`: sus dominios, su
Durable Object `ChatBudget` (migración `v1`) y sus secretos se conservan.

1. Cloudflare → Workers & Pages → `highbuilds` → Settings → Build.
2. Git repository: desconectar `highbuilds/highbuilds-preview`.
3. Conectar `highbuilds/highbuilds-page`, rama `main`.
4. Build command: `pnpm build` · Deploy command: `npx wrangler deploy`.
5. Lanzar el deploy (unos 3 minutos).

Si algo sale mal: Deployments → versión anterior → Rollback. preview.highbuilds.com y
dev.highbuilds.com no cambian (son otros Workers del repo viejo).

Alternativa sin Git: `pnpm deploy` desde un equipo con sesión de Cloudflare
(`npx wrangler login`). Ojo: el próximo push al `main` del repo viejo volvería a pisarlo
mientras siga conectado.

## 4. Revisión en vivo

- [ ] Las 25 páginas cargan (lista en `/sitemap.xml`).
- [ ] Kaleina responde en `/chat`, en el globo y en el celular de Preguntas (en local no se
      puede probar: no hay `/api/chat` ni credenciales de Workers AI).
- [ ] Redirecciones viejas: `/tyc/` → `/terminos/`, `/proyectos/` → `/nosotros/`,
      `/en/blog/website-cost/` → `/blog/cuanto-cuesta-pagina-web/`, `/en/` → `/`.
- [ ] Una URL que no existe da la 404 propia con estado 404.
- [ ] Formulario de Contáctanos: abre WhatsApp (o el correo) y lleva a `/send/`, la URL de
      conversión de Google Ads.
- [ ] Aviso de cookies aparece una vez y no vuelve tras elegir.
- [ ] Cabeceras de `public/_headers` presentes (nosniff, Referrer-Policy, etc.).
- [ ] Google Search Console: reenviar `https://highbuilds.com/sitemap.xml`.
