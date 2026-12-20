import React, { useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { CurrencyCode, DishOption, MenuItem } from '../types';
import { COOKING_OPTIONS, formatMoney } from '../lib/format';
import { DishVisual } from './DishVisual';

interface DishModalProps {
  item: MenuItem;
  currency: CurrencyCode;
  onClose: () => void;
  onAdd: (payload: {
    item: MenuItem;
    quantity: number;
    cooking?: string;
    selectedOptions: DishOption[];
    remarks: string;
  }) => void;
}

export const DishModal: React.FC<DishModalProps> = ({
  item,
  currency,
  onClose,
  onAdd,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [cooking, setCooking] = useState(item.hasCookingOption ? 'À point' : '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [remarks, setRemarks] = useState('');

  const selectedOptions = useMemo(
    () => item.options.filter((opt) => selectedIds.includes(opt.id)),
    [item.options, selectedIds]
  );

  const unitTotal = useMemo(
    () => item.price + selectedOptions.reduce((sum, opt) => sum + opt.priceDelta, 0),
    [item.price, selectedOptions]
  );

  const toggleOption = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item.available) return;
    onAdd({
      item,
      quantity,
      cooking: item.hasCookingOption ? cooking : undefined,
      selectedOptions,
      remarks: remarks.trim().slice(0, 240),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-t-2xl sm:rounded-xl overflow-hidden max-h-[92vh] flex flex-col border border-[#E4E4E1]"
      >
        <div className="relative h-56 sm:h-64 w-full shrink-0 bg-[#F2F2F0]">
          <DishVisual name={item.name} category={item.category} imageUrl={item.imageUrl} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche du plat"
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 text-[#141416] flex items-center justify-center hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <div>
            <div className="flex items-center gap-2 text-xs text-neutral-500 mb-1.5">
              <span>{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{item.prepMinutes} min</span>
              {item.tags.map((tag) => (
                <React.Fragment key={tag}>
                  <span aria-hidden="true">·</span>
                  <span>{tag}</span>
                </React.Fragment>
              ))}
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <h2
                id="dish-modal-title"
                className="font-display text-2xl font-semibold text-[#141416]"
              >
                {item.name}
              </h2>
              <span className="font-mono tabular-nums text-lg font-medium text-[#141416] shrink-0">
                {formatMoney(item.price, currency)}
              </span>
            </div>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{item.description}</p>
            {item.allergens.length > 0 && (
              <p className="text-xs text-neutral-500 mt-2">
                Allergènes : {item.allergens.join(', ')}
              </p>
            )}
          </div>

          {item.hasCookingOption && (
            <fieldset className="border-t border-[#E4E4E1] pt-5">
              <legend className="text-sm font-semibold text-[#141416] mb-3">
                Cuisson souhaitée
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {COOKING_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setCooking(option)}
                    className={`px-3 py-2.5 text-sm rounded-lg border text-left transition-colors cursor-pointer ${
                      cooking === option
                        ? 'border-[#164E3B] bg-[#164E3B]/5 text-[#141416] font-medium'
                        : 'border-[#E4E4E1] text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {item.options.length > 0 && (
            <fieldset className="border-t border-[#E4E4E1] pt-5">
              <legend className="text-sm font-semibold text-[#141416] mb-3">
                Options & suppléments
              </legend>
              <div className="divide-y divide-[#ECECE9]">
                {item.options.map((opt) => {
                  const checked = selectedIds.includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className="flex items-center justify-between py-3 gap-4 cursor-pointer"
                    >
                      <span className="flex items-center gap-3 text-sm text-[#141416]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOption(opt.id)}
                          className="w-4 h-4 accent-[#164E3B] rounded"
                        />
                        <span>
                          {opt.label}{' '}
                          <span className="text-xs text-neutral-500">· {opt.group}</span>
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-sm text-neutral-700 shrink-0">
                        +{formatMoney(opt.priceDelta, currency)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="border-t border-[#E4E4E1] pt-5">
            <label htmlFor="dish-remarks" className="block text-sm font-semibold text-[#141416] mb-2">
              Remarques pour la cuisine (optionnel)
            </label>
            <textarea
              id="dish-remarks"
              rows={2}
              maxLength={240}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Sans oignons, sauce à part, allergie particulière..."
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm text-[#141416] placeholder:text-neutral-400 focus:outline-none focus:border-[#164E3B]"
            />
          </div>
        </div>

        <div className="border-t border-[#E4E4E1] bg-white p-4 sm:p-5 flex items-center justify-between gap-4 shrink-0">
          <div className="inline-flex items-center border border-[#E4E4E1] rounded-lg">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Diminuer la quantité"
              className="w-10 h-10 flex items-center justify-center text-[#141416] hover:bg-[#F2F2F0] rounded-l-lg cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-10 text-center font-mono tabular-nums text-sm font-medium">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="Augmenter la quantité"
              className="w-10 h-10 flex items-center justify-center text-[#141416] hover:bg-[#F2F2F0] rounded-r-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="submit"
            disabled={!item.available}
            className="flex-1 px-5 py-3 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] disabled:bg-neutral-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            {item.available
              ? `Ajouter · ${formatMoney(unitTotal * quantity, currency)}`
              : 'Actuellement en rupture'}
          </button>
        </div>
      </form>
    </div>
  );
};
