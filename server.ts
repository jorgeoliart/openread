import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { getAggregatedArticles } from './server/feeds.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/articles', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === 'true';
      const data = await getAggregatedArticles(forceRefresh);
      res.json(data);
    } catch (error) {
      console.error('[OpenRead API] Failed to aggregate feeds:', error);
      res.status(500).json({
        error: 'Unable to fetch articles from feeds right now.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OpenRead server running at http://localhost:${PORT}`);
    // Pre-warm the 20-minute RSS cache on startup without blocking listen
    void getAggregatedArticles().catch((err) => {
      console.warn('[OpenRead] Initial cache warm-up warning:', err);
    });
  });
}

startServer();
