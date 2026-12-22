# Chat de Kaleina — Worker de Cloudflare

El mismo Worker que sirve el sitio (`dist/`) atiende la API del chat. Solo las rutas `/api/*`
pasan por el código (`run_worker_first` en `wrangler.jsonc`); el resto sale directo de los
assets, así que un error en el chat no tumba la página.

```
worker/
  index.js      rutas /api/chat y /api/chat/feedback, validación, límite por IP, SSE, logs
  llm.js        proveedores: Workers AI (gratis, activo) o Claude (de pago, apagado)
  budget.js     tope diario de neuronas (Durable Object) para no salir del cupo gratis
  markers.js    convierte [[corte]], [[whatsapp]], [[sug: …]] del modelo en eventos
  knowledge.js  prompt de Kaleina + información de HighBuilds  ← editar aquí
src/js/chat.js  widget autónomo: crea panel, aviso y (fuera de la home) la burbuja
src/css/chat.css
```

## Costo: $0 con Workers AI

`CHAT_PROVIDER` está en `"workers-ai"`: aunque alguien añada una clave de Anthropic, no se usa.

- Workers AI incluye **10.000 neuronas gratis al día** (se reinicia a las 00:00 UTC), en
  cualquier plan. En Workers Paid lo que pase de ahí se cobra ($0,011 por 1.000 neuronas).
- **Tope diario** (`budget.js`, Durable Object `CHAT_BUDGET`): antes de cada respuesta reserva
  el peor caso estimado (prompt completo + 512 tokens de salida) y, al terminar, ajusta con lo
  que se usó. Al llegar a `CHAT_DAILY_NEURONS` (5000) Kaleina deja de llamar a la IA y muestra
  "Por hoy ya atendí todas las conversaciones…" con la tarjeta de WhatsApp. Si el contador
  falla, tampoco llama a la IA.
- La estimación es pesimista (3 caracteres por token, precios oficiales por modelo), así que el
  uso real queda por debajo del tope.
- El cupo gratis es **de toda la cuenta**: si otro Worker (p. ej. una demo) también usa
  Workers AI, baja `CHAT_DAILY_NEURONS`.
- `CHAT_LIMITER`: 8 mensajes por minuto por IP.
- El Durable Object entra en lo incluido del plan Paid (1 petición por mensaje).

**Perfiles del equipo** (`profiles.js`): si la petición trae `topic: 'kevin'`, Kaleina responde
sobre esa persona a partir de su hoja de vida, en vez de usar el prompt del sitio. Lo usan el
celular de `/equipo` y el del portfolio (kevin.highbuilds.com, otro repo), que llama a esta API
desde su dominio: por eso está en `ALLOWED_ORIGINS` y la API responde con cabeceras CORS. Si
cambia el CV, actualiza el PDF en `public/cv/` y el texto en `profiles.js`.

**Modelo** (`WORKERS_AI_MODEL`):

| Modelo | Neuronas por mensaje (aprox.) | Mensajes/día con el tope |
|---|---|---|
| `@cf/zai-org/glm-4.7-flash` (actual) | ~16–30 | ~170–310 |
| `@cf/google/gemma-4-26b-a4b-it` | ~25–40 | ~125–200 |
| `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | ~80–180 | ~30–60 |

GLM y Gemma 4 razonan antes de responder si no se les indica lo contrario; el Worker manda
`chat_template_kwargs: { enable_thinking: false }` y quita cualquier bloque `<think>` que
llegue. Cloudflare retira modelos: `qwen3-30b-a3b-fp8`, el anterior, dejó de responder el
2026-11-20 (error 5028) y el chat cayó hasta cambiarlo. Si vuelve a pasar, elige otro del
catálogo, cambia solo esa variable y añade su precio a `budget.js`. Precios:
https://developers.cloudflare.com/workers-ai/platform/pricing/

Más adelante, para usar Claude (de pago, sin tope): `CHAT_PROVIDER` → `"auto"` y
`npx wrangler secret put ANTHROPIC_API_KEY`.

## Configuración manual (una vez)

1. **Despliegue**: igual que siempre, `npm run build` y luego `npx wrangler deploy`. Si usas
   Workers Builds (Git), no cambia nada. El build debe instalar dependencias (`npm ci`).
   El binding `AI`, el límite por IP y el Durable Object del tope se crean solos al desplegar.
2. **Dominios permitidos**: `ALLOWED_ORIGINS` en `wrangler.jsonc`. El propio origen del
   Worker (`*.workers.dev`, previews) siempre está permitido.
3. **Guardar conversaciones y 👍/👎** (opcional): `npx wrangler kv namespace create CHAT_LOGS`,
   pega el `id` en `kv_namespaces` (descomentado). Se guardan 90 días (una escritura de KV por
   mensaje; revisa lo incluido en tu plan). Si lo activas, menciónalo en `/tyc/`.
4. **Comprobar**: `https://highbuilds.com/api/chat` (GET) debe responder
   `{"ok":true,"provider":"workers-ai"}`.

Los errores del chat quedan en Workers → Logs (`observability` está activado).

## Añadir el chat a una página nueva

En el `<style>` de la página: `/* @inline:src/css/face-float.css */` y
`/* @inline:src/css/chat.css */`; dentro del `<script>(function(){ … })();</script>`:
`/* @inline:src/js/chat.js */`. El idioma sale de `<html lang>`. La conversación sigue
al visitante entre páginas (`sessionStorage`).

## Desarrollo local

- `pnpm dev`: `/api/*` corre el código real de `worker/` dentro de Node con un **mock** de
  Workers AI (respuestas de ejemplo, sin gastar; el tope no aplica). Lo conecta
  `astro.config.mjs` con `scripts/dev-chat.mjs`. Cambios en `worker/` requieren reiniciar.
- `pnpm worker` (= `astro build && wrangler dev`): runtime real con Workers AI (pide
  `npx wrangler login`; gasta del mismo cupo gratis).

## Cómo responde el modelo

Kaleina escribe texto plano con marcadores que `markers.js` convierte en eventos SSE:

| Marcador | Evento | En el widget |
|---|---|---|
| `[[corte]]` | `corte` | cierra la burbuja, "escribiendo…", abre otra |
| `[[whatsapp]]` | `card` | tarjeta a WhatsApp con las preguntas del visitante |
| `[[agenda]]` | `card` | modal de Cal.com en la home; en otras páginas abre cal.com |
| `[[cotizar]]` | `card` | formulario `#contacto` de la home |
| `[[proyectos]]` | `card` | enlace a `/proyectos/` (`/en/projects/`) |
| `[[sug: a \| b \| c]]` | `sug` | chips de respuesta sugerida |

Para añadir una tarjeta: `CARDS` en `markers.js`, `CARD_DEF` + `cardEl()` y `cards` en
`CHAT_COPY` (`chat.js`), y explicarla en `knowledge.js`.
