import React, { useMemo, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  AddressRecord,
  CartItem,
  DeliveryZone,
  OrderMode,
  PaymentMethod,
  Promotion,
  RestaurantSettings,
  ScheduleType,
  UserProfile,
} from '../types';
import {
  formatMoney,
  PAYMENT_METHOD_LABELS,
  SCHEDULE_SLOTS,
} from '../lib/format';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  settings: RestaurantSettings;
  zones: DeliveryZone[];
  promotions: Promotion[];
  onLookupPromo: (code: string) => Promise<Promotion | null>;
  userProfile: UserProfile | null;
  isSignedIn: boolean;
  addresses: AddressRecord[];
  onSignIn: () => Promise<void>;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    mode: OrderMode;
    scheduleType: ScheduleType;
    scheduledSlot: string;
    address: string;
    zoneId: string;
    zoneName: string;
    subtotal: number;
    discount: number;
    promoCode: string;
    deliveryFee: number;
    taxRate: number;
    taxAmount: number;
    total: number;
    paymentMethod: PaymentMethod;
    notes: string;
    loyaltyUsed: number;
    loyaltyEarned: number;
  }) => Promise<void>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  settings,
  zones,
  promotions,
  onLookupPromo,
  userProfile,
  isSignedIn,
  addresses,
  onSignIn,
  onPlaceOrder,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [mode, setMode] = useState<OrderMode>('delivery');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('immediate');
  const [scheduledSlot, setScheduledSlot] = useState(SCHEDULE_SLOTS[0]);

  const activeZones = useMemo(() => zones.filter((z) => z.active), [zones]);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(activeZones[0]?.id || '');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Promotion | null>(null);
  const [promoError, setPromoError] = useState('');
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false);

  const [customerName, setCustomerName] = useState(userProfile?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(userProfile?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email || '');
  const [address, setAddress] = useState(
    addresses.find((a) => a.isDefault)?.street || addresses[0]?.street || ''
  );
  const [notes, setNotes] = useState('');
  const [mobileOperator, setMobileOperator] = useState<'MTN' | 'Moov' | 'Orange'>('MTN');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings.enableCard ? 'card' : settings.enableCash ? 'cash' : 'mobile_money'
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  React.useEffect(() => {
    if (userProfile) {
      setCustomerName((prev) => prev || userProfile.displayName);
      setCustomerPhone((prev) => prev || userProfile.phone || '');
      setCustomerEmail((prev) => prev || userProfile.email);
    }
  }, [userProfile]);

  React.useEffect(() => {
    if (!address && addresses.length > 0) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      setAddress(`${def.street}, ${def.district}, ${def.city}`);
    }
  }, [addresses, address]);

  React.useEffect(() => {
    if (!selectedZoneId && activeZones.length > 0) {
      setSelectedZoneId(activeZones[0].id);
    }
  }, [activeZones, selectedZoneId]);

  if (!open) return null;

  const selectedZone = activeZones.find((z) => z.id === selectedZoneId) || activeZones[0];
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const promoDiscount =
    appliedPromo && subtotal >= appliedPromo.minOrder
      ? appliedPromo.type === 'percent'
        ? Math.min(subtotal, (subtotal * appliedPromo.value) / 100)
        : Math.min(subtotal, appliedPromo.value)
      : 0;

  const availablePoints = userProfile?.loyaltyPoints || 0;
  const maxRedeemable = Math.floor(availablePoints / 50) * 50;
  const loyaltyUsed = useLoyaltyPoints && isSignedIn && maxRedeemable >= 50 ? 50 : 0;
  const loyaltyDiscount = loyaltyUsed === 50 ? Math.min(Math.max(0, subtotal - promoDiscount), 5) : 0;
  const discount = Number((promoDiscount + loyaltyDiscount).toFixed(2));

  const deliveryFee = mode === 'delivery' && selectedZone ? selectedZone.fee : 0;
  const total = Math.max(0, Number((subtotal - discount + deliveryFee).toFixed(2)));
  const taxRate = settings.taxRate;
  const taxAmount = Number(((total * taxRate) / (100 + taxRate)).toFixed(2));
  const loyaltyEarned = isSignedIn ? Math.floor(total) : 0;

  const meetsMinOrder =
    mode === 'pickup' || !selectedZone || subtotal >= selectedZone.minOrder;

  const availablePayments: PaymentMethod[] = (
    ['card', 'mobile_money', 'cash', 'wallet'] as PaymentMethod[]
  ).filter((m) => {
    if (m === 'card') return settings.enableCard;
    if (m === 'mobile_money') return settings.enableMobileMoney;
    if (m === 'cash') return settings.enableCash;
    if (m === 'wallet') return settings.enableWallet && isSignedIn && availablePoints >= 50;
    return false;
  });

  const handleApplyPromo = async () => {
    setPromoError('');
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    let found = promotions.find((p) => p.code.toUpperCase() === code && p.active) || null;
    if (!found) {
      found = await onLookupPromo(code);
    }
    if (!found || !found.active) {
      setAppliedPromo(null);
      setPromoError('Code promo invalide ou expiré.');
      return;
    }
    if (subtotal < found.minOrder) {
      setAppliedPromo(null);
      setPromoError(
        `Commande minimale de ${formatMoney(found.minOrder, settings.currency)} requise.`
      );
      return;
    }
    setAppliedPromo(found);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (settings.isClosedExceptionally) {
      setFormError(
        settings.closureReason || 'Le restaurant est exceptionnellement fermé pour le moment.'
      );
      return;
    }
    if (!meetsMinOrder && selectedZone) {
      setFormError(
        `Minimum de commande de ${formatMoney(selectedZone.minOrder, settings.currency)} pour ${selectedZone.name}.`
      );
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError('Veuillez renseigner votre nom et votre numéro de téléphone.');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setFormError('Veuillez saisir un numéro de téléphone valide.');
      return;
    }
    if (mode === 'delivery' && address.trim().length < 4) {
      setFormError('Veuillez préciser votre adresse de livraison.');
      return;
    }

    setSubmitting(true);
    try {
      const paymentNote =
        paymentMethod === 'mobile_money'
          ? `[Mobile Money : ${mobileOperator}] ${notes.trim()}`
          : notes.trim();
      await onPlaceOrder({
        customerName: customerName.trim().slice(0, 120),
        customerPhone: customerPhone.trim().slice(0, 40),
        customerEmail: customerEmail.trim().slice(0, 200),
        mode,
        scheduleType,
        scheduledSlot: scheduleType === 'scheduled' ? scheduledSlot : '',
        address: mode === 'delivery' ? address.trim().slice(0, 300) : settings.address,
        zoneId: mode === 'delivery' && selectedZone ? selectedZone.id : '',
        zoneName: mode === 'delivery' && selectedZone ? selectedZone.name : 'Retrait sur place',
        subtotal: Number(subtotal.toFixed(2)),
        discount,
        promoCode: appliedPromo ? appliedPromo.code : '',
        deliveryFee,
        taxRate,
        taxAmount,
        total,
        paymentMethod,
        notes: paymentNote.slice(0, 500),
        loyaltyUsed,
        loyaltyEarned,
      });
      setStep('cart');
      setAppliedPromo(null);
      setPromoInput('');
      setUseLoyaltyPoints(false);
      setNotes('');
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Impossible de valider la commande. Réessayez.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Panier et commande"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E4E4E1]"
      >
        <div className="px-6 py-4 border-b border-[#E4E4E1] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#164E3B]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#141416]">
              {step === 'cart' ? 'Votre panier' : 'Finaliser la commande'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
            className="p-2 rounded-lg text-neutral-600 hover:bg-[#F2F2F0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <ShoppingBag className="w-10 h-10 text-neutral-300 mb-3" aria-hidden="true" />
            <p className="font-display text-lg font-medium text-[#141416]">Votre panier est vide</p>
            <p className="text-sm text-neutral-500 mt-1 mb-6 max-w-xs">
              Explorez la carte et ajoutez vos plats préférés pour commander en moins de trois minutes.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg transition-colors cursor-pointer"
            >
              Parcourir le menu
            </button>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
              {/* Mode selector */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F2F0] rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('delivery')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'delivery'
                      ? 'bg-white text-[#141416] shadow-xs'
                      : 'text-neutral-600 hover:text-[#141416]'
                  }`}
                >
                  Livraison
                </button>
                <button
                  type="button"
                  onClick={() => setMode('pickup')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'pickup'
                      ? 'bg-white text-[#141416] shadow-xs'
                      : 'text-neutral-600 hover:text-[#141416]'
                  }`}
                >
                  Retrait sur place
                </button>
              </div>

              {mode === 'delivery' && selectedZone && (
                <div className="space-y-1.5">
                  <label htmlFor="cart-zone" className="block text-xs font-medium text-neutral-600">
                    Quartier / Zone de livraison
                  </label>
                  <select
                    id="cart-zone"
                    value={selectedZone.id}
                    onChange={(e) => setSelectedZoneId(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm text-[#141416] focus:outline-none focus:border-[#164E3B]"
                  >
                    {activeZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} — {formatMoney(z.fee, settings.currency)} ({z.estimatedMinutes} min)
                      </option>
                    ))}
                  </select>
                  {!meetsMinOrder && (
                    <p className="text-xs text-[#B91C1C]">
                      Minimum requis : {formatMoney(selectedZone.minOrder, settings.currency)} (manque{' '}
                      {formatMoney(selectedZone.minOrder - subtotal, settings.currency)})
                    </p>
                  )}
                </div>
              )}

              {/* Cart lines */}
              <div className="divide-y divide-[#ECECE9]">
                {items.map((line) => (
                  <div key={line.cartKey} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#141416]">{line.name}</p>
                      {(line.cooking || line.selectedOptions.length > 0) && (
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {[
                            line.cooking ? `Cuisson : ${line.cooking}` : '',
                            ...line.selectedOptions.map((o) => o.label),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      {line.remarks && (
                        <p className="text-xs text-neutral-500 italic mt-0.5">« {line.remarks} »</p>
                      )}
                      <div className="flex items-center gap-3 mt-2">
                        <div className="inline-flex items-center border border-[#E4E4E1] rounded-md">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(line.cartKey, -1)}
                            aria-label="Retirer un"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F2F2F0] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono tabular-nums text-xs">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(line.cartKey, 1)}
                            aria-label="Ajouter un"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F2F2F0] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(line.cartKey)}
                          aria-label={`Supprimer ${line.name}`}
                          className="text-neutral-400 hover:text-[#B91C1C] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-medium text-[#141416] shrink-0">
                      {formatMoney(line.unitPrice * line.quantity, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Promo code */}
              <div className="border-t border-[#E4E4E1] pt-4 space-y-2">
                <label htmlFor="promo-input" className="block text-xs font-medium text-neutral-600">
                  Code promotionnel
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-input"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="SOLAIRE10"
                    className="flex-1 rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:border-[#164E3B]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-4 py-2 text-xs font-medium border border-[#141416] text-[#141416] hover:bg-[#141416] hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Appliquer
                  </button>
                </div>
                {promoError && <p className="text-xs text-[#B91C1C]">{promoError}</p>}
                {appliedPromo && (
                  <p className="text-xs text-[#164E3B] inline-flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    Code {appliedPromo.code} appliqué ({appliedPromo.label})
                  </p>
                )}

                {isSignedIn && maxRedeemable >= 50 && (
                  <label className="flex items-center justify-between pt-2 text-xs text-neutral-700 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={useLoyaltyPoints}
                        onChange={(e) => setUseLoyaltyPoints(e.target.checked)}
                        className="accent-[#164E3B]"
                      />
                      Utiliser 50 points fidélité (-{formatMoney(5, settings.currency)})
                    </span>
                    <span className="font-mono tabular-nums text-neutral-500">
                      Solde : {availablePoints} pts
                    </span>
                  </label>
                )}
              </div>
            </div>

            <div className="border-t border-[#E4E4E1] bg-[#FAFAFA] p-6 space-y-3 shrink-0">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <span>Sous-total TTC</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(subtotal, settings.currency)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#164E3B]">
                    <span>Remise</span>
                    <span className="font-mono tabular-nums">
                      -{formatMoney(discount, settings.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>{mode === 'delivery' ? 'Livraison' : 'Retrait'}</span>
                  <span className="font-mono tabular-nums">
                    {deliveryFee > 0 ? formatMoney(deliveryFee, settings.currency) : 'Gratuit'}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-neutral-500">
                  <span>Dont TVA ({taxRate} %)</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(taxAmount, settings.currency)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-base text-[#141416] pt-2 border-t border-[#E4E4E1]">
                  <span>Total à payer</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(total, settings.currency)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={!meetsMinOrder || settings.isClosedExceptionally}
                onClick={() => {
                  setFormError('');
                  setStep('checkout');
                }}
                className="w-full py-3 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] disabled:bg-neutral-300 rounded-lg transition-colors cursor-pointer"
              >
                {settings.isClosedExceptionally
                  ? 'Restaurant fermé exceptionnellement'
                  : 'Continuer vers le paiement'}
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleCheckoutSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="text-xs font-medium text-neutral-600 hover:text-[#141416] cursor-pointer"
              >
                ← Modifier le panier
              </button>

              {!isSignedIn && (
                <div className="p-3.5 rounded-lg bg-[#F2F2F0] text-xs text-neutral-700 space-y-2">
                  <p>
                    Vous commandez en tant qu’<strong>invité</strong> (suivi conservé sur cet appareil).
                  </p>
                  <button
                    type="button"
                    onClick={() => onSignIn()}
                    className="font-medium text-[#164E3B] underline cursor-pointer"
                  >
                    Se connecter avec Google pour synchroniser et gagner {loyaltyEarned} pts
                  </button>
                </div>
              )}

              {/* Scheduling */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#141416]">Horaire souhaité</span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F2F0] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setScheduleType('immediate')}
                    className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                      scheduleType === 'immediate' ? 'bg-white text-[#141416] shadow-xs' : 'text-neutral-600'
                    }`}
                  >
                    Dès que possible
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleType('scheduled')}
                    className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                      scheduleType === 'scheduled' ? 'bg-white text-[#141416] shadow-xs' : 'text-neutral-600'
                    }`}
                  >
                    Programmer
                  </button>
                </div>
                {scheduleType === 'scheduled' && (
                  <select
                    value={scheduledSlot}
                    onChange={(e) => setScheduledSlot(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm focus:outline-none focus:border-[#164E3B]"
                  >
                    {SCHEDULE_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        Aujourd’hui · {slot}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Customer info */}
              <div className="space-y-3">
                <span className="block text-xs font-semibold text-[#141416]">Vos coordonnées</span>
                <input
                  required
                  type="text"
                  maxLength={120}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nom complet"
                  className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2.5 text-sm focus:outline-none focus:border-[#164E3B]"
                />
                <input
                  required
                  type="tel"
                  maxLength={40}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Téléphone (ex. +33 6 12 34 56 78)"
                  className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2.5 text-sm focus:outline-none focus:border-[#164E3B]"
                />
                <input
                  type="email"
                  maxLength={200}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="E-mail pour le reçu PDF (optionnel)"
                  className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2.5 text-sm focus:outline-none focus:border-[#164E3B]"
                />
              </div>

              {mode === 'delivery' && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[#141416]">
                    Adresse de livraison
                  </span>
                  {addresses.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {addresses.map((a) => {
                        const full = `${a.street}, ${a.district}, ${a.city}`;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setAddress(full)}
                            className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                              address === full
                                ? 'border-[#164E3B] text-[#164E3B] bg-[#164E3B]/5'
                                : 'border-[#E4E4E1] text-neutral-600'
                            }`}
                          >
                            {a.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <textarea
                    required
                    rows={2}
                    maxLength={300}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Numéro, rue, étage, digicode..."
                    className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm focus:outline-none focus:border-[#164E3B]"
                  />
                </div>
              )}

              {/* Payment method */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#141416]">
                  Moyen de paiement
                </span>
                <div className="space-y-2">
                  {availablePayments.map((pm) => (
                    <label
                      key={pm}
                      className={`flex items-center justify-between px-3.5 py-3 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === pm
                          ? 'border-[#164E3B] bg-[#164E3B]/5'
                          : 'border-[#E4E4E1] hover:border-neutral-400'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm text-[#141416]">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === pm}
                          onChange={() => setPaymentMethod(pm)}
                          className="accent-[#164E3B]"
                        />
                        {PAYMENT_METHOD_LABELS[pm]}
                      </span>
                      {paymentMethod === pm && (
                        <Check className="w-4 h-4 text-[#164E3B]" aria-hidden="true" />
                      )}
                    </label>
                  ))}
                </div>
                {paymentMethod === 'mobile_money' && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {(['MTN', 'Moov', 'Orange'] as const).map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setMobileOperator(op)}
                        className={`py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                          mobileOperator === op
                            ? 'border-[#164E3B] bg-[#164E3B]/5 text-[#141416]'
                            : 'border-[#E4E4E1] text-neutral-600'
                        }`}
                      >
                        {op} Money
                      </button>
                    ))}
                  </div>
                )}
                {paymentMethod === 'card' && (
                  <p className="text-[11px] text-neutral-500">
                    Paiement sécurisé délégué (conforme PCI-DSS) — aucune donnée bancaire n’est enregistrée sur notre site.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="order-notes" className="block text-xs font-semibold text-[#141416] mb-1.5">
                  Instructions pour le livreur / restaurant
                </label>
                <input
                  id="order-notes"
                  type="text"
                  maxLength={240}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Interphone, couverts, sans sonner..."
                  className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm focus:outline-none focus:border-[#164E3B]"
                />
              </div>

              {formError && (
                <p className="text-xs text-[#B91C1C] bg-[#B91C1C]/5 border border-[#B91C1C]/20 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
            </div>

            <div className="border-t border-[#E4E4E1] bg-[#FAFAFA] p-5 space-y-3 shrink-0">
              <div className="flex justify-between text-sm font-semibold text-[#141416]">
                <span>Total TTC (dont TVA {formatMoney(taxAmount, settings.currency)})</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(total, settings.currency)}
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] disabled:bg-neutral-400 rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Validation en cours...'
                  : `Confirmer la commande · ${formatMoney(total, settings.currency)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
