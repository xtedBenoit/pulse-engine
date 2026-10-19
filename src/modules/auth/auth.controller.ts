import { Request, Response } from 'express';
import { AuthService } from './auth.service.js';

export class AuthController {
  static register(req: Request, res: Response): void {
    try {
      const result = AuthService.register(req.body);
      res.status(201).json({
        success: true,
        message: 'Compte marchand créé avec succès !',
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static login(req: Request, res: Response): void {
    try {
      const result = AuthService.login(req.body);
      res.json({
        success: true,
        message: 'Connexion réussie.',
        data: result,
      });
    } catch (error: any) {
      res.status(401).json({ success: false, error: error.message });
    }
  }

  static me(req: Request, res: Response): void {
    const business = req.business;
    if (!business) {
      res.status(401).json({ success: false, error: 'Non authentifié.' });
      return;
    }
    res.json({ success: true, data: business });
  }
}
