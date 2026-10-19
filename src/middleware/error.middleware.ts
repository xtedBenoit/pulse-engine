import { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  console.error('[PulseEngine Error]:', err);

  res.status(500).json({
    success: false,
    error: err.message || 'Erreur interne du serveur.',
  });
};
