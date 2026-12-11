/**
 * Tipos compartidos para el motor de promociones
 */

export type PromotionKind = 'date' | 'code' | 'loyalty_visits' | 'loyalty_spend';
export type DiscountType = 'percent' | 'fixed';
export type RedemptionSource = 'date' | 'code' | 'reward';
export type RewardStatus = 'available' | 'redeemed' | 'expired' | 'voided';

export interface EngineItem {
  key: string;           // purchaseId o clave única
  serviceId: string;
  isGroup: boolean;
  listCents: number;     // precio de lista en centavos
}

export interface EngineRule {
  id: string;
  source: RedemptionSource;
  discountType: DiscountType;
  discountValue: number;       // % (0-100) o monto fijo en centavos
  maxDiscountCents: number | null;
  minPurchaseCents: number | null;
  serviceIds: string[] | null; // null = todos los no grupales
  stackable: boolean;
  priority: number;
}

export interface EngineResult {
  applied: {
    ruleId: string;
    source: EngineRule['source'];
    perItemCents: Record<string, number>;
    totalCents: number;
  }[];
  perItemCents: Record<string, number>; // descuento total por compra
  totalCents: number;
}

export interface PromotionRow {
  id: string;
  name: string;
  description: string | null;
  kind: PromotionKind;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountUsd: number | null;
  minPurchaseUsd: number | null;
  startsOn: string | null;
  endsOn: string | null;
  weekdays: number[] | null;
  threshold: number | null;
  countHistory: number; // 0/1 en BD
  rewardValidDays: number | null;
  serviceScope: 'all' | 'selected';
  stackable: number; // 0/1 en BD
  priority: number;
  isActive: number; // 0/1 en BD
}

export interface PromotionCodeRow {
  id: string;
  promotionId: string;
  code: string;
  clientId: string | null;
  maxUses: number | null;
  maxUsesPerClient: number | null;
  expiresOn: string | null;
  isActive: number; // 0/1 en BD
  note: string | null;
  createdBy: string | null;
  createdAt: number | null;
}

export interface ClientRewardRow {
  id: string;
  clientId: string;
  promotionId: string;
  cycleIndex: number;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountUsd: number | null;
  minPurchaseUsd: number | null;
  serviceIds: string | null; // JSON string en BD
  triggerValue: number;
  earnedAt: number;
  expiresAt: number | null;
  voidedAt: number | null;
  voidedBy: string | null;
  voidReason: string | null;
}

export interface PromotionRedemptionRow {
  id: string;
  promotionId: string;
  source: RedemptionSource;
  codeId: string | null;
  rewardId: string | null;
  clientId: string;
  appointmentId: string | null;
  purchaseId: string;
  listPriceUsd: number;
  discountUsd: number;
  createdBy: string | null;
  createdAt: number;
}

export interface QuoteRequest {
  serviceIds: string[];
  startTime: number;
  promoCode?: string;
  rewardId?: string;
  clientId?: string;
}

export interface QuoteItem {
  serviceId: string;
  listPrice: number;
  discountUsd: number;
  netPrice: number;
}

export interface AppliedPromotion {
  promotionId: string;
  source: RedemptionSource;
  label: string;
  savingsUsd: number;
}

export interface QuoteResponse {
  items: QuoteItem[];
  applied: AppliedPromotion[];
  totalList: number;
  totalDiscount: number;
  total: number;
  availableRewards: Array<{
    id: string;
    label: string;
    expiresAt: number | null;
  }>;
  codeError?: string;
}

export interface LoyaltyProgress {
  promotionId: string;
  promotionName: string;
  kind: 'loyalty_visits' | 'loyalty_spend';
  current: number;
  threshold: number;
  remaining: number;
  nextRewardLabel: string;
}

export interface MyPromotionsResponse {
  loyaltyProgress: LoyaltyProgress[];
  rewards: Array<{
    id: string;
    promotionId: string;
    promotionName: string;
    discountType: DiscountType;
    discountValue: number;
    maxDiscountUsd: number | null;
    minPurchaseUsd: number | null;
    serviceIds: string[] | null;
    earnedAt: number;
    expiresAt: number | null;
    status: RewardStatus;
    voidedAt: number | null;
    voidReason: string | null;
  }>;
  datePromotions: Array<{
    id: string;
    name: string;
    discountType: DiscountType;
    discountValue: number;
    maxDiscountUsd: number | null;
    startsOn: string;
    endsOn: string;
    weekdays: number[] | null;
  }>;
}