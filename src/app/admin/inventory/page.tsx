'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, RefreshCw, Save } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

export default function AdminInventoryPage() {
  const { activeLocationId, activeLocation } = useLocation();
  const [items, setItems] = useState<any[]>([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, { stockQuantity: number; minStockLevel: number }>>({});

  // Add new SKU
  const [showAdd, setShowAdd] = useState(false);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Coffee Beans');
  const [unit, setUnit] = useState('g');
  const [stockQuantity, setStockQuantity] = useState(1000);
  const [minStockLevel, setMinStockLevel] = useState(250);

  const loadInventory = useCallback(async () => {
    if (!activeLocationId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/inventory?locationId=${activeLocationId}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      const loaded = data.items || [];
      setItems(loaded);
      setLowStockCount(data.lowStockCount || 0);

      const initDrafts: Record<string, { stockQuantity: number; minStockLevel: number }> = {};
      loaded.forEach((it: any) => {
        initDrafts[it.id] = {
          stockQuantity: it.stockQuantity,
          minStockLevel: it.minStockLevel,
        };
      });
      setDrafts(initDrafts);
    } finally {
      setLoading(false);
    }
  }, [activeLocationId]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const handleSaveRow = async (id: string) => {
    const d = drafts[id];
    if (!d) return;
    await fetch('/api/v1/inventory', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        stockQuantity: Number(d.stockQuantity),
        minStockLevel: Number(d.minStockLevel),
      }),
    });
    await loadInventory();
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId: activeLocationId,
        sku,
        name,
        category,
        unit,
        stockQuantity: Number(stockQuantity),
        minStockLevel: Number(minStockLevel),
      }),
    });
    if (res.ok) {
      setSku('');
      setName('');
      setShowAdd(false);
      await loadInventory();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            Inventory &amp; Stock Control
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Stock automatically deducts on new orders at {activeLocation?.shortName}. Configure minimum levels for automatic low-stock alerts.
          </p>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={loadInventory}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className="text-racing-red" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white text-xs font-orbitron font-bold uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            Add Stock SKU
          </button>
        </div>
      </div>

      {lowStockCount > 0 && (
        <div
          role="alert"
          className="rounded-2xl bg-racing-red/15 border border-racing-red p-4 flex items-center gap-3 text-xs"
        >
          <AlertTriangle className="text-racing-red shrink-0" size={20} />
          <span>
            <strong>{lowStockCount} inventory item(s)</strong> at {activeLocation?.shortName} are at or below minimum stock thresholds. Restock promptly.
          </span>
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreateItem}
          className="rounded-3xl bg-zinc-900 border border-racing-red/40 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
        >
          <div>
            <label htmlFor="inv-sku" className="block text-xs uppercase text-white/70 mb-1">SKU *</label>
            <input
              id="inv-sku"
              type="text"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="INV-SYRUP-VAN"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </div>
          <div className="lg:col-span-2">
            <label htmlFor="inv-name" className="block text-xs uppercase text-white/70 mb-1">Item Name *</label>
            <input
              id="inv-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Madagascar Vanilla Bean Syrup"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </div>
          <div>
            <label htmlFor="inv-unit" className="block text-xs uppercase text-white/70 mb-1">Unit *</label>
            <select
              id="inv-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            >
              <option value="g">g (grams)</option>
              <option value="ml">ml</option>
              <option value="pcs">pcs</option>
              <option value="portions">portions</option>
            </select>
          </div>
          <div>
            <label htmlFor="inv-qty" className="block text-xs uppercase text-white/70 mb-1">Initial Stock *</label>
            <input
              id="inv-qty"
              type="number"
              min={0}
              value={stockQuantity}
              onChange={(e) => setStockQuantity(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer"
          >
            Create SKU
          </button>
        </form>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label="Inventory items table"
        className="overflow-x-auto rounded-3xl bg-zinc-900/85 border border-white/10"
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-black/60 font-orbitron text-[10px] uppercase tracking-wider text-white/65">
            <tr>
              <th className="py-3.5 px-4">SKU / Item</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Current Stock</th>
              <th className="py-3.5 px-4">Min Threshold</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-white/50">
                  Loading inventory...
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const d = drafts[item.id] || {
                  stockQuantity: item.stockQuantity,
                  minStockLevel: item.minStockLevel,
                };
                return (
                  <tr key={item.id} className={item.isLowStock ? 'bg-racing-red/5' : 'hover:bg-white/5'}>
                    <th className="py-3.5 px-4">
                      <div className="font-semibold text-white">{item.name}</div>
                      <div className="font-mono text-[10px] text-white/45">{item.sku}</div>
                    </th>
                    <td className="py-3.5 px-4 text-white/70">{item.category}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          aria-label={`Current stock for ${item.name}`}
                          value={d.stockQuantity}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...d, stockQuantity: Number(e.target.value) },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/15 font-mono text-white"
                        />
                        <span className="font-mono text-white/50">{item.unit}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          aria-label={`Minimum stock threshold for ${item.name}`}
                          value={d.minStockLevel}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...d, minStockLevel: Number(e.target.value) },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/15 font-mono text-white"
                        />
                        <span className="font-mono text-white/50">{item.unit}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {item.isLowStock ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-racing-red/20 text-racing-red font-orbitron text-[10px] font-bold uppercase">
                          <AlertTriangle size={11} />
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-orbitron text-[10px] font-bold uppercase">
                          <CheckCircle2 size={11} />
                          Optimal
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleSaveRow(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-racing-red text-white font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Save size={12} />
                        Update
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
