import { Router } from 'express';
import { StockController } from './stock.controller.js';
import { requireApiKey, requireModule } from '../../middleware/auth.middleware.js';

const router = Router();

// Vérifier la disponibilité d'une référence
router.get('/check', requireApiKey, requireModule('stock'), StockController.check);

// Activer / Désactiver un article (Rupture)
router.patch('/toggle', requireApiKey, requireModule('stock'), StockController.toggle);

// Lister tous les articles configurés
router.get('/', requireApiKey, requireModule('stock'), StockController.list);

export default router;
