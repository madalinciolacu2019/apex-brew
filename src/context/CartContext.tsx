'use client';

import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { CustomBlendSpecs } from '@/types/customBlend';

export interface Product {
  id: string | number;
  name: string;
  category: string;
  price: number; // Price in RON
  image: string;
  description: string;
  stats?: { intensity: string; heat: string };
  color?: string;
}

export interface CartItem {
  cartLineId: string;
  product: Product;
  quantity: number;
  size?: string;
  selectedOptionIds?: string[];
  removedIngredients?: string[];
  customizationSummary?: string;
  notes?: string;
  isSubscription?: boolean;
  eventDate?: string;
  customSpecs?: CustomBlendSpecs;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
}

function buildLineId(
  productId: string | number,
  selectedOptionIds?: string[],
  removedIngredients?: string[],
  size?: string,
  notes?: string
): string {
  const opts = (selectedOptionIds || []).slice().sort().join(',');
  const rem = (removedIngredients || []).slice().sort().join(',');
  return `${String(productId)}::${opts}::${rem}::${size || ''}::${(notes || '').trim()}`;
}

type CartAction =
  | {
      type: 'ADD_ITEM';
      product: Product;
      quantity?: number;
      size?: string;
      selectedOptionIds?: string[];
      removedIngredients?: string[];
      customizationSummary?: string;
      notes?: string;
      customSpecs?: CustomBlendSpecs;
    }
  | { type: 'REMOVE_LINE'; cartLineId: string }
  | { type: 'REMOVE_ITEM'; productId: string | number; size?: string }
  | { type: 'UPDATE_LINE_QTY'; cartLineId: string; quantity: number }
  | { type: 'UPDATE_QUANTITY'; productId: string | number; quantity: number; size?: string }
  | { type: 'CLEAR_CART' }
  | { type: 'TOGGLE_CART' }
  | { type: 'OPEN_CART' }
  | { type: 'CLOSE_CART' }
  | { type: 'HYDRATE'; items: CartItem[] };

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'HYDRATE': {
      const normalized = action.items
        .filter((i) => i && i.product && i.product.id !== undefined)
        .map((i) => ({
          ...i,
          cartLineId:
            i.cartLineId ||
            buildLineId(i.product.id, i.selectedOptionIds, i.removedIngredients, i.size, i.notes),
        }));
      return { ...state, items: normalized };
    }
    case 'ADD_ITEM': {
      const qty = action.quantity && action.quantity > 0 ? action.quantity : 1;
      const lineId = buildLineId(
        action.product.id,
        action.selectedOptionIds,
        action.removedIngredients,
        action.size,
        action.notes
      );
      const existing = state.items.find((i) => i.cartLineId === lineId);
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.cartLineId === lineId ? { ...i, quantity: i.quantity + qty } : i
          ),
        };
      }
      return {
        ...state,
        items: [
          ...state.items,
          {
            cartLineId: lineId,
            product: action.product,
            quantity: qty,
            size: action.size,
            selectedOptionIds: action.selectedOptionIds || [],
            removedIngredients: action.removedIngredients || [],
            customizationSummary: action.customizationSummary || action.size,
            notes: action.notes,
            customSpecs: action.customSpecs,
          },
        ],
      };
    }
    case 'REMOVE_LINE':
      return {
        ...state,
        items: state.items.filter((i) => i.cartLineId !== action.cartLineId),
      };
    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter((i) => String(i.product.id) !== String(action.productId)),
      };
    case 'UPDATE_LINE_QTY': {
      if (action.quantity <= 0) {
        return {
          ...state,
          items: state.items.filter((i) => i.cartLineId !== action.cartLineId),
        };
      }
      return {
        ...state,
        items: state.items.map((i) =>
          i.cartLineId === action.cartLineId ? { ...i, quantity: action.quantity } : i
        ),
      };
    }
    case 'UPDATE_QUANTITY': {
      if (action.quantity <= 0) {
        return {
          ...state,
          items: state.items.filter((i) => String(i.product.id) !== String(action.productId)),
        };
      }
      return {
        ...state,
        items: state.items.map((i) =>
          String(i.product.id) === String(action.productId)
            ? { ...i, quantity: action.quantity }
            : i
        ),
      };
    }
    case 'CLEAR_CART':
      return { ...state, items: [] };
    case 'TOGGLE_CART':
      return { ...state, isOpen: !state.isOpen };
    case 'OPEN_CART':
      return { ...state, isOpen: true };
    case 'CLOSE_CART':
      return { ...state, isOpen: false };
    default:
      return state;
  }
}

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  totalItems: number;
  subtotal: number;
  bundleDiscount: number;
  weatherDiscount: number;
  weatherCondition: string | null;
  couponDiscount: number;
  appliedCoupon: string | null;
  totalPrice: number;
  selectedTable: string | null;
  setSelectedTable: (table: string | null) => void;
  addItem: (
    product: Product,
    size?: string,
    isSubscription?: boolean,
    eventDate?: string,
    customSpecs?: CustomBlendSpecs,
    options?: {
      quantity?: number;
      selectedOptionIds?: string[];
      removedIngredients?: string[];
      customizationSummary?: string;
      notes?: string;
    }
  ) => void;
  removeLine: (cartLineId: string) => void;
  updateLineQty: (cartLineId: string, quantity: number) => void;
  removeItem: (productId: string | number, size?: string) => void;
  updateQuantity: (productId: string | number, quantity: number, size?: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const CART_STORAGE_KEY = 'apex-paddock-cart-ron-v2';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], isOpen: false });
  const [appliedCoupon, setAppliedCoupon] = React.useState<string | null>(null);
  const [couponFixedRon, setCouponFixedRon] = React.useState<number>(0);
  const [selectedTable, setSelectedTable] = React.useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        dispatch({ type: 'HYDRATE', items: JSON.parse(stored) });
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // ignore
    }
  }, [state.items]);

  const totalItems = state.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = Number(
    state.items.reduce((sum, i) => sum + i.product.price * i.quantity, 0).toFixed(2)
  );

  const applyCoupon = async (code: string): Promise<boolean> => {
    const clean = code.trim().toUpperCase();
    if (!clean || subtotal <= 0) return false;
    try {
      const res = await fetch('/api/v1/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'validate',
          code: clean,
          subtotalRon: subtotal,
        }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setAppliedCoupon(data.discount.code);
        setCouponFixedRon(Number(data.discountRon) || 0);
        return true;
      }
    } catch {
      // ignore
    }
    return false;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponFixedRon(0);
  };

  const couponDiscount = appliedCoupon
    ? Number(Math.min(subtotal, couponFixedRon).toFixed(2))
    : 0;
  const totalPrice = Number(Math.max(0, subtotal - couponDiscount).toFixed(2));

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        isOpen: state.isOpen,
        totalItems,
        subtotal,
        bundleDiscount: 0,
        weatherDiscount: 0,
        weatherCondition: null,
        couponDiscount,
        appliedCoupon,
        totalPrice,
        selectedTable,
        setSelectedTable,
        addItem: (product, size, _isSubscription, _eventDate, customSpecs, options) =>
          dispatch({
            type: 'ADD_ITEM',
            product,
            size,
            customSpecs,
            quantity: options?.quantity,
            selectedOptionIds: options?.selectedOptionIds,
            removedIngredients: options?.removedIngredients,
            customizationSummary: options?.customizationSummary,
            notes: options?.notes,
          }),
        removeLine: (cartLineId) => dispatch({ type: 'REMOVE_LINE', cartLineId }),
        updateLineQty: (cartLineId, quantity) =>
          dispatch({ type: 'UPDATE_LINE_QTY', cartLineId, quantity }),
        removeItem: (productId, size) => dispatch({ type: 'REMOVE_ITEM', productId, size }),
        updateQuantity: (productId, quantity, size) =>
          dispatch({ type: 'UPDATE_QUANTITY', productId, quantity, size }),
        clearCart: () => dispatch({ type: 'CLEAR_CART' }),
        openCart: () => dispatch({ type: 'OPEN_CART' }),
        closeCart: () => dispatch({ type: 'CLOSE_CART' }),
        toggleCart: () => dispatch({ type: 'TOGGLE_CART' }),
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
