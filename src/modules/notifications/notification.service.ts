export interface NotificationPayload {
  recipientPhone: string;
  message: string;
  channel?: 'WHATSAPP' | 'SMS';
  metadata?: Record<string, unknown>;
}

export class NotificationService {
  /**
   * Envoie une notification transactionnelle WhatsApp / SMS
   */
  static async send(payload: NotificationPayload): Promise<{ success: boolean; messageId: string; channel: string }> {
    if (!payload.recipientPhone || !payload.message) {
      throw new Error('Le numéro du destinataire et le message sont requis.');
    }

    const channel = payload.channel || 'WHATSAPP';
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Log transactionnel simulé (ou appel WhatsApp Cloud API / Twilio)
    console.log(`[PulseNotify ${channel}] Envoyé à ${payload.recipientPhone} :`);
    console.log(`"${payload.message}"`);

    return {
      success: true,
      messageId,
      channel,
    };
  }
}
