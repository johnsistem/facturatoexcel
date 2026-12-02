import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import type { IncomingMessage, ServerResponse } from 'node:http';

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

function localVercelApiPlugin(): Plugin {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use('/api/leer-factura', async (req: IncomingMessage, res: ServerResponse, next) => {
        if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
          return next();
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
          }
          const rawBody = Buffer.concat(chunks).toString('utf8');
          let parsedBody: unknown = undefined;
          if (rawBody.trim().length > 0) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Cuerpo JSON inválido.' }));
              return;
            }
          }

          const vercelReq = Object.assign(req, {
            body: parsedBody,
            query: {},
            cookies: {},
          });

          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(payload: unknown) {
              if (!res.headersSent) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(payload));
              return vercelRes;
            },
            send(payload: unknown) {
              if (typeof payload === 'object' && payload !== null && !Buffer.isBuffer(payload)) {
                return vercelRes.json(payload);
              }
              res.end(payload as string | Buffer);
              return vercelRes;
            },
          });

          const mod = await server.ssrLoadModule('/api/leer-factura.ts');
          await mod.default(vercelReq, vercelRes);
        } catch (err) {
          console.error('[local-vercel-api] Error:', err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'Error interno ejecutando /api/leer-factura en local.' }));
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  server: {
    port: 5173,
  },
  test: {
    environment: 'node',
    globals: true,
  },
});
