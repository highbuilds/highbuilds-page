// @ts-check
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';

/**
 * `pnpm dev` only: answers /api/* with the real Worker code (worker/) and a
 * mock of Workers AI, so Kaleina's chat can be tried locally without spending
 * the free daily quota. See scripts/dev-chat.mjs.
 * @returns {import('astro').AstroIntegration}
 */
function devChat() {
  return {
    name: 'highbuilds-dev-chat',
    hooks: {
      'astro:server:setup': async ({ server, logger }) => {
        const root = fileURLToPath(new URL('.', import.meta.url));
        const { createChatHandler } = await import('./scripts/dev-chat.mjs');
        const chat = await createChatHandler(root);
        logger.info(`/api/chat → ${chat.provider} (reinicia para ver cambios en worker/)`);
        server.middlewares.use(async (req, res, next) => {
          if (!(req.url || '').startsWith('/api/')) return next();
          try {
            await chat.handle(req, res);
          } catch (err) {
            logger.error(`api error: ${err}`);
            if (!res.headersSent) res.writeHead(500);
            res.end();
          }
        });
      },
    },
  };
}

export default defineConfig({
  site: 'https://highbuilds.com',
  integrations: [devChat()],
});
