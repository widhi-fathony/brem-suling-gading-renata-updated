import { createContext, useContext, useEffect, useState } from 'react';
const CartContext = createContext(null);
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem('brem_cart') || '[]'));
  useEffect(() => localStorage.setItem('brem_cart', JSON.stringify(items)), [items]);
  function add(product, quantity = product.min_order_qty) {
    setItems((current) => {
      const found = current.find((item) => item.id === product.id);
      return found ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + Number(quantity) } : item)
        : [...current, { ...product, quantity: Number(quantity) }];
    });
  }
  function update(id, quantity) { setItems((current) => current.map((item) => item.id === id ? { ...item, quantity: Number(quantity) } : item)); }
  function remove(id) { setItems((current) => current.filter((item) => item.id !== id)); }
  function clear() { setItems([]); }
  const total = items.reduce((sum, item) => sum + item.distributor_price * item.quantity, 0);
  return <CartContext.Provider value={{ items, add, update, remove, clear, total, count: items.reduce((s,i)=>s+i.quantity,0) }}>{children}</CartContext.Provider>;
}
export const useCart = () => useContext(CartContext);
