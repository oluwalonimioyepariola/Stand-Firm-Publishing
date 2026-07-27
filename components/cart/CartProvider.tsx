"use client";

import { createContext, useContext, useReducer, useCallback, useEffect } from "react";

export interface CartItem {
  id: string;
  bookId: string;
  title: string;
  author: string;
  price: number;
  coverImage: string;
  format: "PHYSICAL" | "DIGITAL";
  quantity: number;
  slug: string;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
}

type CartAction =
  | { type: "ADD_ITEM"; payload: CartItem }
  | { type: "REMOVE_ITEM"; payload: { bookId: string; format: "PHYSICAL" | "DIGITAL" } }
  | { type: "UPDATE_QUANTITY"; payload: { bookId: string; format: "PHYSICAL" | "DIGITAL"; quantity: number } }
  | { type: "CLEAR" }
  | { type: "TOGGLE_CART" }
  | { type: "SET_OPEN"; payload: boolean }
  | { type: "HYDRATE"; payload: CartItem[] };

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      const key = `${action.payload.bookId}-${action.payload.format}`;
      const existing = state.items.find(
        (i) => `${i.bookId}-${i.format}` === key
      );
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            `${i.bookId}-${i.format}` === key
              ? { ...i, quantity: i.quantity + action.payload.quantity }
              : i
          ),
        };
      }
      return { ...state, items: [...state.items, action.payload] };
    }
    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter(
          (i) => !(i.bookId === action.payload.bookId && i.format === action.payload.format)
        ),
      };
    case "UPDATE_QUANTITY":
      return {
        ...state,
        items: state.items.map((i) =>
          i.bookId === action.payload.bookId && i.format === action.payload.format
            ? { ...i, quantity: Math.max(1, action.payload.quantity) }
            : i
        ),
      };
    case "CLEAR":
      return { ...state, items: [] };
    case "TOGGLE_CART":
      return { ...state, isOpen: !state.isOpen };
    case "SET_OPEN":
      return { ...state, isOpen: action.payload };
    case "HYDRATE":
      return { ...state, items: action.payload };
    default:
      return state;
  }
}

interface CartContextValue extends CartState {
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (bookId: string, format: "PHYSICAL" | "DIGITAL") => void;
  updateQuantity: (bookId: string, format: "PHYSICAL" | "DIGITAL", qty: number) => void;
  clearCart: () => void;
  toggleCart: () => void;
  setCartOpen: (open: boolean) => void;
  itemCount: number;
  total: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], isOpen: false });

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sfp-cart");
      if (saved) {
        dispatch({ type: "HYDRATE", payload: JSON.parse(saved) });
      }
    } catch {}
  }, []);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem("sfp-cart", JSON.stringify(state.items));
  }, [state.items]);

  const addItem = useCallback((item: Omit<CartItem, "id">) => {
    dispatch({
      type: "ADD_ITEM",
      payload: { ...item, id: `${item.bookId}-${item.format}-${Date.now()}` },
    });
  }, []);

  const removeItem = useCallback((bookId: string, format: "PHYSICAL" | "DIGITAL") => {
    dispatch({ type: "REMOVE_ITEM", payload: { bookId, format } });
  }, []);

  const updateQuantity = useCallback((bookId: string, format: "PHYSICAL" | "DIGITAL", quantity: number) => {
    dispatch({ type: "UPDATE_QUANTITY", payload: { bookId, format, quantity } });
  }, []);

  const clearCart = useCallback(() => dispatch({ type: "CLEAR" }), []);
  const toggleCart = useCallback(() => dispatch({ type: "TOGGLE_CART" }), []);
  const setCartOpen = useCallback((open: boolean) => dispatch({ type: "SET_OPEN", payload: open }), []);

  const itemCount = state.items.reduce((acc, i) => acc + i.quantity, 0);
  const total = state.items.reduce((acc, i) => acc + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ ...state, addItem, removeItem, updateQuantity, clearCart, toggleCart, setCartOpen, itemCount, total }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
