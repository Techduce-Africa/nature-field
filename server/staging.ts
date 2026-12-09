import path from 'node:path';
import express, { type Express } from 'express';

export function serveStagingFrontend(app: Express, dist: string) {
  app.use('/api', (_req, res) => res.status(404).json({ code: 'NOT_FOUND', message: 'Endpoint not found.' }));
  app.use((_req, res, next) => {
    res.set('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use(express.static(dist, { index: false, redirect: false }));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/assets/') || path.extname(req.path) || !req.accepts('html')) {
      return res.sendStatus(404);
    }
    res.sendFile(path.join(dist, 'index.html'), { cacheControl: false, headers: { 'Cache-Control': 'no-cache' } });
  });
}
