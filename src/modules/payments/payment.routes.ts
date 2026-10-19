import { Router } from 'express';
import { PaymentController } from './payment.controller.js';
import { requireApiKey, requireModule } from '../../middleware/auth.middleware.js';

const router = Router();

// Créer une session de paiement autonome (exige clé API et module payments)
router.post('/create', requireApiKey, requireModule('payments'), PaymentController.create);

// Lister les paiements du commerce (Dashboard)
router.get('/', requireApiKey, requireModule('payments'), PaymentController.list);

// Session publique pour la page de checkout (sans clé API privée requise)
router.get('/public/:id', PaymentController.getPublic);

// Récupérer le détail complet avec clé API
router.get('/:id', requireApiKey, PaymentController.get);

// Webhook de confirmation (appelé par les passerelles Mobile Money / Cartes)
router.post('/webhook', PaymentController.webhook);

export default router;
