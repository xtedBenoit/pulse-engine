import { Request, Response } from 'express';
import { EventService } from './event.service.js';

export class EventController {
  static create(req: Request, res: Response): void {
    try {
      const business = req.business!;
      const event = EventService.createEvent(business, req.body);

      res.status(201).json({
        success: true,
        message: 'Événement enregistré avec succès.',
        data: {
          eventId: event.id,
          status: event.status,
          trackingUrl: event.trackingUrl,
          trackingToken: event.trackingToken,
          totalAmount: event.totalAmount,
        },
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static get(req: Request, res: Response): void {
    const event = EventService.getEvent(req.params.id as string);
    if (!event) {
      res.status(404).json({ success: false, error: 'Événement introuvable.' });
      return;
    }

    const transitions = EventService.getTransitions(event.id);
    res.json({ success: true, data: { ...event, transitions } });
  }

  static track(req: Request, res: Response): void {
    const result = EventService.getEventByTrackingToken(req.params.token as string);
    if (!result) {
      res.status(404).json({ success: false, error: 'Numéro de suivi introuvable.' });
      return;
    }

    res.json({ success: true, data: result });
  }

  static updateStatus(req: Request, res: Response): void {
    try {
      const { status, actor, note } = req.body;
      if (!status) {
        res.status(400).json({ success: false, error: 'Paramètre status obligatoire.' });
        return;
      }

      const updated = EventService.updateStatus(req.params.id as string, status, actor, note);

      res.json({
        success: true,
        message: `Statut mis à jour vers '${status}'.`,
        data: updated,
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static list(req: Request, res: Response): void {
    const business = req.business!;
    const events = EventService.listEvents(business.id);
    res.json({ success: true, data: events });
  }
}
