import { Router } from 'express';
import { EventController } from './event.controller.js';
import { requireApiKey, requireModule } from '../../middleware/auth.middleware.js';

const router = Router();

// Créer un événement (Commande, Réservation)
router.post('/', requireApiKey, requireModule('events'), EventController.create);

// Lister les événements du commerce
router.get('/', requireApiKey, requireModule('events'), EventController.list);

// Obtenir le détail d'un événement
router.get('/:id', requireApiKey, requireModule('events'), EventController.get);

// Mettre à jour le statut (ex: En préparation -> Prêt)
router.patch('/:id/status', requireApiKey, requireModule('events'), EventController.updateStatus);

// Suivi public pour le client final (sans clé API)
router.get('/public/track/:token', EventController.track);

export default router;
