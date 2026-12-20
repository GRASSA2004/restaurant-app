import React from 'react';
import { Printer, X } from 'lucide-react';
import { CurrencyCode, OrderRecord } from '../types';
import {
  formatDateTime,
  formatMoney,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  timestampToMs,
} from '../lib/format';

interface PrintableTicketProps {
  order: OrderRecord;
  mode: 'kitchen' | 'customer';
  restaurantName: string;
  restaurantAddress: string;
  restaurantPhone: string;
  currency: CurrencyCode;
  onClose: () => void;
}

export const PrintableTicket: React.FC<PrintableTicketProps> = ({
  order,
  mode,
  restaurantName,
  restaurantAddress,
  restaurantPhone,
  currency,
  onClose,
}) => {
  const isKitchen = mode === 'kitchen';
  const createdMs = timestampToMs(order.createdAt, order.createdAtMs);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#E4E4E1] overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3 border-b border-[#E4E4E1] flex items-center justify-between no-print">
          <span className="text-sm font-semibold text-[#141416]">
            {isKitchen ? 'Ticket de cuisine' : 'Reçu client / Facture'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimer
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="p-1.5 rounded-lg text-neutral-600 hover:bg-[#F2F2F0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="print-ticket p-6 overflow-y-auto font-mono text-xs text-[#141416] space-y-4">
          <div className="text-center border-b border-dashed border-neutral-300 pb-4">
            <p className="font-display text-lg font-semibold">{restaurantName}</p>
            {!isKitchen && (
              <>
                <p className="text-neutral-600 mt-1">{restaurantAddress}</p>
                <p className="text-neutral-600">{restaurantPhone}</p>
              </>
            )}
            <p className="mt-2 font-semibold text-sm">
              {isKitchen ? 'BON DE PRÉPARATION CUISINE' : 'FACTURE SIMPLIFIÉE'}
            </p>
            <p className="mt-1">
              {order.orderNumber} · {formatDateTime(createdMs)}
            </p>
          </div>

          <div className="space-y-1 border-b border-dashed border-neutral-300 pb-3">
            <p>
              Mode :{' '}
              <strong>{order.mode === 'delivery' ? 'LIVRAISON' : 'RETRAIT SUR PLACE'}</strong>
            </p>
            <p>
              Créneau :{' '}
              {order.scheduleType === 'scheduled' && order.scheduledSlot
                ? `Programmé (${order.scheduledSlot})`
                : 'Immédiat'}
            </p>
            <p>Client : {order.customerName}</p>
            <p>Tél : {order.customerPhone}</p>
            {order.mode === 'delivery' && order.address && (
              <p>
                Adresse : {order.address}
                {order.zoneName ? ` (${order.zoneName})` : ''}
              </p>
            )}
            <p>Statut : {ORDER_STATUS_LABELS[order.status]}</p>
          </div>

          <div className="space-y-2 border-b border-dashed border-neutral-300 pb-3">
            {order.items.map((line, i) => (
              <div key={`${line.itemId}_${i}`} className="flex justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {line.quantity}× {line.name}
                  </p>
                  {line.cooking && <p className="text-neutral-600">Cuisson : {line.cooking}</p>}
                  {line.optionsLabel && <p className="text-neutral-600">+ {line.optionsLabel}</p>}
                  {line.remarks && (
                    <p className="text-neutral-700 font-medium">Note : {line.remarks}</p>
                  )}
                </div>
                {!isKitchen && (
                  <span className="tabular-nums shrink-0">
                    {formatMoney(line.totalPrice, currency)}
                  </span>
                )}
              </div>
            ))}
          </div>

          {order.notes && (
            <div className="border-b border-dashed border-neutral-300 pb-3">
              <p className="font-semibold">Instructions globales :</p>
              <p>{order.notes}</p>
            </div>
          )}

          {!isKitchen && (
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Sous-total TTC</span>
                <span className="tabular-nums">{formatMoney(order.subtotal, currency)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <span>Remise {order.promoCode ? `(${order.promoCode})` : ''}</span>
                  <span className="tabular-nums">-{formatMoney(order.discount, currency)}</span>
                </div>
              )}
              {order.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span>Frais de livraison</span>
                  <span className="tabular-nums">{formatMoney(order.deliveryFee, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Dont TVA ({order.taxRate} %)</span>
                <span className="tabular-nums">{formatMoney(order.taxAmount, currency)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-dashed border-neutral-300">
                <span>TOTAL TTC</span>
                <span className="tabular-nums">{formatMoney(order.total, currency)}</span>
              </div>
              <p className="pt-2 text-neutral-600">
                Paiement : {PAYMENT_METHOD_LABELS[order.paymentMethod]} ·{' '}
                {PAYMENT_STATUS_LABELS[order.paymentStatus]}
              </p>
              {order.refundAmount > 0 && (
                <p className="text-[#B91C1C]">
                  Montant remboursé : {formatMoney(order.refundAmount, currency)}
                </p>
              )}
              <p className="text-center pt-4 text-neutral-500">
                Merci pour votre commande directe chez {restaurantName}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
