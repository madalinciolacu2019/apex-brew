'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  ChefHat,
  Coffee,
  Flame,
  Info,
  Minus,
  MinusCircle,
  Plus,
  PlusCircle,
  Sparkles,
  X,
} from 'lucide-react';

export interface CustomizerProductOption {
  id: string;
  groupName: string;
  optionName: string;
  priceDeltaRon: number;
  isRequired?: boolean;
  allowMultiple?: boolean;
  maxSelections?: number;
}

export interface CustomizerMenuProduct {
  id: string;
  slug: string;
  sku: string;
  categoryId?: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  shortDescription: string;
  description: string;
  priceRon: number;
  imageUrl: string;
  ingredients: string;
  allergens: string;
  removableIngredients?: string;
  calories: number | null;
  proteinG?: number | null;
  carbsG?: number | null;
  fatG?: number | null;
  caffeineMg: number | null;
  prepTimeMin: number;
  prepStationType?: string;
  telemetryCode: string | null;
  isFeatured: boolean;
  isSpecial: boolean;
  isBestseller?: boolean;
  isNew?: boolean;
  isSeasonal?: boolean;
  isRecommended?: boolean;
  isAvailable: boolean;
  options: CustomizerProductOption[];
}

interface ProductCustomizerModalProps {
  product: CustomizerMenuProduct | null;
  onClose: () => void;
  onConfirmAdd: (payload: {
    product: CustomizerMenuProduct;
    quantity: number;
    unitPriceRon: number;
    selectedOptionIds: string[];
    removedIngredients: string[];
    customizationSummary: string;
    notes: string;
  }) => void;
}

export default function ProductCustomizerModal({
  product,
  onClose,
  onConfirmAdd,
}: ProductCustomizerModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  // Map groupName -> array of selected option IDs (supports both single and multi-select)
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [removedIngredients, setRemovedIngredients] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [itemNotes, setItemNotes] = useState('');

  const isBeverageMode = useMemo(() => {
    if (!product) return true;
    return (
      product.categorySlug === 'coffee' ||
      product.categorySlug === 'drinks' ||
      product.prepStationType === 'COFFEE_BAR'
    );
  }, [product]);

  const optionGroups = useMemo(() => {
    if (!product) return [];
    const map = new Map<
      string,
      { allowMultiple: boolean; maxSelections: number; options: CustomizerProductOption[] }
    >();
    for (const opt of product.options) {
      const existing = map.get(opt.groupName);
      if (existing) {
        existing.options.push(opt);
        if (opt.allowMultiple) existing.allowMultiple = true;
        if ((opt.maxSelections || 1) > existing.maxSelections) {
          existing.maxSelections = opt.maxSelections || 1;
        }
      } else {
        map.set(opt.groupName, {
          allowMultiple: Boolean(opt.allowMultiple),
          maxSelections: opt.maxSelections || (opt.allowMultiple ? 3 : 1),
          options: [opt],
        });
      }
    }
    return Array.from(map.entries()).map(([groupName, meta]) => ({
      groupName,
      ...meta,
    }));
  }, [product]);

  const removableList = useMemo(() => {
    if (!product) return [];
    const raw = (product.removableIngredients || '').trim();
    if (raw) {
      return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    // For food items without explicit removable list, allow removing secondary ingredients
    if (!isBeverageMode && product.ingredients) {
      return product.ingredients
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(1); // Keep primary base intact
    }
    return [];
  }, [product, isBeverageMode]);

  useEffect(() => {
    if (!product) {
      if (dialogRef.current?.open) dialogRef.current.close();
      return;
    }

    // Initialize defaults: first item selected for single-select groups; empty for multi-select extras
    const initial: Record<string, string[]> = {};
    for (const grp of optionGroups) {
      if (!grp.allowMultiple && grp.options.length > 0) {
        initial[grp.groupName] = [grp.options[0].id];
      } else {
        initial[grp.groupName] = [];
      }
    }
    setSelectedMap(initial);
    setRemovedIngredients([]);
    setQuantity(1);
    setItemNotes('');

    requestAnimationFrame(() => {
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
    });
  }, [product, optionGroups]);

  const handleSelectOption = (
    groupName: string,
    optionId: string,
    allowMultiple: boolean,
    maxSelections: number
  ) => {
    setSelectedMap((prev) => {
      const current = prev[groupName] || [];
      if (!allowMultiple) {
        return { ...prev, [groupName]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [groupName]: current.filter((id) => id !== optionId) };
      }
      if (current.length >= maxSelections) {
        return prev;
      }
      return { ...prev, [groupName]: [...current, optionId] };
    });
  };

  const toggleRemovedIngredient = (ing: string) => {
    setRemovedIngredients((prev) =>
      prev.includes(ing) ? prev.filter((x) => x !== ing) : [...prev, ing]
    );
  };

  const allSelectedOptionIds = useMemo(
    () => Object.values(selectedMap).flat().filter(Boolean),
    [selectedMap]
  );

  const selectedOptionObjects = useMemo(() => {
    if (!product) return [];
    const set = new Set(allSelectedOptionIds);
    return product.options.filter((o) => set.has(o.id));
  }, [product, allSelectedOptionIds]);

  const optionsDeltaRon = useMemo(
    () =>
      Number(
        selectedOptionObjects.reduce((sum, o) => sum + o.priceDeltaRon, 0).toFixed(2)
      ),
    [selectedOptionObjects]
  );

  const unitPriceRon = useMemo(() => {
    if (!product) return 0;
    return Number((product.priceRon + optionsDeltaRon).toFixed(2));
  }, [product, optionsDeltaRon]);

  const totalLinePriceRon = useMemo(
    () => Number((unitPriceRon * quantity).toFixed(2)),
    [unitPriceRon, quantity]
  );

  if (!product) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parts: string[] = [];
    for (const grp of optionGroups) {
      const chosenIds = selectedMap[grp.groupName] || [];
      if (chosenIds.length === 0) continue;
      const names = grp.options
        .filter((o) => chosenIds.includes(o.id))
        .map(
          (o) =>
            `${o.optionName}${o.priceDeltaRon > 0 ? ` (+${o.priceDeltaRon} RON)` : ''}`
        );
      if (names.length > 0) {
        parts.push(`${grp.groupName}: ${names.join(', ')}`);
      }
    }

    if (removedIngredients.length > 0) {
      parts.push(`NO / FĂRĂ: ${removedIngredients.join(', ')}`);
    }

    onConfirmAdd({
      product,
      quantity,
      unitPriceRon,
      selectedOptionIds: allSelectedOptionIds,
      removedIngredients,
      customizationSummary: parts.join(' • '),
      notes: itemNotes.trim(),
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="product-customizer-title"
      onClose={onClose}
      className="m-auto w-full max-w-2xl rounded-3xl bg-[#0b0b12] text-white border border-white/15 p-0 shadow-2xl max-h-[90vh] overflow-hidden"
    >
      <form onSubmit={handleSubmit} className="flex flex-col max-h-[90vh]">
        {/* Sticky Luxury Header */}
        <div className="p-5 sm:p-6 border-b border-white/10 bg-[#0f0f18] flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-black border border-white/10 shrink-0">
              <Image
                src={product.imageUrl || '/menu_espresso_turbo.png'}
                alt={product.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full metallic-badge font-mono text-[10px] font-bold uppercase tracking-wider">
                {isBeverageMode ? <Coffee size={11} /> : <ChefHat size={11} />}
                <span>
                  {isBeverageMode
                    ? 'Coffee & Beverage Customizer'
                    : 'Culinary & Ingredient Customizer'}
                </span>
              </div>
              <h2
                id="product-customizer-title"
                className="font-orbitron text-base sm:text-lg font-black uppercase text-white truncate mt-1"
              >
                {product.name}
              </h2>
              <p className="text-xs text-white/60 font-mono">
                Base {product.priceRon.toFixed(2)} RON
                {optionsDeltaRon > 0
                  ? ` + Customizations ${optionsDeltaRon.toFixed(2)} RON = ${unitPriceRon.toFixed(2)} RON / unit`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close customizer"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Customizer Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Ingredients, Allergens & Nutritional Telemetry */}
          <div className="p-4 rounded-2xl bg-black/55 border border-white/10 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white/90">
                <Info size={13} className="text-racing-red" />
                Recipe, Allergens &amp; Nutritional Profile
              </span>
              {product.calories !== null && (
                <span className="font-mono text-[11px] text-amber-200/90 inline-flex items-center gap-1">
                  <Flame size={12} className="text-racing-red" />
                  {product.calories} kcal
                  {product.proteinG !== null && product.proteinG !== undefined
                    ? ` • ${product.proteinG}g P`
                    : ''}
                  {product.carbsG !== null && product.carbsG !== undefined
                    ? ` • ${product.carbsG}g C`
                    : ''}
                  {product.fatG !== null && product.fatG !== undefined
                    ? ` • ${product.fatG}g F`
                    : ''}
                  {product.caffeineMg ? ` • ${product.caffeineMg}mg Caf` : ''}
                </span>
              )}
            </div>
            <p className="text-white/65 leading-relaxed">{product.ingredients}</p>
            <p className="font-mono text-[11px] text-amber-300/90">
              Allergens: {product.allergens}
            </p>
          </div>

          {/* Food Customizer: Removable Ingredients ("Fără / Remove") */}
          {removableList.length > 0 && (
            <fieldset className="space-y-2.5">
              <legend className="flex items-center justify-between w-full font-orbitron text-xs font-bold uppercase tracking-wider text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <MinusCircle size={14} className="text-amber-400" />
                  Remove Ingredients (Fără — Optional, 0 RON)
                </span>
                {removedIngredients.length > 0 && (
                  <span className="font-mono text-[10px] text-amber-300">
                    {removedIngredients.length} removed
                  </span>
                )}
              </legend>
              <div className="flex flex-wrap gap-2">
                {removableList.map((ing) => {
                  const isRemoved = removedIngredients.includes(ing);
                  return (
                    <button
                      key={ing}
                      type="button"
                      onClick={() => toggleRemovedIngredient(ing)}
                      aria-pressed={isRemoved}
                      className={`px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                        isRemoved
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 line-through'
                          : 'bg-black/45 border-white/10 text-white/75 hover:border-white/25'
                      }`}
                    >
                      <span>{isRemoved ? `No ${ing}` : ing}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Option Groups (Single & Multi-Select) */}
          {optionGroups.map((grp) => {
            const chosenIds = selectedMap[grp.groupName] || [];
            return (
              <fieldset key={grp.groupName} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <legend className="font-orbitron text-xs font-bold uppercase tracking-wider text-white/90 flex items-center gap-1.5">
                    {grp.allowMultiple ? (
                      <PlusCircle size={13} className="text-racing-red" />
                    ) : (
                      <Sparkles size={13} className="text-amber-300" />
                    )}
                    <span>{grp.groupName}</span>
                  </legend>
                  <span className="font-mono text-[10px] text-white/45 uppercase">
                    {grp.allowMultiple
                      ? `Optional • Up to ${grp.maxSelections} (${chosenIds.length}/${grp.maxSelections})`
                      : 'Select 1'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {grp.options.map((opt) => {
                    const checked = chosenIds.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          handleSelectOption(
                            grp.groupName,
                            opt.id,
                            grp.allowMultiple,
                            grp.maxSelections
                          )
                        }
                        aria-pressed={checked}
                        className={`px-3.5 py-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          checked
                            ? 'bg-racing-red/15 border-racing-red text-white shadow-[0_0_16px_rgba(225,6,0,0.2)]'
                            : 'bg-black/40 border-white/10 text-white/75 hover:border-white/25'
                        }`}
                      >
                        <span className="flex items-center gap-2 text-xs font-medium min-w-0">
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                              checked
                                ? 'bg-racing-red border-racing-red text-white'
                                : 'border-white/25 bg-black/40'
                            }`}
                          >
                            {checked && <Check size={11} />}
                          </span>
                          <span className="truncate">{opt.optionName}</span>
                        </span>
                        <span
                          className={`font-mono text-[11px] shrink-0 ${
                            opt.priceDeltaRon > 0 ? 'text-amber-300 font-bold' : 'text-white/45'
                          }`}
                        >
                          {opt.priceDeltaRon > 0 ? `+${opt.priceDeltaRon} RON` : 'Included'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          {/* Special Preparation Notes */}
          <div>
            <label
              htmlFor="customizer-notes"
              className="block font-orbitron text-xs font-bold uppercase tracking-wider text-white/85 mb-2"
            >
              Special Barista / Chef Note (Optional)
            </label>
            <input
              id="customizer-notes"
              type="text"
              maxLength={180}
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
              placeholder={
                isBeverageMode
                  ? 'e.g., Serve in preheated porcelain cup, light foam...'
                  : 'e.g., Well toasted, dressing on the side, allergy alert...'
              }
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white focus:outline-none focus:border-racing-red"
            />
          </div>
        </div>

        {/* Sticky Footer with Quantity Stepper & Live Auto-Calculated Total */}
        <div className="p-5 sm:p-6 border-t border-white/10 bg-[#0f0f18] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <span className="font-mono text-xs uppercase text-white/60 sm:sr-only">Quantity</span>
            <div className="inline-flex items-center gap-3 rounded-xl bg-black/70 border border-white/15 px-3 py-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-1 text-white/75 hover:text-white cursor-pointer"
              >
                <Minus size={15} />
              </button>
              <span className="font-orbitron text-sm font-black w-6 text-center">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                aria-label="Increase quantity"
                className="p-1 text-white/75 hover:text-white cursor-pointer"
              >
                <Plus size={15} />
              </button>
            </div>
            <div className="text-xs font-mono text-white/60">
              <div>Unit: <strong className="text-white">{unitPriceRon.toFixed(2)} RON</strong></div>
              {optionsDeltaRon > 0 && (
                <div className="text-emerald-400">+{optionsDeltaRon.toFixed(2)} RON extras</div>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="flex-1 sm:max-w-xs min-h-[50px] py-3.5 px-6 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest cursor-pointer shadow-[0_0_24px_rgba(225,6,0,0.35)]"
          >
            Add to Cart • {totalLinePriceRon.toFixed(2)} RON
          </button>
        </div>
      </form>
    </dialog>
  );
}
