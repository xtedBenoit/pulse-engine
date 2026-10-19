import { Request, Response, NextFunction } from 'express';
import { Business } from '../types/index.js';

// Extend Express Request to include business
declare global {
  namespace Express {
    interface Request {
      business?: Business;
    }
  }
}

// In-memory mock businesses for dev/testing before DB connection
export const MOCK_BUSINESSES: Record<string, Business> = {
  'pk_live_chezbrim': {
    id: 'b87d65a2-911e-45fa-b649-111111111111',
    slug: 'chez-brim',
    name: 'Chez Brïm Restaurant',
    category: 'restaurant',
    phone: '+22892030229',
    currency: 'XOF',
    apiKey: 'pk_live_chezbrim',
    activeModules: ['payments', 'events', 'stock', 'notifications'],
    isActive: true,
    createdAt: new Date(),
  },
  'pk_live_standalone_merchant': {
    id: 'c98e76b3-022f-56ab-c750-222222222222',
    slug: 'boutique-mode',
    name: 'Boutique Mode Lomé',
    category: 'retail',
    phone: '+22890000000',
    currency: 'XOF',
    apiKey: 'pk_live_standalone_merchant',
    // Ce commerçant N'UTILISE QUE LE PAIEMENT (PulsePay autonome)
    activeModules: ['payments'],
    isActive: true,
    createdAt: new Date(),
  },
};

export const requireApiKey = (req: Request, res: Response, next: NextFunction): void => {
  const apiKey = (req.headers['x-pulse-api-key'] || req.query.apiKey) as string;

  if (!apiKey) {
    res.status(401).json({
      success: false,
      error: 'Clé API manquante. Veuillez fournir l\'en-tête X-Pulse-Api-Key.',
    });
    return;
  }

  const business = MOCK_BUSINESSES[apiKey];

  if (!business || !business.isActive) {
    res.status(401).json({
      success: false,
      error: 'Clé API invalide ou commerce inactif.',
    });
    return;
  }

  req.business = business;
  next();
};

export const requireModule = (moduleName: 'payments' | 'events' | 'stock' | 'notifications') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.business) {
      res.status(401).json({ success: false, error: 'Non authentifié.' });
      return;
    }

    if (!req.business.activeModules.includes(moduleName)) {
      res.status(403).json({
        success: false,
        error: `Le module '${moduleName}' n'est pas activé pour ce commerce. Activez-le dans vos paramètres SaaS.`,
      });
      return;
    }

    next();
  };
};
