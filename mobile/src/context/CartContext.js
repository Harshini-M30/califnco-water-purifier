import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { useProducts } from './ProductsContext';
import { minQtyFor, priceFor } from '../lib/format';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, profile } = useAuth();
  const { byId } = useProducts();
  const [items, setItems] = useState({}); // { [productId]: qty }
  const key = user ? `califnco.cart.${user.uid}` : null;

  useEffect(() => {
    if (!key) return setItems({});
    AsyncStorage.getItem(key).then((v) => setItems(v ? JSON.parse(v) : {}));
  }, [key]);

  const persist = (next) => {
    setItems(next);
    if (key) AsyncStorage.setItem(key, JSON.stringify(next));
  };

  const add = (productId, qty) => {
    const product = byId[productId];
    const min = product ? minQtyFor(product, profile) : 1;
    const current = items[productId] || 0;
    persist({ ...items, [productId]: Math.max(min, current + (qty ?? (current ? 1 : min))) });
  };

  const setQty = (productId, qty) => {
    const next = { ...items };
    if (qty <= 0) delete next[productId];
    else next[productId] = qty;
    persist(next);
  };

  const remove = (productId) => setQty(productId, 0);
  const clear = () => persist({});

  const summary = useMemo(() => {
    const lines = Object.entries(items)
      .map(([id, qty]) => {
        const p = byId[id];
        if (!p) return null;
        const unit = priceFor(p, profile);
        return { product: p, qty, unit, total: unit * qty, minQty: minQtyFor(p, profile) };
      })
      .filter(Boolean);
    const subtotal = lines.reduce((s, l) => s + l.total, 0);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const deliveryFee = subtotal === 0 || subtotal >= 999 || profile?.role === 'dealer' ? 0 : 49;
    return { lines, subtotal, count, deliveryFee };
  }, [items, byId, profile]);

  return (
    <CartContext.Provider value={{ items, add, setQty, remove, clear, ...summary }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
