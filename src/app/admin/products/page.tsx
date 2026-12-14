'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Check, Edit3, EyeOff, FolderPlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

export default function AdminMenuManagementPage() {
  const { activeLocationId, activeLocation } = useLocation();
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create / Edit Product State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [priceRon, setPriceRon] = useState(22);
  const [imageUrl, setImageUrl] = useState('/menu_espresso_turbo.png');
  const [ingredients, setIngredients] = useState('100% Specialty Arabica Coffee, Filtered Water');
  const [allergens, setAllergens] = useState('None');
  const [telemetryCode, setTelemetryCode] = useState('9.2 BAR • 93°C');
  const [prepStationType, setPrepStationType] = useState<'COFFEE_BAR' | 'KITCHEN' | 'PASTRY_BAR'>('COFFEE_BAR');
  const [removableIngredients, setRemovableIngredients] = useState('');
  const [calories, setCalories] = useState<string>('140');
  const [proteinG, setProteinG] = useState<string>('4');
  const [carbsG, setCarbsG] = useState<string>('12');
  const [fatG, setFatG] = useState<string>('5');
  const [caffeineMg, setCaffeineMg] = useState<string>('145');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSpecial, setIsSpecial] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [isSeasonal, setIsSeasonal] = useState(false);
  const [isRecommended, setIsRecommended] = useState(false);
  const [customOptions, setCustomOptions] = useState<
    Array<{ groupName: string; optionName: string; priceDeltaRon: number; allowMultiple: boolean; maxSelections: number }>
  >([]);
  const [uploading, setUploading] = useState(false);

  // New Category Modal
  const [showCatForm, setShowCatForm] = useState(false);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');

  const loadMenu = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ includeUnavailable: 'true' });
      if (activeLocationId) q.set('locationId', activeLocationId);
      const res = await fetch(`/api/v1/menu?${q.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      setCategories(data.categories || []);
      setProducts(data.products || []);
      if (!categoryId && data.categories?.[0]?.id) {
        setCategoryId(data.categories[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeLocationId]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/v1/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        setImageUrl(data.imageUrl);
        setFeedback(`Uploaded image to local storage: ${data.imageUrl}`);
      } else {
        setFeedback(data.error || 'Image upload failed.');
      }
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setShortDescription('');
    setDescription('');
    setPriceRon(22);
    setImageUrl('/menu_espresso_turbo.png');
    setIngredients('100% Specialty Arabica Coffee, Filtered Water');
    setAllergens('None');
    setTelemetryCode('9.2 BAR • 93°C');
    setPrepStationType('COFFEE_BAR');
    setRemovableIngredients('');
    setCalories('');
    setProteinG('');
    setCarbsG('');
    setFatG('');
    setCaffeineMg('');
    setIsFeatured(false);
    setIsSpecial(false);
    setIsBestseller(false);
    setIsNew(false);
    setIsSeasonal(false);
    setIsRecommended(false);
    setCustomOptions([]);
    setShowForm(false);
  };

  const openEdit = (p: any) => {
    setEditingId(p.id);
    setCategoryId(p.categoryId);
    setName(p.name);
    setShortDescription(p.shortDescription);
    setDescription(p.description);
    setPriceRon(p.priceRon);
    setImageUrl(p.imageUrl);
    setIngredients(p.ingredients);
    setAllergens(p.allergens);
    setTelemetryCode(p.telemetryCode || '');
    setPrepStationType(p.prepStationType || 'COFFEE_BAR');
    setRemovableIngredients(p.removableIngredients || '');
    setCalories(p.calories !== null && p.calories !== undefined ? String(p.calories) : '');
    setProteinG(p.proteinG !== null && p.proteinG !== undefined ? String(p.proteinG) : '');
    setCarbsG(p.carbsG !== null && p.carbsG !== undefined ? String(p.carbsG) : '');
    setFatG(p.fatG !== null && p.fatG !== undefined ? String(p.fatG) : '');
    setCaffeineMg(p.caffeineMg !== null && p.caffeineMg !== undefined ? String(p.caffeineMg) : '');
    setIsFeatured(Boolean(p.isFeatured));
    setIsSpecial(Boolean(p.isSpecial));
    setIsBestseller(Boolean(p.isBestseller));
    setIsNew(Boolean(p.isNew));
    setIsSeasonal(Boolean(p.isSeasonal));
    setIsRecommended(Boolean(p.isRecommended));
    setCustomOptions(
      (p.options || []).map((o: any) => ({
        groupName: o.groupName,
        optionName: o.optionName,
        priceDeltaRon: Number(o.priceDeltaRon) || 0,
        allowMultiple: Boolean(o.allowMultiple),
        maxSelections: Number(o.maxSelections) || 1,
      }))
    );
    setShowForm(true);
  };

  const loadCoffeePreset = () => {
    setPrepStationType('COFFEE_BAR');
    setCustomOptions([
      { groupName: 'Coffee Type', optionName: 'House Telemetry Blend', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Coffee Type', optionName: 'Single-Origin Ethiopia', priceDeltaRon: 4, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Espresso Shots', optionName: 'Double Shot (18g)', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Espresso Shots', optionName: 'Triple Shot (+9g)', priceDeltaRon: 5, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Milk Type', optionName: 'Whole Jersey Milk', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Milk Type', optionName: 'Barista Oat Milk', priceDeltaRon: 4, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Drink Size', optionName: 'Regular (240ml)', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Drink Size', optionName: 'Large (350ml)', priceDeltaRon: 5, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Temperature', optionName: 'Hot (62°C)', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Temperature', optionName: 'Over Crystal Ice', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Syrups', optionName: 'Madagascar Vanilla', priceDeltaRon: 3, allowMultiple: true, maxSelections: 3 },
      { groupName: 'Syrups', optionName: 'Salted Caramel', priceDeltaRon: 3, allowMultiple: true, maxSelections: 3 },
      { groupName: 'Toppings', optionName: 'Raw Cacao Dust', priceDeltaRon: 0, allowMultiple: true, maxSelections: 3 },
      { groupName: 'Extra Ingredients', optionName: 'Velvet Cold Foam', priceDeltaRon: 5, allowMultiple: true, maxSelections: 3 },
    ]);
  };

  const loadFoodPreset = () => {
    setPrepStationType('KITCHEN');
    setCustomOptions([
      { groupName: 'Base Ingredient Choice', optionName: 'Artisan Sourdough Base', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Base Ingredient Choice', optionName: 'Gluten-Free Seeded Loaf', priceDeltaRon: 6, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Extra Ingredients', optionName: 'Fresh Pugliese Burrata', priceDeltaRon: 12, allowMultiple: true, maxSelections: 5 },
      { groupName: 'Extra Ingredients', optionName: 'Sliced Hass Avocado', priceDeltaRon: 8, allowMultiple: true, maxSelections: 5 },
      { groupName: 'Side Garnish', optionName: 'Standard Bistro Plating', priceDeltaRon: 0, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Side Garnish', optionName: 'Rosemary Sea-Salt Fries', priceDeltaRon: 8, allowMultiple: false, maxSelections: 1 },
      { groupName: 'Sauces', optionName: 'Roasted Garlic Truffle Aioli', priceDeltaRon: 4, allowMultiple: true, maxSelections: 3 },
      { groupName: 'Sauces', optionName: 'Pistachio Basil Pesto', priceDeltaRon: 5, allowMultiple: true, maxSelections: 3 },
    ]);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const method = editingId ? 'PATCH' : 'POST';
    const sharedFields = {
      categoryId,
      name,
      shortDescription,
      description,
      priceRon: Number(priceRon),
      imageUrl,
      ingredients,
      allergens,
      telemetryCode,
      prepStationType,
      removableIngredients,
      calories: calories === '' ? null : Number(calories),
      proteinG: proteinG === '' ? null : Number(proteinG),
      carbsG: carbsG === '' ? null : Number(carbsG),
      fatG: fatG === '' ? null : Number(fatG),
      caffeineMg: caffeineMg === '' ? null : Number(caffeineMg),
      isFeatured,
      isSpecial,
      isBestseller,
      isNew,
      isSeasonal,
      isRecommended,
      options: customOptions.filter((o) => o.groupName.trim() && o.optionName.trim()),
    };

    const payload = editingId
      ? { id: editingId, ...sharedFields }
      : { ...sharedFields, isAvailable: true };

    const res = await fetch('/api/v1/menu', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback(editingId ? `Updated "${name}".` : `Created "${name}" (${priceRon} RON).`);
      resetForm();
      await loadMenu();
    } else {
      setFeedback(data.error || 'Could not save product.');
    }
  };

  const handleToggleAvailable = async (p: any) => {
    await fetch('/api/v1/menu', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: p.id,
        locationId: activeLocationId,
        locationAvailable: !p.isAvailable,
      }),
    });
    await loadMenu();
  };

  const handleDelete = async (p: any) => {
    const res = await fetch(`/api/v1/menu?id=${encodeURIComponent(p.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    setFeedback(data.message || `Removed "${p.name}".`);
    await loadMenu();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'category',
        name: catName,
        slug: catSlug || catName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        sortOrder: categories.length + 1,
      }),
    });
    if (res.ok) {
      setCatName('');
      setCatSlug('');
      setShowCatForm(false);
      await loadMenu();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">Menu Management (RON)</h1>
          <p className="text-xs text-white/60 mt-1">
            Create/edit products, upload local images, adjust RON prices, manage categories, and toggle availability for {activeLocation?.shortName}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setShowCatForm((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron font-bold uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus size={14} className="text-racing-red" />
            <span>+ Category</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white text-xs font-orbitron font-bold uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            <span>+ New Product</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-zinc-900 border border-racing-red/40 text-xs text-white">
          {feedback}
        </div>
      )}

      {showCatForm && (
        <form
          onSubmit={handleCreateCategory}
          className="rounded-2xl bg-zinc-900 border border-white/15 p-5 flex flex-wrap items-end gap-4"
        >
          <div>
            <label htmlFor="cat-name" className="block text-xs uppercase text-white/70 mb-1">Category Name *</label>
            <input
              id="cat-name"
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Seasonal Roasts"
              className="min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </div>
          <div>
            <label htmlFor="cat-slug" className="block text-xs uppercase text-white/70 mb-1">URL Slug</label>
            <input
              id="cat-slug"
              type="text"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              placeholder="seasonal-roasts"
              className="min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer"
          >
            Save Category
          </button>
        </form>
      )}

      {/* Product Create / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveProduct}
          className="rounded-3xl bg-zinc-900 border border-racing-red/40 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-orbitron text-base font-bold uppercase">
              {editingId ? 'Edit Product' : 'Create New Menu Product'}
            </h2>
            <button type="button" onClick={resetForm} className="text-white/60 hover:text-white cursor-pointer">
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pr-name" className="block text-xs uppercase text-white/75 mb-1">Product Name *</label>
              <input
                id="pr-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="pr-cat" className="block text-xs uppercase text-white/75 mb-1">Category *</label>
              <select
                id="pr-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pr-price" className="block text-xs uppercase text-white/75 mb-1">Price (RON) *</label>
              <input
                id="pr-price"
                type="number"
                step="0.5"
                min={1}
                required
                value={priceRon}
                onChange={(e) => setPriceRon(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pr-short" className="block text-xs uppercase text-white/75 mb-1">Short Summary *</label>
              <input
                id="pr-short"
                type="text"
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="pr-img" className="block text-xs uppercase text-white/75 mb-1">
                Product Image (Path or Upload Local File)
              </label>
              <div className="flex gap-2">
                <input
                  id="pr-img"
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs font-mono text-white"
                />
                <label className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload size={13} className="text-racing-red" />
                  <span>{uploading ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="pr-desc" className="block text-xs uppercase text-white/75 mb-1">Full Description *</label>
            <textarea
              id="pr-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pr-ing" className="block text-xs uppercase text-white/75 mb-1">Ingredients *</label>
              <input
                id="pr-ing"
                type="text"
                required
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="pr-all" className="block text-xs uppercase text-white/75 mb-1">Allergens *</label>
              <input
                id="pr-all"
                type="text"
                required
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="pr-tel" className="block text-xs uppercase text-white/75 mb-1">Telemetry Badge</label>
              <input
                id="pr-tel"
                type="text"
                value={telemetryCode}
                onChange={(e) => setTelemetryCode(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
          </div>

          {/* Nutritional Macros, Prep Station & Removable Ingredients */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <label className="block text-[11px] uppercase text-white/70 mb-1">Station</label>
              <select
                value={prepStationType}
                onChange={(e) => setPrepStationType(e.target.value as any)}
                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              >
                <option value="COFFEE_BAR">Coffee Bar</option>
                <option value="KITCHEN">Hot Kitchen</option>
                <option value="PASTRY_BAR">Pastry Bar</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase text-white/70 mb-1">Calories (kcal)</label>
              <input
                type="number"
                min={0}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase text-white/70 mb-1">Protein (g)</label>
              <input
                type="number"
                min={0}
                value={proteinG}
                onChange={(e) => setProteinG(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase text-white/70 mb-1">Carbs (g)</label>
              <input
                type="number"
                min={0}
                value={carbsG}
                onChange={(e) => setCarbsG(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase text-white/70 mb-1">Fat (g)</label>
              <input
                type="number"
                min={0}
                value={fatG}
                onChange={(e) => setFatG(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase text-white/70 mb-1">Caffeine (mg)</label>
              <input
                type="number"
                min={0}
                value={caffeineMg}
                onChange={(e) => setCaffeineMg(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase text-white/75 mb-1">
              Removable Ingredients for Food Customizer (Comma-separated, 0 RON to remove)
            </label>
            <input
              type="text"
              value={removableIngredients}
              onChange={(e) => setRemovableIngredients(e.target.value)}
              placeholder="e.g., Arugula, Prosciutto Crudo, Truffle Sauce, Chives"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </div>

          {/* Smart Menu Badges */}
          <div className="flex flex-wrap items-center gap-5 pt-1">
            {[
              { label: 'Featured on Home', val: isFeatured, set: setIsFeatured },
              { label: 'Recommended', val: isRecommended, set: setIsRecommended },
              { label: 'Bestseller', val: isBestseller, set: setIsBestseller },
              { label: 'New Arrival', val: isNew, set: setIsNew },
              { label: 'Seasonal', val: isSeasonal, set: setIsSeasonal },
              { label: 'Race Weekend Special', val: isSpecial, set: setIsSpecial },
            ].map((b) => (
              <label key={b.label} className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={b.val}
                  onChange={(e) => b.set(e.target.checked)}
                  className="accent-[#E10600]"
                />
                <span>{b.label}</span>
              </label>
            ))}
          </div>

          {/* Coffee / Food Customizer Options Builder */}
          <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-orbitron text-xs font-bold uppercase text-amber-200">
                Customizer Option Groups ({customOptions.length} options)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={loadCoffeePreset}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-mono text-white cursor-pointer"
                >
                  Load Coffee Customizer Preset
                </button>
                <button
                  type="button"
                  onClick={loadFoodPreset}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-mono text-white cursor-pointer"
                >
                  Load Food Customizer Preset
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCustomOptions((prev) => [
                      ...prev,
                      { groupName: 'Extra Ingredients', optionName: '', priceDeltaRon: 4, allowMultiple: true, maxSelections: 3 },
                    ])
                  }
                  className="px-2.5 py-1 rounded-lg bg-racing-red text-[11px] font-orbitron font-bold uppercase text-white cursor-pointer"
                >
                  + Add Option
                </button>
              </div>
            </div>

            {customOptions.length > 0 && (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {customOptions.map((opt, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                    <input
                      type="text"
                      value={opt.groupName}
                      onChange={(e) =>
                        setCustomOptions((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, groupName: e.target.value } : x))
                        )
                      }
                      placeholder="Group (e.g. Milk Type)"
                      className="col-span-4 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-white"
                    />
                    <input
                      type="text"
                      value={opt.optionName}
                      onChange={(e) =>
                        setCustomOptions((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, optionName: e.target.value } : x))
                        )
                      }
                      placeholder="Option (e.g. Barista Oat Milk)"
                      className="col-span-4 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-white"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={opt.priceDeltaRon}
                      onChange={(e) =>
                        setCustomOptions((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, priceDeltaRon: Number(e.target.value) } : x))
                        )
                      }
                      title="+RON Price Delta"
                      className="col-span-2 px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/10 font-mono text-white"
                    />
                    <label className="col-span-1 flex items-center justify-center gap-1 text-[10px] text-white/70 cursor-pointer" title="Allow Multiple Selections">
                      <input
                        type="checkbox"
                        checked={opt.allowMultiple}
                        onChange={(e) =>
                          setCustomOptions((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, allowMultiple: e.target.checked, maxSelections: e.target.checked ? 3 : 1 }
                                : x
                            )
                          )
                        }
                        className="accent-[#E10600]"
                      />
                      Multi
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomOptions((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 p-1.5 text-white/50 hover:text-red-400 flex justify-center cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase cursor-pointer"
          >
            {editingId ? 'Save Changes' : 'Publish Product'}
          </button>
        </form>
      )}

      {/* Products Table */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Menu products catalog"
        className="overflow-x-auto rounded-3xl bg-zinc-900/85 border border-white/10"
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-black/60 font-orbitron text-[10px] uppercase tracking-wider text-white/65">
            <tr>
              <th className="py-3.5 px-4">Product</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Price (RON)</th>
              <th className="py-3.5 px-4">Allergens</th>
              <th className="py-3.5 px-4">Venue Availability</th>
              <th className="py-3.5 px-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-white/50">
                  Loading menu catalog...
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-white/5">
                  <th className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-black shrink-0">
                        <Image
                          src={p.imageUrl || '/menu_espresso_turbo.png'}
                          alt={p.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <div className="font-orbitron font-bold text-white uppercase">{p.name}</div>
                        <div className="text-[11px] text-white/50 font-normal line-clamp-1">
                          {p.shortDescription}
                        </div>
                      </div>
                    </div>
                  </th>
                  <td className="py-3.5 px-4 font-mono">{p.categoryName}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-racing-red">
                    {p.priceRon} RON
                  </td>
                  <td className="py-3.5 px-4 text-white/65">{p.allergens}</td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailable(p)}
                      className={`px-3 py-1 rounded-full font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                        p.isAvailable
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {p.isAvailable ? <Check size={11} /> : <EyeOff size={11} />}
                      <span>{p.isAvailable ? 'Available' : 'Unavailable'}</span>
                    </button>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        title="Edit Product"
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        title="Delete / Archive Product"
                        className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-red-300 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
