
// import React from "react";
// import {
//   CalendarDays,
//   ShoppingBag,
//   ArrowRight,
// } from "lucide-react";

// import "./CostumeCard.css";

// const CostumeCard = ({ costume, onEnquire }) => {
//   if (!costume) return null;

//   return (
//     <article className="costume-card">

//       {/* Costume Image */}
//       <div className="costume-card-image">

//         {costume.image ? (
//           <img
//             src={costume.image}
//             alt={costume.name}
//             loading="lazy"
//           />
//         ) : (
//           <div className="costume-card-placeholder">
//             {costume.icon || "🎭"}
//           </div>
//         )}

//         {costume.category && (
//           <span className="costume-card-category">
//             {costume.category}
//           </span>
//         )}

//       </div>

//       {/* Costume Details */}
//       <div className="costume-card-content">

//         <h3>{costume.name}</h3>

//         {costume.description && (
//           <p className="costume-card-description">
//             {costume.description}
//           </p>
//         )}

//         <div className="costume-card-details">

//           {costume.ageGroup && (
//             <span>Age: {costume.ageGroup}</span>
//           )}

//           {costume.availableQuantity != null && (
//             <span>
//               Available: {costume.availableQuantity}
//             </span>
//           )}

//         </div>

//         {/* Rent and Buy Prices */}
//         <div className="costume-card-price">

//           {costume.isRentAvailable &&
//             costume.rentPrice != null && (
//               <div>
//                 <small>Rent Price</small>
//                 <strong>₹{costume.rentPrice}</strong>
//               </div>
//             )}

//           {costume.isSaleAvailable &&
//             costume.salePrice != null && (
//               <div>
//                 <small>Buy Price</small>
//                 <strong>₹{costume.salePrice}</strong>
//               </div>
//             )}

//         </div>

//         {/* Rent and Buy Buttons */}
//         <div className="costume-card-actions">

//           {costume.isRentAvailable &&
//             costume.rentPrice != null && (
//               <button
//                 type="button"
//                 className="costume-rent-btn"
//                 onClick={() => onEnquire?.(costume, "Rent")}
//               >
//                 <CalendarDays size={17} />
//                 Rent
//               </button>
//             )}

//           {costume.isSaleAvailable &&
//             costume.salePrice != null && (
//               <button
//                 type="button"
//                 className="costume-buy-btn"
//                 onClick={() => onEnquire?.(costume, "Buy")}
//               >
//                 <ShoppingBag size={17} />
//                 Buy
//               </button>
//             )}

//         </div>

//       </div>
//     </article>
//   );
// };

// export default CostumeCard;

import React, { useState } from "react";

import {
  CalendarDays,
  ShoppingBag,
  Plus,
  Check,
} from "lucide-react";

import { useCart } from "../../Context/CartContext";

import "./CostumeCard.css";

const CostumeCard = ({ costume, onEnquire }) => {
  const { addToCart } = useCart();

  const [addedMode, setAddedMode] = useState(null);

  if (!costume) return null;

  // Convert existing costume data into cart format
  const getCartProduct = () => ({
    id: costume.id,
    name: costume.name,
    category: costume.category,
    image: costume.image || "",
    rentalPrice: Number(costume.rentPrice || 0),
    sellingPrice: Number(costume.salePrice || 0),
    depositPerItem: Number(costume.rentPrice || 0),
    weightKg: 1,
    stockQuantity: Number(costume.availableQuantity || 0),
    availableForRent: costume.isRentAvailable,
    availableForBuy: costume.isSaleAvailable,
  });

  // Add costume to cart
  const handleAddToCart = (mode) => {
    const product = getCartProduct();

    if (product.stockQuantity < 1) {
      alert("This costume is currently unavailable.");
      return;
    }

    addToCart(product, mode, 1);

    setAddedMode(mode);

    // Reset button feedback
    setTimeout(() => {
      setAddedMode(null);
    }, 1500);
  };

  return (
    <article className="costume-card">

      {/* Costume Image */}
      <div className="costume-card-image">

        {costume.image ? (
          <img
            src={costume.image}
            alt={costume.name}
            loading="lazy"
          />
        ) : (
          <div className="costume-card-placeholder">
            {costume.icon || "🎭"}
          </div>
        )}

        {costume.category && (
          <span className="costume-card-category">
            {costume.category}
          </span>
        )}

      </div>

      {/* Costume Details */}
      <div className="costume-card-content">

        <h3>{costume.name}</h3>

        {costume.description && (
          <p className="costume-card-description">
            {costume.description}
          </p>
        )}

        <div className="costume-card-details">

          {costume.ageGroup && (
            <span>Age: {costume.ageGroup}</span>
          )}

          {costume.availableQuantity != null && (
            <span>
              Available: {costume.availableQuantity}
            </span>
          )}

        </div>

        {/* Rent and Buy Prices */}
        <div className="costume-card-price">

          {costume.isRentAvailable &&
            costume.rentPrice != null && (
              <div>
                <small>Rent Price</small>
                <strong>₹{costume.rentPrice}</strong>
              </div>
            )}

          {costume.isSaleAvailable &&
            costume.salePrice != null && (
              <div>
                <small>Buy Price</small>
                <strong>₹{costume.salePrice}</strong>
              </div>
            )}

        </div>

        {/* Rent and Buy Buttons */}
        <div className="costume-card-actions">

          {costume.isRentAvailable &&
            costume.rentPrice != null && (
              <button
                type="button"
                className="costume-rent-btn"
                onClick={() => handleAddToCart("rent")}
              >
                {addedMode === "rent" ? (
                  <>
                    <Check size={17} />
                    Added
                  </>
                ) : (
                  <>
                    <CalendarDays size={17} />
                    Add Rent
                  </>
                )}
              </button>
            )}

          {costume.isSaleAvailable &&
            costume.salePrice != null && (
              <button
                type="button"
                className="costume-buy-btn"
                onClick={() => handleAddToCart("buy")}
              >
                {addedMode === "buy" ? (
                  <>
                    <Check size={17} />
                    Added
                  </>
                ) : (
                  <>
                    <ShoppingBag size={17} />
                    Add Buy
                  </>
                )}
              </button>
            )}

        </div>

        {/* Enquiry Button */}
        <button
          type="button"
          className="costume-enquire-btn"
          onClick={() => onEnquire?.(costume, "Enquiry")}
        >
          Enquire About Costume
        </button>

      </div>
    </article>
  );
};

export default CostumeCard;
