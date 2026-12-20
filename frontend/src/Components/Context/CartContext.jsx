
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const CartContext = createContext(null);

// Custom hook to access cart functionality
export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
};

// Cart Provider
export function CartProvider({ children }) {

  // Load saved cart from localStorage
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("kamdhenu-cart");

      if (!savedCart) return [];

      const parsedCart = JSON.parse(savedCart);

      return Array.isArray(parsedCart) ? parsedCart : [];
    } catch (error) {
      console.error("Error loading cart:", error);
      return [];
    }
  });

  // Save cart whenever items change
  useEffect(() => {
    try {
      localStorage.setItem(
        "kamdhenu-cart",
        JSON.stringify(cartItems)
      );
    } catch (error) {
      console.error("Error saving cart:", error);
    }
  }, [cartItems]);

  // Add product to cart
  const addToCart = (product, mode, quantity = 1) => {

    // Validate product
    if (!product || product.id == null) {
      return {
        success: false,
        message: "Invalid costume details.",
      };
    }

    // Validate mode
    if (!["rent", "buy"].includes(mode)) {
      return {
        success: false,
        message: "Please select Rent or Buy.",
      };
    }

    // Check availability
    const isAvailable =
      mode === "rent"
        ? product.availableForRent
        : product.availableForBuy;

    if (!isAvailable) {
      return {
        success: false,
        message: `This costume is not available for ${mode}.`,
      };
    }

    // Validate stock
    const stockQuantity = Number(product.stockQuantity);

    if (
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 1
    ) {
      return {
        success: false,
        message: "This costume is currently out of stock.",
      };
    }

    // Validate requested quantity
    if (
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return {
        success: false,
        message: "Please select a valid quantity.",
      };
    }

    // Find existing item with the same ID and mode
    const existingItem = cartItems.find(
      (item) =>
        item.id === product.id &&
        item.mode === mode
    );

    const existingQuantity = existingItem
      ? existingItem.quantity
      : 0;

    const newQuantity = existingQuantity + quantity;

    // Prevent stock overflow
    if (newQuantity > stockQuantity) {
      return {
        success: false,
        message: `Only ${stockQuantity - existingQuantity} more item(s) can be added.`,
      };
    }

    // Prepare cart product
    const cartProduct = {
      id: product.id,
      name: product.name,
      category: product.category || "",
      image: product.image || "",
      mode,

      rentalPrice: Number(product.rentalPrice || 0),
      sellingPrice: Number(product.sellingPrice || 0),
      depositPerItem: Number(product.depositPerItem || 0),

      weightKg: Number(product.weightKg || 0),
      stockQuantity,

      quantity: newQuantity,
    };

    // Update cart
    if (existingItem) {
      setCartItems((previousItems) =>
        previousItems.map((item) =>
          item.id === product.id && item.mode === mode
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + quantity,
                  item.stockQuantity
                ),
              }
            : item
        )
      );
    } else {
      setCartItems((previousItems) => [
        ...previousItems,
        {
          ...cartProduct,
          quantity,
        },
      ]);
    }

    return {
      success: true,
      message: `${product.name} added to cart successfully.`,
    };
  };

  // Update product quantity
  const updateQuantity = (id, mode, quantity) => {

    if (
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return;
    }

    setCartItems((previousItems) =>
      previousItems.map((item) =>
        item.id === id && item.mode === mode
          ? {
              ...item,
              quantity: Math.min(
                quantity,
                item.stockQuantity
              ),
            }
          : item
      )
    );
  };

  // Remove product from cart
  const removeFromCart = (id, mode) => {
    setCartItems((previousItems) =>
      previousItems.filter(
        (item) =>
          !(item.id === id && item.mode === mode)
      )
    );
  };

  // Clear entire cart
  const clearCart = () => {
    setCartItems([]);
  };

  // Total number of items
  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
