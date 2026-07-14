import { createContext, useCallback, useMemo, useState } from 'react';

export const CartContext = createContext(null);

/**
 * The cart lives in memory only. Stock and price are re-checked on the server
 * when the order is placed, so a stale cart can never oversell.
 */
export function CartProvider({ children }) {
  const [lines, setLines] = useState([]); // { id, name, price, stock, quantity }

  const addItem = useCallback((medicine, quantity = 1) => {
    setLines((current) => {
      const existing = current.find((line) => line.id === medicine.id);
      if (existing) {
        return current.map((line) =>
          line.id === medicine.id
            ? { ...line, quantity: Math.min(line.quantity + quantity, medicine.stock) }
            : line
        );
      }
      return [
        ...current,
        {
          id: medicine.id,
          name: medicine.name,
          price: Number(medicine.price),
          stock: medicine.stock,
          imageUrl: medicine.image_url,
          quantity: Math.min(quantity, medicine.stock),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((id, quantity) => {
    setLines((current) =>
      current.map((line) =>
        line.id === id
          ? { ...line, quantity: Math.max(1, Math.min(Number(quantity) || 1, line.stock)) }
          : line
      )
    );
  }, []);

  const removeItem = useCallback(
    (id) => setLines((current) => current.filter((line) => line.id !== id)),
    []
  );

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(() => {
    const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
    const total = lines.reduce((sum, line) => sum + line.quantity * line.price, 0);
    return { lines, itemCount, total, addItem, setQuantity, removeItem, clear };
  }, [lines, addItem, setQuantity, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
