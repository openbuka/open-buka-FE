"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import { businesses, foods } from "@/data/catalog";
import type { CartItem } from "@/types";
import { canAddToBag } from "@/lib/ordering";
import { savedFoodKey, isStorefrontWishlistKey } from "@/lib/wishlist";
import { normalizeState, type NigerianState } from "@/lib/nigerian-states";

const wishlistKeys = new Set([
  ...businesses.map(({ id }) => id),
  ...foods.map(({ id }) => savedFoodKey(id)),
]);
function isWishlistKey(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (wishlistKeys.has(value) || isStorefrontWishlistKey(value))
  );
}
type State = {
  saved: string[];
  cart: CartItem[];
  city: NigerianState;
  hydrated: boolean;
};
type Action =
  | { type: "hydrate"; value: Partial<State> }
  | { type: "save"; id: string }
  | { type: "remove-saved"; ids: string[] }
  | { type: "quantity"; id: string; quantity: number }
  | { type: "add"; id: string }
  | { type: "city"; city: NigerianState }
  | { type: "clear" }
  | { type: "clear-storage" };
const initial: State = { saved: [], cart: [], city: "Abuja", hydrated: false };
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { ...state, ...action.value, hydrated: true };
    case "save":
      return {
        ...state,
        saved: state.saved.includes(action.id)
          ? state.saved.filter((id) => id !== action.id)
          : [...state.saved, action.id],
      };
    case "remove-saved":
      return {
        ...state,
        saved: state.saved.filter((id) => !action.ids.includes(id)),
      };
    case "add":
    case "quantity": {
      const food = foods.find((f) => f.id === action.id);
      if (!food) return state;
      const existing = state.cart.find((item) => item.foodId === action.id);
      const quantity =
        action.type === "add" ? (existing?.quantity || 0) + 1 : action.quantity;
      if (!Number.isFinite(quantity)) return state;
      const next = {
        foodId: action.id,
        quantity: Math.max(0, Math.min(Math.floor(quantity), 99)),
      };
      return {
        ...state,
        cart: (existing
          ? state.cart.map((item) => (item.foodId === action.id ? next : item))
          : [...state.cart, next]
        ).filter((item) => item.quantity > 0),
      };
    }
    case "city":
      return state.city === action.city
        ? state
        : { ...state, city: action.city };
    case "clear":
      return { ...state, cart: [] };
    case "clear-storage":
      return { ...state, saved: [], cart: [] };
  }
}
type AppContext = State & {
  toggleSave: (id: string) => void;
  removeSaved: (ids: string[]) => void;
  setQuantity: (id: string, quantity: number) => void;
  addItem: (id: string) => void;
  setCity: (city: string) => void;
  clearCart: () => void;
  clearStoredItems: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  notify: (message: string) => void;
};
const Context = createContext<AppContext | null>(null);
export function Providers({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const [cartOpen, setCartOpen] = useState(false);
  const [message, setMessage] = useState("");
  const setCity = useCallback((value: string) => {
    const city = normalizeState(value);
    if (!city) return;
    dispatch({ type: "city", city });
    const url = new URL(window.location.href);
    if (url.searchParams.has("city") && url.searchParams.get("city") !== city) {
      url.searchParams.set("city", city);
      window.history.replaceState(
        null,
        "",
        url.pathname + url.search + url.hash,
      );
    }
  }, []);
  useEffect(() => {
    try {
      const data =
        JSON.parse(localStorage.getItem("openbuka-v1") || "{}") || {};
      const cart: CartItem[] = [];
      for (const item of Array.isArray(data.cart) ? data.cart : []) {
        if (
          item &&
          foods.some((f) => f.id === item.foodId) &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
        ) {
          const existing = cart.find((i) => i.foodId === item.foodId);
          if (existing)
            existing.quantity = Math.min(99, existing.quantity + item.quantity);
          else
            cart.push({
              foodId: item.foodId,
              quantity: Math.min(99, item.quantity),
            });
        }
      }
      dispatch({
        type: "hydrate",
        value: {
          saved: Array.isArray(data.saved)
            ? [...new Set<string>(data.saved.filter(isWishlistKey))]
            : [],
          cart,
          city: normalizeState(data.city) ?? initial.city,
        },
      });
    } catch {
      dispatch({ type: "hydrate", value: {} });
    }
  }, []);
  useEffect(() => {
    if (state.hydrated) {
      try {
        localStorage.setItem(
          "openbuka-v1",
          JSON.stringify({
            saved: state.saved,
            cart: state.cart,
            city: state.city,
          }),
        );
      } catch {
        /* Private browsing may disable storage; in-memory state remains usable. */
      }
    }
  }, [state]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3200);
    return () => clearTimeout(timer);
  }, [message]);
  const toggleSave = (id: string) => {
    if (!isWishlistKey(id)) return;
    dispatch({ type: "save", id });
    setMessage(
      state.saved.includes(id)
        ? "Removed from your wishlist."
        : "Added to your wishlist.",
    );
  };
  const setQuantity = (id: string, quantity: number) =>
    dispatch({ type: "quantity", id, quantity });
  return (
    <Context.Provider
      value={{
        ...state,
        toggleSave,
        removeSaved: (ids) => dispatch({ type: "remove-saved", ids }),
        setQuantity,
        addItem: (id) => {
          const food = foods.find((f) => f.id === id);
          if (
            !food ||
            !canAddToBag(businesses.find((b) => b.id === food.businessId))
          )
            return;
          dispatch({ type: "add", id });
          setMessage("Good choice. Added to your bag.");
        },
        setCity,
        clearCart: () => dispatch({ type: "clear" }),
        clearStoredItems: () => dispatch({ type: "clear-storage" }),
        cartOpen,
        setCartOpen,
        notify: setMessage,
      }}
    >
      {children}
      <div
        className={`toast ${message ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {message}
      </div>
    </Context.Provider>
  );
}
export function useApp() {
  const context = useContext(Context);
  if (!context) throw new Error("OpenBuka provider is missing");
  return context;
}
