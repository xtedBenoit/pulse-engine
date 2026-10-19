import { Router, Request, Response } from 'express';
import { NotificationService } from './notification.service.js';
import { requireApiKey, requireModule } from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/send', requireApiKey, requireModule('notifications'), async (req: Request, res: Response) => {
  try {
    const result = await NotificationService.send(req.body);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

export default router;
