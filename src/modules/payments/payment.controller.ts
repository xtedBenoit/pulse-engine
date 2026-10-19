import { Request, Response } from 'express';
import { PaymentService } from './payment.service.js';

export class PaymentController {
  static create(req: Request, res: Response): void {
    try {
      const business = req.business!;
      const session = PaymentService.createSession(business, req.body);

      res.status(201).json({
        success: true,
        message: 'Session de paiement créée avec succès.',
        data: {
          paymentId: session.id,
          amount: session.amount,
          currency: session.currency,
          checkoutUrl: session.checkoutUrl,
          status: session.status,
        },
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static get(req: Request, res: Response): void {
    const session = PaymentService.getSession(req.params.id as string);

    if (!session) {
      res.status(404).json({ success: false, error: 'Session de paiement introuvable.' });
      return;
    }

    res.json({ success: true, data: session });
  }

  static getPublic(req: Request, res: Response): void {
    const session = PaymentService.getSession(req.params.id as string);

    if (!session) {
      res.status(404).json({ success: false, error: 'Session de paiement introuvable.' });
      return;
    }

    // Vue publique sécurisée pour le client au checkout
    res.json({
      success: true,
      data: {
        id: session.id,
        amount: session.amount,
        currency: session.currency,
        description: session.description,
        status: session.status,
        customerName: session.customerName,
        customerPhone: session.customerPhone,
        createdAt: session.createdAt,
        paidAt: session.paidAt,
        returnUrl: session.returnUrl,
      },
    });
  }

  static list(req: Request, res: Response): void {
    const business = req.business!;
    const sessions = PaymentService.listSessions(business.id);
    res.json({ success: true, data: sessions });
  }

  static webhook(req: Request, res: Response): void {
    try {
      const { paymentId, provider, providerTxId } = req.body;

      if (!paymentId) {
        res.status(400).json({ success: false, error: 'paymentId requis dans le webhook.' });
        return;
      }

      const updated = PaymentService.confirmPayment(paymentId, provider, providerTxId);

      res.json({
        success: true,
        message: 'Paiement confirmé et réconcilié avec succès.',
        data: {
          paymentId: updated.id,
          status: updated.status,
          paidAt: updated.paidAt,
        },
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}
