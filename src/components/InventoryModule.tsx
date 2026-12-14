import React, { useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { InventoryItem } from '../types';
import { formatUGX } from '../utils/eduflowLogic';

interface InventoryModuleProps {
  inventory: InventoryItem[];
  setInventory: React.Dispatch<React.SetStateAction<InventoryItem[]>>;
  onToast: (msg: string) => void;
  darkMode: boolean;
}

export const InventoryModule: React.FC<InventoryModuleProps> = ({
  inventory,
  setInventory,
  onToast,
  darkMode,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('Stationery');
  const [qty, setQty] = useState('50');
  const [cost, setCost] = useState('5000');
  const [location, setLocation] = useState('Main Store');

  const totalValue = inventory.reduce((s, item) => s + item.quantity * item.unitCost, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">School Stores &amp; Assets</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total store valuation:{' '}
            <strong className="tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatUGX(totalValue)}
            </strong>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-500" />
            Add Store Item
          </h3>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Item name"
            className={`w-full px-3 py-2 rounded-xl border text-xs ${
              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
            }`}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as InventoryItem['category'])}
            className={`w-full px-3 py-2 rounded-xl border text-xs ${
              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <option value="Stationery">Stationery</option>
            <option value="Lab Equipment">Lab Equipment</option>
            <option value="Furniture">Furniture</option>
            <option value="Sports">Sports</option>
            <option value="IT">IT</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="Quantity"
              className={`px-3 py-2 rounded-xl border text-xs tabular-nums ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <input
              type="number"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="Unit Cost (UGX)"
              className={`px-3 py-2 rounded-xl border text-xs tabular-nums ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Storage Location"
            className={`w-full px-3 py-2 rounded-xl border text-xs ${
              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
            }`}
          />
          <button
            type="button"
            onClick={() => {
              if (!name.trim()) return;
              setInventory((prev) => [
                {
                  id: `inv-${Date.now()}`,
                  itemName: name.trim(),
                  category,
                  quantity: Number(qty) || 1,
                  unitCost: Number(cost) || 0,
                  location: location.trim(),
                  condition: 'Good',
                },
                ...prev,
              ]);
              setName('');
              onToast('Store item added');
            }}
            className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>

        <div
          className={`lg:col-span-8 rounded-2xl border p-5 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3 text-right">Qty</th>
                  <th className="py-2 pr-3 text-right">Total Value</th>
                  <th className="py-2">Condition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {inventory.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-medium">{item.itemName}</td>
                    <td className="py-2.5 pr-3">{item.category}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{item.location}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold">{item.quantity}</td>
                    <td className="py-2.5 pr-3 text-right font-bold">
                      {formatUGX(item.quantity * item.unitCost)}
                    </td>
                    <td className="py-2.5 text-emerald-600 font-semibold">{item.condition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
