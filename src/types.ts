export type UserRole = 'client' | 'livreur' | 'employe' | 'gerant' | 'admin';

export type DishCategory =
  | 'Entrées'
  | 'Plats'
  | 'Burgers & Bowls'
  | 'Accompagnements'
  | 'Desserts'
  | 'Boissons';

export type OrderMode = 'delivery' | 'pickup';
export type ScheduleType = 'immediate' | 'scheduled';
export type PaymentMethod = 'card' | 'mobile_money' | 'cash' | 'wallet';
export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'partial_refund';

export type OrderStatus =
  | 'received'
  | 'confirmed'
  | 'preparing'
  | 'ready_or_delivering'
  | 'delivered'
  | 'cancelled';

export type CurrencyCode = 'EUR' | 'XOF' | 'USD';

export interface DishOption {
  id: string;
  label: string;
  priceDelta: number;
  group: 'Taille' | 'Supplément' | 'Sauce';
}

export interface MenuItem {
  id: string;
  name: string;
  category: DishCategory;
  description: string;
  price: number;
  imageUrl?: string;
  available: boolean;
  featured: boolean;
  prepMinutes: number;
  tags: string[];
  allergens: string[];
  hasCookingOption: boolean;
  options: DishOption[];
  updatedAt?: unknown;
}

export interface CartItem {
  cartKey: string;
  itemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  cooking?: string;
  selectedOptions: DishOption[];
  remarks?: string;
  imageUrl?: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  radiusKm: number;
  minOrder: number;
  fee: number;
  estimatedMinutes: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface Promotion {
  code: string;
  label: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  active: boolean;
  expiresAt: string;
  updatedAt?: unknown;
}

export interface OrderItemSnapshot {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  cooking?: string;
  optionsLabel?: string;
  remarks?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  mode: OrderMode;
  scheduleType: ScheduleType;
  scheduledSlot?: string;
  address?: string;
  zoneId?: string;
  zoneName?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  refundAmount: number;
  status: OrderStatus;
  cancelReason?: string;
  courierId?: string;
  courierName?: string;
  notes?: string;
  loyaltyEarned: number;
  loyaltyUsed: number;
  reviewed: boolean;
  isGuestLocal?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
}

export interface StaffRoleRecord {
  uid: string;
  role: UserRole;
  displayName: string;
  active: boolean;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  loyaltyPoints: number;
  referralCode: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AddressRecord {
  id: string;
  userId: string;
  label: string;
  street: string;
  district: string;
  city: string;
  instructions?: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewRecord {
  id: string;
  orderId: string;
  userId: string;
  authorName: string;
  foodRating: number;
  deliveryRating: number;
  comment: string;
  createdAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: unknown;
  createdAtMs?: number;
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  currency: CurrencyCode;
  taxRate: number;
  openingHours: string;
  isClosedExceptionally: boolean;
  closureReason: string;
  promoBanner: string;
  aboutText: string;
  legalNotice: string;
  termsText: string;
  privacyText: string;
  enableCard: boolean;
  enableMobileMoney: boolean;
  enableCash: boolean;
  enableWallet: boolean;
  updatedAt?: unknown;
}

export interface ContactMessageRecord {
  id: string;
  userId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  resolved: boolean;
  createdAt?: unknown;
}

export type AppView = 'home' | 'tracking' | 'account' | 'help' | 'pro';
