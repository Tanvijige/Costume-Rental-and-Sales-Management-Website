
// import React, {
//   createContext,
//   useContext,
//   useEffect,
//   useState,
// } from "react";

// const CartContext = createContext(null);

// // Existing cart entries without itemType are costumes.
// const getItemType = (item) => item?.itemType || "costume";

// // Existing costume-only entries have no comboId.
// const getComboId = (item) => item?.comboId ?? null;

// // Compare combo IDs safely.
// const isSameCombo = (item1, item2) =>
//   String(getComboId(item1) ?? "") ===
//   String(getComboId(item2) ?? "");

// // Custom hook to access cart functionality
// export const useCart = () => {
//   const context = useContext(CartContext);

//   if (!context) {
//     throw new Error("useCart must be used inside CartProvider");
//   }

//   return context;
// };

// // Cart Provider
// export function CartProvider({ children }) {
//   // Load saved cart from localStorage
//   const [cartItems, setCartItems] = useState(() => {
//     try {
//       const savedCart = localStorage.getItem("kamdhenu-cart");

//       if (!savedCart) return [];

//       const parsedCart = JSON.parse(savedCart);

//       if (!Array.isArray(parsedCart)) return [];

//       // Backward compatibility for previously saved entries.
//       return parsedCart.map((item) => ({
//         ...item,
//         itemType: getItemType(item),
//         comboId: getComboId(item),
//         comboName: item.comboName || "",
//         isCombo: Boolean(item.isCombo),
//         includedAccessories: Array.isArray(item.includedAccessories)
//           ? item.includedAccessories
//           : [],
//       }));
//     } catch (error) {
//       console.error("Error loading cart:", error);
//       return [];
//     }
//   });

//   // Save cart whenever items change
//   useEffect(() => {
//     try {
//       localStorage.setItem(
//         "kamdhenu-cart",
//         JSON.stringify(cartItems)
//       );
//     } catch (error) {
//       console.error("Error saving cart:", error);
//     }
//   }, [cartItems]);

//   // Add product to cart
//   const addToCart = (product, mode, quantity = 1) => {
//     if (!product || product.id == null) {
//       return {
//         success: false,
//         message: "Invalid product details.",
//       };
//     }

//     // Validate mode
//     if (!["rent", "buy"].includes(mode)) {
//       return {
//         success: false,
//         message: "Please select Rent or Buy.",
//       };
//     }

//     // Identify product type
//     const itemType = product.itemType || "costume";

//     if (!["costume", "accessory"].includes(itemType)) {
//       return {
//         success: false,
//         message: "Invalid product type.",
//       };
//     }

//     // Combos are supported only for costume rentals.
//     const comboId = product.comboId ?? null;

//     if (comboId !== null && (itemType !== "costume" || mode !== "rent")) {
//       return {
//         success: false,
//         message: "Costume combos are available for rental only.",
//       };
//     }

//     // Check availability
//     const isAvailable =
//       mode === "rent"
//         ? product.availableForRent
//         : product.availableForBuy;

//     if (!isAvailable) {
//       return {
//         success: false,
//         message: `This ${itemType} is not available for ${mode}.`,
//       };
//     }

//     // Validate stock
//     const stockQuantity = Number(product.stockQuantity);

//     if (
//       !Number.isInteger(stockQuantity) ||
//       stockQuantity < 1
//     ) {
//       return {
//         success: false,
//         message: `This ${itemType} is currently out of stock.`,
//       };
//     }

//     // Validate requested quantity
//     if (!Number.isInteger(quantity) || quantity < 1) {
//       return {
//         success: false,
//         message: "Please select a valid quantity.",
//       };
//     }

//     // Find matching item by ID, type, mode and combo.
//     const existingItem = cartItems.find(
//       (item) =>
//         String(item.id) === String(product.id) &&
//         getItemType(item) === itemType &&
//         item.mode === mode &&
//         isSameCombo(item, { comboId })
//     );

//     const existingQuantity = existingItem
//       ? Number(existingItem.quantity || 0)
//       : 0;

//     const newQuantity = existingQuantity + quantity;

//     // Prevent stock overflow
//     if (newQuantity > stockQuantity) {
//       return {
//         success: false,
//         message: `Only ${Math.max(
//           0,
//           stockQuantity - existingQuantity
//         )} more item(s) can be added.`,
//       };
//     }

//     // Prepare cart product
//     const cartProduct = {
//       id: product.id,
//       itemType,
//       name: product.name,
//       category: product.category || "",
//       image: product.image || "",
//       images: Array.isArray(product.images) ? product.images : [],
//       mode,

//       rentalPrice: Number(product.rentalPrice || 0),
//       sellingPrice: Number(product.sellingPrice || 0),
//       depositPerItem: Number(product.depositPerItem || 0),

//       weightKg: Number(product.weightKg || 0),
//       stockQuantity,

//       // Combo information
//       comboId,
//       comboName: product.comboName || "",
//       isCombo: Boolean(comboId),
//       includedAccessories: Array.isArray(product.includedAccessories)
//         ? product.includedAccessories
//         : [],

//       quantity: newQuantity,
//     };

//     // Update cart
//     if (existingItem) {
//       setCartItems((previousItems) =>
//         previousItems.map((item) =>
//           String(item.id) === String(product.id) &&
//           getItemType(item) === itemType &&
//           item.mode === mode &&
//           isSameCombo(item, { comboId })
//             ? {
//                 ...item,
//                 ...cartProduct,
//                 quantity: newQuantity,
//               }
//             : item
//         )
//       );
//     } else {
//       setCartItems((previousItems) => [
//         ...previousItems,
//         {
//           ...cartProduct,
//           quantity,
//         },
//       ]);
//     }

//     return {
//       success: true,
//       message: `${product.name}${product.comboName ? ` (${product.comboName})` : ""} added to cart successfully.`,
//     };
//   };

//   // Update product quantity.
//   // comboId is optional to preserve compatibility with existing calls.
//   const updateQuantity = (
//     id,
//     mode,
//     quantity,
//     itemType = "costume",
//     comboId = null
//   ) => {
//     if (!Number.isInteger(quantity) || quantity < 1) {
//       return;
//     }

//     setCartItems((previousItems) =>
//       previousItems.map((item) =>
//         String(item.id) === String(id) &&
//         getItemType(item) === itemType &&
//         item.mode === mode &&
//         isSameCombo(item, { comboId })
//           ? {
//               ...item,
//               quantity: Math.min(quantity, item.stockQuantity),
//             }
//           : item
//       )
//     );
//   };

//   // Remove product from cart.
//   // comboId is optional to preserve compatibility with existing calls.
//   const removeFromCart = (
//     id,
//     mode,
//     itemType = "costume",
//     comboId = null
//   ) => {
//     setCartItems((previousItems) =>
//       previousItems.filter(
//         (item) =>
//           !(
//             String(item.id) === String(id) &&
//             getItemType(item) === itemType &&
//             item.mode === mode &&
//             isSameCombo(item, { comboId })
//           )
//       )
//     );
//   };

//   // Clear entire cart
//   const clearCart = () => {
//     setCartItems([]);
//   };

//   // Total number of items
//   const cartCount = cartItems.reduce(
//     (total, item) => total + Number(item.quantity || 0),
//     0
//   );

//   return (
//     <CartContext.Provider
//       value={{
//         cartItems,
//         cartCount,
//         addToCart,
//         updateQuantity,
//         removeFromCart,
//         clearCart,
//       }}
//     >
//       {children}
//     </CartContext.Provider>
//   );
// }

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const CartContext = createContext(null);

// Backward compatibility for existing cart entries.
const getItemType = (item) => item?.itemType || "costume";

// Costume-only and accessory-only entries have no comboId.
const getComboId = (item) => item?.comboId || null;

const isSameCartItem = (item, product, mode, itemType) =>
  String(item.id) === String(product.id) &&
  getItemType(item) === itemType &&
  item.mode === mode &&
  getComboId(item) === getComboId(product);

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
};

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("kamdhenu-cart");

      if (!savedCart) return [];

      const parsedCart = JSON.parse(savedCart);

      if (!Array.isArray(parsedCart)) return [];

      return parsedCart.map((item) => ({
        ...item,
        itemType: getItemType(item),
        comboId: getComboId(item),
      }));
    } catch (error) {
      console.error("Error loading cart:", error);
      return [];
    }
  });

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

  // Add product or combo to cart.
  const addToCart = (product, mode, quantity = 1) => {
    if (!product || product.id == null) {
      return {
        success: false,
        message: "Invalid product details.",
      };
    }

    if (!["rent", "buy"].includes(mode)) {
      return {
        success: false,
        message: "Please select Rent or Buy.",
      };
    }

    const itemType = product.itemType || "costume";

    if (!["costume", "accessory"].includes(itemType)) {
      return {
        success: false,
        message: "Invalid product type.",
      };
    }

    const isAvailable =
      mode === "rent"
        ? product.availableForRent
        : product.availableForBuy;

    if (!isAvailable) {
      return {
        success: false,
        message: `This ${itemType} is not available for ${mode}.`,
      };
    }

    const stockQuantity = Number(product.stockQuantity);

    if (
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 1
    ) {
      return {
        success: false,
        message: `This ${itemType} is currently out of stock.`,
      };
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return {
        success: false,
        message: "Please select a valid quantity.",
      };
    }

    const productWithIdentity = {
      ...product,
      itemType,
      comboId: getComboId(product),
    };

    const existingItem = cartItems.find((item) =>
      isSameCartItem(
        item,
        productWithIdentity,
        mode,
        itemType
      )
    );

    const existingQuantity = existingItem
      ? Number(existingItem.quantity || 0)
      : 0;

    const newQuantity = existingQuantity + quantity;

    if (newQuantity > stockQuantity) {
      return {
        success: false,
        message: `Only ${Math.max(
          0,
          stockQuantity - existingQuantity
        )} more item(s) can be added.`,
      };
    }

    const cartProduct = {
      id: product.id,
      itemType,
      name: product.name,
      category: product.category || "",
      image: product.image || "",
      images: Array.isArray(product.images) ? product.images : [],
      mode,

      rentalPrice: Number(product.rentalPrice || 0),
      sellingPrice: Number(product.sellingPrice || 0),
      depositPerItem: Number(product.depositPerItem || 0),

      weightKg: Number(product.weightKg || 0),
      stockQuantity,

      // Combo information.
      comboId: getComboId(product),
      comboName: product.comboName || "",
      comboAccessoryIds: Array.isArray(product.comboAccessoryIds)
        ? product.comboAccessoryIds
        : [],
      includedAccessories: Array.isArray(product.includedAccessories)
        ? product.includedAccessories
        : [],
      isCombo: Boolean(product.isCombo),

      quantity: newQuantity,
    };

    if (existingItem) {
      setCartItems((previousItems) =>
        previousItems.map((item) =>
          isSameCartItem(
            item,
            productWithIdentity,
            mode,
            itemType
          )
            ? {
                ...item,
                ...cartProduct,
                quantity: newQuantity,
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

  // Update quantity for a specific product or combo.
  // Existing calls remain compatible because comboId is optional.
  const updateQuantity = (
    id,
    mode,
    quantity,
    itemType = "costume",
    comboId = null
  ) => {
    if (!Number.isInteger(quantity) || quantity < 1) {
      return;
    }

    setCartItems((previousItems) =>
      previousItems.map((item) =>
        String(item.id) === String(id) &&
        getItemType(item) === itemType &&
        item.mode === mode &&
        getComboId(item) === (comboId || null)
          ? {
              ...item,
              quantity: Math.min(quantity, item.stockQuantity),
            }
          : item
      )
    );
  };

  // Remove only the selected product or combo.
  const removeFromCart = (
    id,
    mode,
    itemType = "costume",
    comboId = null
  ) => {
    setCartItems((previousItems) =>
      previousItems.filter(
        (item) =>
          !(
            String(item.id) === String(id) &&
            getItemType(item) === itemType &&
            item.mode === mode &&
            getComboId(item) === (comboId || null)
          )
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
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
