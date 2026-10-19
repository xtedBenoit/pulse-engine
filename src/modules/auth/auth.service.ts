import { Business, BusinessModule } from '../../types/index.js';
import { MOCK_BUSINESSES } from '../../middleware/auth.middleware.js';

export interface RegisterInput {
  name: string;
  category: string;
  phone: string;
  email: string;
  password?: string;
  activeModules?: BusinessModule[];
}

export interface LoginInput {
  identifier: string; // phone or email
  password?: string;
}

// Magasin en mémoire pour les identifiants marchands
const merchantCredentials: Map<string, { businessId: string; email: string; phone: string; passwordHash: string }> = new Map();

// Initialiser les identifiants pour les comptes de démo
merchantCredentials.set('chezbrim@pulse.tg', {
  businessId: 'b87d65a2-911e-45fa-b649-111111111111',
  email: 'chezbrim@pulse.tg',
  phone: '+22892030229',
  passwordHash: 'demo123',
});
merchantCredentials.set('+22892030229', {
  businessId: 'b87d65a2-911e-45fa-b649-111111111111',
  email: 'chezbrim@pulse.tg',
  phone: '+22892030229',
  passwordHash: 'demo123',
});

merchantCredentials.set('boutique@pulse.tg', {
  businessId: 'c98e76b3-022f-56ab-c750-222222222222',
  email: 'boutique@pulse.tg',
  phone: '+22890000000',
  passwordHash: 'demo123',
});
merchantCredentials.set('+22890000000', {
  businessId: 'c98e76b3-022f-56ab-c750-222222222222',
  email: 'boutique@pulse.tg',
  phone: '+22890000000',
  passwordHash: 'demo123',
});

export class AuthService {
  /**
   * Inscription d'un nouveau marchand
   */
  static register(input: RegisterInput): { business: Business; token: string } {
    if (!input.name || input.name.trim().length < 2) {
      throw new Error('Le nom de l\'établissement est obligatoire (au moins 2 caractères).');
    }

    if (!input.phone || input.phone.trim().length < 8) {
      throw new Error('Un numéro de téléphone valide est obligatoire pour recevoir les notifications et règlements.');
    }

    const businessId = `biz_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const apiKey = `pk_live_${Math.random().toString(36).substring(2, 14)}`;
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 30);

    const modules: BusinessModule[] = input.activeModules && input.activeModules.length > 0 
      ? input.activeModules 
      : ['payments']; // Par défaut au moins le paiement autonome

    const newBusiness: Business = {
      id: businessId,
      slug,
      name: input.name.trim(),
      category: input.category || 'commerce',
      phone: input.phone.trim(),
      email: input.email ? input.email.trim() : undefined,
      currency: 'XOF',
      apiKey,
      activeModules: modules,
      isActive: true,
      createdAt: new Date(),
    };

    // Enregistrement dans les marchands actifs
    MOCK_BUSINESSES[apiKey] = newBusiness;

    // Enregistrement des identifiants
    const cred = {
      businessId,
      email: input.email || `${slug}@pulse.tg`,
      phone: input.phone,
      passwordHash: input.password || 'demo123',
    };
    if (input.email) merchantCredentials.set(input.email.toLowerCase(), cred);
    merchantCredentials.set(input.phone.replace(/\s+/g, ''), cred);

    return {
      business: newBusiness,
      token: apiKey, // Utilisation de la clé API comme bearer token simple et transparent
    };
  }

  /**
   * Connexion marchand (par email ou numéro de téléphone)
   */
  static login(input: LoginInput): { business: Business; token: string } {
    const rawId = (input.identifier || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!rawId) {
      throw new Error('Veuillez renseigner votre email ou numéro de téléphone.');
    }

    const cred = merchantCredentials.get(rawId);
    let matchedBusiness: Business | undefined;

    if (cred) {
      matchedBusiness = Object.values(MOCK_BUSINESSES).find(b => b.id === cred.businessId);
    } else {
      // Fallback si le commerçant a tapé son nom ou une clé directe
      matchedBusiness = Object.values(MOCK_BUSINESSES).find(
        b => b.phone.replace(/\s+/g, '') === rawId || b.email?.toLowerCase() === rawId || b.apiKey === rawId
      );
    }

    if (!matchedBusiness) {
      throw new Error('Identifiants incorrects. Aucun compte trouvé avec ces informations.');
    }

    return {
      business: matchedBusiness,
      token: matchedBusiness.apiKey,
    };
  }

  /**
   * Récupère le profil du marchand connecté
   */
  static getProfile(apiKey: string): Business | undefined {
    return MOCK_BUSINESSES[apiKey];
  }
}
