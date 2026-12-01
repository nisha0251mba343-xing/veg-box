import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_PUBLIC_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
} from '../lib/defaults';
import type {
  CartItem,
  Category,
  Product,
  PublicBusinessSettings,
  SubscriptionPlan,
} from '../types';

interface StoreContextValue {
  settings: PublicBusinessSettings;
  categories: Category[];
  products: Product[];
  plans: SubscriptionPlan[];
  isSeeded: boolean;
  dataLoading: boolean;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  estimatedDeliveryFee: number;
  estimatedTotal: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<PublicBusinessSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES as Category[]);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS as Product[]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(
    DEFAULT_SUBSCRIPTION_PLANS as SubscriptionPlan[]
  );
  const [settingsExists, setSettingsExists] = useState(false);
  const [productsCount, setProductsCount] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    const unsubSettings = onSnapshot(
      doc(db, 'businessSettings', 'public'),
      (snap) => {
        if (snap.exists()) {
          setSettings(snap.data() as PublicBusinessSettings);
          setSettingsExists(true);
        } else {
          setSettings(DEFAULT_PUBLIC_SETTINGS);
          setSettingsExists(false);
        }
        setDataLoading(false);
      },
      (err) => {
        console.warn('Public settings listener fallback:', err.message);
        setDataLoading(false);
      }
    );

    const unsubCategories = onSnapshot(
      query(collection(db, 'categories'), orderBy('sortOrder', 'asc')),
      (snap) => {
        if (!snap.empty) {
          setCategories(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) })));
        }
      },
      (err) => {
        console.warn('Categories listener fallback:', err.message);
      }
    );

    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        setProductsCount(snap.size);
        if (!snap.empty) {
          setProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
        } else {
          setProducts(DEFAULT_PRODUCTS as Product[]);
        }
      },
      (err) => {
        console.warn('Products listener fallback:', err.message);
      }
    );

    const unsubPlans = onSnapshot(
      collection(db, 'subscriptionPlans'),
      (snap) => {
        if (!snap.empty) {
          setPlans(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SubscriptionPlan, 'id'>) }))
          );
        }
      },
      (err) => {
        console.warn('Subscription plans listener fallback:', err.message);
      }
    );

    return () => {
      unsubSettings();
      unsubCategories();
      unsubProducts();
      unsubPlans();
    };
  }, []);

  const addToCart = (product: Product, quantity = 1) => {
    if (!product.isAvailable) return;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(50, next[idx].quantity + quantity) };
        return next;
      }
      return [...prev, { product, quantity: Math.max(1, Math.min(50, quantity)) }];
    });
    setCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, quantity: Math.min(50, quantity) } : i
      )
    );
  };

  const clearCart = () => setCart([]);

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      Math.round(
        cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0) * 100
      ) / 100,
    [cart]
  );

  const estimatedDeliveryFee = useMemo(() => {
    if (cart.length === 0) return 0;
    const threshold = settings.freeDeliveryThreshold ?? 0;
    if (threshold > 0 && cartSubtotal >= threshold) return 0;
    return settings.deliveryFee ?? 0;
  }, [cart.length, cartSubtotal, settings.deliveryFee, settings.freeDeliveryThreshold]);

  const estimatedTotal = Math.round((cartSubtotal + estimatedDeliveryFee) * 100) / 100;

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        products,
        plans,
        isSeeded: settingsExists && productsCount > 0,
        dataLoading,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        estimatedDeliveryFee,
        estimatedTotal,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
