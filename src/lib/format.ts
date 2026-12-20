import {
  CurrencyCode,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from '../types';

export function formatMoney(amount: number, currency: CurrencyCode = 'EUR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'XOF') {
    return `${Math.round(safe).toLocaleString('fr-FR')} FCFA`;
  }
  const locale = currency === 'USD' ? 'en-US' : 'fr-FR';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function sanitizeId(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export function makeId(prefix = 'doc'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`);
}

export function makeOrderNumber(): string {
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `MS-${digits}`;
}

export function timestampToMs(val: unknown, fallback?: number): number {
  if (typeof fallback === 'number' && fallback > 0) return fallback;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'received',
  'confirmed',
  'preparing',
  'ready_or_delivering',
  'delivered',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  received: 'Commande reçue',
  confirmed: 'Confirmée',
  preparing: 'En préparation',
  ready_or_delivering: 'Prête / En livraison',
  delivered: 'Livrée / Retirée',
  cancelled: 'Annulée',
};

export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  received: 'Votre commande a bien été transmise au restaurant.',
  confirmed: 'Le restaurateur a validé votre commande et les délais.',
  preparing: 'Notre brigade prépare vos plats à la minute.',
  ready_or_delivering: 'Votre commande est prête au comptoir ou en route avec le livreur.',
  delivered: 'Commande remise. Bon appétit !',
  cancelled: 'Cette commande a été annulée.',
};

export const ORDER_STATUS_TONES: Record<OrderStatus, string> = {
  received: 'text-slate-700',
  confirmed: 'text-[#164E3B]',
  preparing: 'text-[#B45309]',
  ready_or_delivering: 'text-[#164E3B]',
  delivered: 'text-[#164E3B]',
  cancelled: 'text-[#B91C1C]',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: 'Carte bancaire (PCI-DSS)',
  mobile_money: 'Mobile Money (MTN / Moov / Orange)',
  cash: 'Espèces à la livraison / retrait',
  wallet: 'Portefeuille fidélité',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'À régler',
  paid: 'Payée',
  partial_refund: 'Remb. partiel',
  refunded: 'Remboursée',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  client: 'Client',
  livreur: 'Livreur',
  employe: 'Employé cuisine',
  gerant: 'Gérant / Restaurateur',
  admin: 'Administrateur',
};

export function playNewOrderAlert(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.38);
    });
  } catch {
    // Audio playback blocked before user gesture
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(';') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escapeCell).join(';'),
    ...rows.map((r) => r.map(escapeCell).join(';')),
  ].join('\n');
  downloadTextFile(filename, `\uFEFF${csv}`, 'text/csv;charset=utf-8;');
}

export const SCHEDULE_SLOTS = [
  '12:15 – 12:30',
  '12:45 – 13:00',
  '13:15 – 13:30',
  '19:00 – 19:15',
  '19:30 – 19:45',
  '20:00 – 20:15',
  '20:30 – 20:45',
  '21:00 – 21:15',
];

export const COOKING_OPTIONS = ['Saignant', 'À point', 'Bien cuit', 'Cuit à cœur'];
