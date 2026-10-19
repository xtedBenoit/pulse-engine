import { StockItem } from '../../types/index.js';

// Stockage in-memory pour l'exécution standalone / démo
const stockStore: Map<string, StockItem> = new Map();

// Initialisation de quelques articles de démonstration pour Chez Brïm
const initialStock: StockItem[] = [
  { id: 'stk_1', businessId: 'biz_chezbrim', ref: 'burger-signature', name: 'Burger Brïm Signature', isAvailable: true, stockQuantity: 25, updatedAt: new Date() },
  { id: 'stk_2', businessId: 'biz_chezbrim', ref: 'poulet-braise', name: 'Poulet Braisé & Alloco', isAvailable: true, stockQuantity: 18, updatedAt: new Date() },
  { id: 'stk_3', businessId: 'biz_chezbrim', ref: 'jus-bissap', name: 'Jus de Bissap Maison (Rupture)', isAvailable: false, stockQuantity: 0, updatedAt: new Date() },
  { id: 'stk_4', businessId: 'biz_chezbrim', ref: 'attieke-poisson', name: 'Attiéké Poisson Capitaine', isAvailable: true, stockQuantity: 12, updatedAt: new Date() },
];
initialStock.forEach(item => stockStore.set(`${item.businessId}:${item.ref}`, item));

const getStockKey = (businessId: string, ref: string) => `${businessId}:${ref}`;

export class StockService {
  /**
   * Vérifie si une ressource est disponible
   */
  static check(businessId: string, ref: string): { ref: string; isAvailable: boolean; remaining?: number } {
    const key = getStockKey(businessId, ref);
    const item = stockStore.get(key);

    if (!item) {
      // Par défaut, si pas configuré en rupture, c'est disponible
      return { ref, isAvailable: true };
    }

    return {
      ref: item.ref,
      isAvailable: item.isAvailable,
      remaining: item.stockQuantity,
    };
  }

  /**
   * Active ou désactive un article (ex: rupture temporaire)
   */
  static toggle(businessId: string, ref: string, isAvailable: boolean, name?: string): StockItem {
    const key = getStockKey(businessId, ref);
    const existing = stockStore.get(key);

    const updated: StockItem = {
      id: existing?.id || `stock_${Date.now()}`,
      businessId,
      ref,
      name: name || existing?.name || ref,
      isAvailable,
      stockQuantity: existing?.stockQuantity,
      updatedAt: new Date(),
    };

    stockStore.set(key, updated);
    return updated;
  }

  /**
   * Liste l'état des stocks d'un commerce
   */
  static list(businessId: string): StockItem[] {
    const result: StockItem[] = [];
    for (const item of stockStore.values()) {
      if (item.businessId === businessId) {
        result.push(item);
      }
    }
    return result;
  }
}
