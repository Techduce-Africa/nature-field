import type { Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { ApiError, idParam, parse, wrap, type ApiContext } from './http';

const IP_LIMIT = 3;
const IP_WINDOW_MS = 60 * 60 * 1000;

const contactInput = z.strictObject({
  name:    z.string().trim().min(2, 'Enter your name.').max(100),
  email:   z.string().trim().email('Enter a valid email address.').max(254),
  subject: z.string().trim().min(5, 'Subject too short.').max(150),
  message: z.string().trim().min(10, 'Message too short.').max(3000),
  trap:    z.string().max(0), // honeypot — bots fill this; real users never see it
});

export function contactRoutes(router: Router, db: Database, ctx: ApiContext) {
  // Public: submit contact enquiry
  router.post('/contact', wrap(async (req, res) => {
    const body = parse(contactInput, req.body, 'INVALID_INPUT');
    const ip = (req.headers['x-forwarded-for']?.toString().split(',')[0] ?? req.socket?.remoteAddress ?? '').trim().slice(0, 45);
    if (ip) {
      const since = new Date(Date.now() - IP_WINDOW_MS);
      const recent = await db.contactEntry.count({ where: { ipAddress: ip, createdAt: { gte: since } } });
      if (recent >= IP_LIMIT) throw new ApiError(429, 'RATE_LIMITED', 'Too many submissions. Please try again later or reach us directly by phone or email.');
    }
    const { trap: _trap, ...data } = body;
    const userAgent = (req.headers['user-agent'] ?? '').slice(0, 300);
    await db.contactEntry.create({ data: { ...data, ipAddress: ip, userAgent } });
    res.status(201).json({ message: 'Your enquiry has been received. We will be in touch shortly.' });
  }));

  // Admin: list enquiries
  router.get('/admin/enquiries', wrap(async (req, res) => {
    await ctx.staff(req, 'support.manage');
    const statusParam = req.query.status as string | undefined;
    const where = statusParam && ['new', 'read', 'archived'].includes(statusParam)
      ? { status: statusParam as 'new' | 'read' | 'archived' } : undefined;
    const entries = await db.contactEntry.findMany({ where, orderBy: { createdAt: 'desc' }, take: 300 });
    res.json({ entries });
  }));

  // Admin: update status (read/archive)
  router.patch('/admin/enquiries/:id', wrap(async (req, res) => {
    await ctx.staff(req, 'support.manage');
    const id = idParam(req);
    const { status } = parse(z.strictObject({ status: z.enum(['new', 'read', 'archived']) }), req.body, 'INVALID_INPUT');
    const entry = await db.contactEntry.update({ where: { id }, data: { status } });
    res.json({ entry });
  }));
}
