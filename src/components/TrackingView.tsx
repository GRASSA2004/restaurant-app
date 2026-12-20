import React, { useState } from 'react';
import { Bell, Check, Mail, MessageSquare, Printer, RotateCcw, Star } from 'lucide-react';
import { CurrencyCode, OrderRecord, OrderStatus } from '../types';
import {
  formatDateTime,
  formatMoney,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_SEQUENCE,
  ORDER_STATUS_TONES,
  PAYMENT_METHOD_LABELS,
  timestampToMs,
} from '../lib/format';

interface TrackingViewProps {
  orders: OrderRecord[];
  currency: CurrencyCode;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  onReorder: (order: OrderRecord) => void;
  onCancelOrder: (order: OrderRecord, reason: string) => Promise<void>;
  onSubmitReview: (payload: {
    order: OrderRecord;
    foodRating: number;
    deliveryRating: number;
    comment: string;
  }) => Promise<void>;
  onPrintOrder: (order: OrderRecord, mode: 'kitchen' | 'customer') => void;
}

export const TrackingView: React.FC<TrackingViewProps> = ({
  orders,
  currency,
  isSignedIn,
  onSignIn,
  onReorder,
  onCancelOrder,
  onSubmitReview,
  onPrintOrder,
}) => {
  const [selectedId, setSelectedId] = useState<string>(orders[0]?.id || '');
  const [cancelReason, setCancelReason] = useState('');
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [foodRating, setFoodRating] = useState(5);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  React.useEffect(() => {
    if (!selectedId && orders.length > 0) {
      setSelectedId(orders[0].id);
    }
  }, [orders, selectedId]);

  const activeOrder = orders.find((o) => o.id === selectedId) || orders[0] || null;

  const getStepState = (status: OrderStatus, step: OrderStatus) => {
    if (status === 'cancelled') return 'cancelled';
    const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(status);
    const stepIdx = ORDER_STATUS_SEQUENCE.indexOf(step);
    if (stepIdx < currentIdx) return 'done';
    if (stepIdx === currentIdx) return 'current';
    return 'upcoming';
  };

  const handleReviewSubmit = async (e: React.FormEvent, order: OrderRecord) => {
    e.preventDefault();
    setBusyId(order.id);
    try {
      await onSubmitReview({
        order,
        foodRating,
        deliveryRating,
        comment: comment.trim(),
      });
      setReviewOrderId(null);
      setComment('');
      setFeedback('Merci pour votre avis ! Il a bien été enregistré.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500 mb-1">Cycle de commande en temps réel</p>
          <h1 className="font-display text-3xl font-semibold text-[#141416]">
            Suivi & historique
          </h1>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={() => onSignIn()}
            className="px-4 py-2 text-xs font-medium text-[#164E3B] border border-[#164E3B] rounded-lg hover:bg-[#164E3B] hover:text-white transition-colors cursor-pointer self-start"
          >
            Connexion Google (synchronisation)
          </button>
        )}
      </div>

      {feedback && (
        <div className="px-4 py-3 text-sm text-[#164E3B] bg-[#164E3B]/5 border border-[#164E3B]/20 rounded-lg">
          {feedback}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-12 text-center">
          <p className="font-display text-xl font-medium text-[#141416]">
            Aucune commande en cours
          </p>
          <p className="text-sm text-neutral-500 mt-2 max-w-md mx-auto">
            Passez votre première commande pour suivre son avancement en direct étape par étape et accéder à vos reçus avec TVA détaillée.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Order List */}
          <div className="lg:col-span-4 bg-white border border-[#E4E4E1] rounded-xl divide-y divide-[#ECECE9]">
            {orders.map((order) => {
              const selected = activeOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedId(order.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selected ? 'bg-[#F2F2F0]' : 'hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#141416]">
                      {order.orderNumber}
                    </span>
                    <span className="font-mono tabular-nums text-sm text-[#141416]">
                      {formatMoney(order.total, currency)}
                    </span>
                  </div>
                  <p className={`text-xs font-medium mt-1 ${ORDER_STATUS_TONES[order.status]}`}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">
                    {formatDateTime(timestampToMs(order.createdAt, order.createdAtMs))} ·{' '}
                    {order.mode === 'delivery' ? 'Livraison' : 'Retrait'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Order Detail */}
          {activeOrder && (
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#ECECE9] pb-4">
                  <div>
                    <p className="text-xs text-neutral-500">
                      Commande {activeOrder.orderNumber} ·{' '}
                      {formatDateTime(timestampToMs(activeOrder.createdAt, activeOrder.createdAtMs))}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#141416] mt-0.5">
                      {ORDER_STATUS_LABELS[activeOrder.status]}
                    </h2>
                    <p className="text-sm text-neutral-600 mt-1">
                      {ORDER_STATUS_DESCRIPTIONS[activeOrder.status]}
                    </p>
                    {activeOrder.cancelReason && (
                      <p className="text-xs text-[#B91C1C] mt-1">
                        Motif : {activeOrder.cancelReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onPrintOrder(activeOrder, 'customer')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E4E4E1] text-[#141416] rounded-lg hover:bg-[#F2F2F0] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      Reçu / Facture
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder(activeOrder)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Commander à nouveau
                    </button>
                  </div>
                </div>

                {/* 5-step progress tracker (+ cancelled state) */}
                {activeOrder.status !== 'cancelled' && (
                  <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {ORDER_STATUS_SEQUENCE.map((step, index) => {
                      const state = getStepState(activeOrder.status, step);
                      return (
                        <li key={step} className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${
                              state === 'done' || state === 'current'
                                ? 'bg-[#164E3B] text-white'
                                : 'bg-[#F2F2F0] text-neutral-500'
                            }`}
                          >
                            {state === 'done' ? <Check className="w-3.5 h-3.5" /> : index + 1}
                          </span>
                          <span
                            className={`text-xs leading-snug ${
                              state === 'current'
                                ? 'font-semibold text-[#141416]'
                                : state === 'done'
                                  ? 'text-neutral-700'
                                  : 'text-neutral-400'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[step]}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {/* Notification Matrix status (Section 6) */}
                <div className="pt-4 border-t border-[#ECECE9] flex flex-wrap gap-x-6 gap-y-2 text-xs text-neutral-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#164E3B]" aria-hidden="true" />
                    E-mail confirmation envoyé
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#164E3B]" aria-hidden="true" />
                    SMS suivi actif
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-[#164E3B]" aria-hidden="true" />
                    Notification web activée
                  </span>
                </div>

                {/* Items summary */}
                <div className="pt-4 border-t border-[#ECECE9] space-y-2">
                  {activeOrder.items.map((line, i) => (
                    <div key={`${line.itemId}_${i}`} className="flex justify-between text-sm">
                      <div>
                        <span className="font-medium text-[#141416]">
                          {line.quantity}× {line.name}
                        </span>
                        {(line.cooking || line.optionsLabel) && (
                          <p className="text-xs text-neutral-500">
                            {[line.cooking, line.optionsLabel].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-neutral-800">
                        {formatMoney(line.totalPrice, currency)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-[#ECECE9] text-sm space-y-1">
                    <div className="flex justify-between text-neutral-600">
                      <span>Paiement</span>
                      <span>{PAYMENT_METHOD_LABELS[activeOrder.paymentMethod]}</span>
                    </div>
                    <div className="flex justify-between text-neutral-600">
                      <span>Dont TVA ({activeOrder.taxRate} %)</span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(activeOrder.taxAmount, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold text-[#141416]">
                      <span>Total TTC</span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(activeOrder.total, currency)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cancel if still received */}
                {activeOrder.status === 'received' && (
                  <div className="pt-4 border-t border-[#ECECE9] flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Motif d’annulation (optionnel)"
                      className="flex-1 rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-xs focus:outline-none focus:border-[#B91C1C]"
                    />
                    <button
                      type="button"
                      disabled={busyId === activeOrder.id}
                      onClick={async () => {
                        setBusyId(activeOrder.id);
                        try {
                          await onCancelOrder(
                            activeOrder,
                            cancelReason.trim() || 'Annulée par le client'
                          );
                          setCancelReason('');
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-4 py-2 text-xs font-medium text-[#B91C1C] border border-[#B91C1C]/40 hover:bg-[#B91C1C]/5 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Annuler la commande
                    </button>
                  </div>
                )}

                {/* Leave review after delivered */}
                {activeOrder.status === 'delivered' && !activeOrder.reviewed && (
                  <div className="pt-4 border-t border-[#ECECE9]">
                    {reviewOrderId === activeOrder.id ? (
                      <form
                        onSubmit={(e) => handleReviewSubmit(e, activeOrder)}
                        className="space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <span className="block text-xs font-medium text-neutral-700 mb-1">
                              Qualité des plats
                            </span>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setFoodRating(n)}
                                  className="p-1 cursor-pointer"
                                  aria-label={`${n} étoile`}
                                >
                                  <Star
                                    className={`w-5 h-5 ${
                                      n <= foodRating
                                        ? 'fill-[#164E3B] text-[#164E3B]'
                                        : 'text-neutral-300'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <span className="block text-xs font-medium text-neutral-700 mb-1">
                              Ponctualité & service
                            </span>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setDeliveryRating(n)}
                                  className="p-1 cursor-pointer"
                                  aria-label={`${n} étoile`}
                                >
                                  <Star
                                    className={`w-5 h-5 ${
                                      n <= deliveryRating
                                        ? 'fill-[#164E3B] text-[#164E3B]'
                                        : 'text-neutral-300'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="Partagez votre impression sur les plats et la livraison..."
                          className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm focus:outline-none focus:border-[#164E3B]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={busyId === activeOrder.id}
                            className="px-4 py-2 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
                          >
                            Publier mon avis
                          </button>
                          <button
                            type="button"
                            onClick={() => setReviewOrderId(null)}
                            className="px-4 py-2 text-xs text-neutral-600 cursor-pointer"
                          >
                            Plus tard
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReviewOrderId(activeOrder.id)}
                        className="text-sm font-medium text-[#164E3B] underline cursor-pointer"
                      >
                        Noter les plats et la livraison
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
