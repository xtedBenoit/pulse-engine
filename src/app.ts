import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import paymentRoutes from './modules/payments/payment.routes.js';
import stockRoutes from './modules/stock/stock.routes.js';
import eventRoutes from './modules/events/event.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import { errorHandler } from './middleware/error.middleware.js';
import { MOCK_BUSINESSES } from './middleware/auth.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '../public');

export const createApp = (): Express => {
  const app = express();

  // Middlewares globaux
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Fichiers statiques (Landing page, Dashboard, Widget SDK)
  app.use(express.static(publicDir));

  // Endpoint de santé
  app.get('/health', (req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      engine: 'PulseEngine',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      modules: {
        pulsePay: 'active',
        pulseStock: 'active',
        pulseEvents: 'active',
        pulseNotify: 'active',
      },
    });
  });

  // Liste des commerces de démonstration pour le dashboard
  app.get('/api/v1/merchants', (req: Request, res: Response) => {
    const list = Object.values(MOCK_BUSINESSES).map(b => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      category: b.category,
      currency: b.currency,
      phone: b.phone,
      apiKey: b.apiKey,
      activeModules: b.activeModules,
    }));
    res.json({ success: true, data: list });
  });

  // Présentation API en JSON
  app.get('/api', (req: Request, res: Response) => {
    res.json({
      message: 'Bienvenue sur l\'API PulseEngine — Infrastructure Headless Modulaire',
      endpoints: {
        health: '/health',
        payments: '/api/v1/payments',
        stock: '/api/v1/stock',
        events: '/api/v1/events',
        notifications: '/api/v1/notifications',
      },
    });
  });

  // Montage des modules indépendants
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/payments', paymentRoutes);
  app.use('/api/v1/stock', stockRoutes);
  app.use('/api/v1/events', eventRoutes);
  app.use('/api/v1/notifications', notificationRoutes);

  // Routes Web HTML
  app.get('/dashboard', (req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, 'dashboard.html'));
  });

  app.get('/login', (req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, 'login.html'));
  });

  app.get('/register', (req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, 'register.html'));
  });

  app.get('/pricing', (req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, 'pricing.html'));
  });

  app.get('/checkout/:id', (req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, 'checkout.html'));
  });

  app.get('/track/:token', (req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, 'track.html'));
  });

  // Gestionnaire d'erreurs global
  app.use(errorHandler);

  return app;
};
