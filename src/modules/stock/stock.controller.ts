import { Request, Response } from 'express';
import { StockService } from './stock.service.js';

export class StockController {
  static check(req: Request, res: Response): void {
    const ref = req.query.ref as string;
    if (!ref) {
      res.status(400).json({ success: false, error: 'Paramètre ?ref= obligatoire.' });
      return;
    }

    const business = req.business!;
    const status = StockService.check(business.id, ref);

    res.json({ success: true, data: status });
  }

  static toggle(req: Request, res: Response): void {
    const { ref, isAvailable, name } = req.body;

    if (!ref || typeof isAvailable !== 'boolean') {
      res.status(400).json({ success: false, error: 'ref et isAvailable (boolean) sont obligatoires.' });
      return;
    }

    const business = req.business!;
    const updated = StockService.toggle(business.id, ref, isAvailable, name);

    res.json({
      success: true,
      message: `Statut de disponibilité mis à jour pour '${ref}'.`,
      data: updated,
    });
  }

  static list(req: Request, res: Response): void {
    const business = req.business!;
    const items = StockService.list(business.id);
    res.json({ success: true, data: items });
  }
}
