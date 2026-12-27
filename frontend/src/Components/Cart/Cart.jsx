
import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  Truck,
} from "lucide-react";

import { useCart } from "../Context/CartContext";

import {
  calculateCartTotals,
  calculateShipping,
  calculateGrandTotal,
} from "./cartUtils";

import "./Cart.css";

function Cart() {
  const navigate = useNavigate();

  const {
    cartItems,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const [deliveryZone, setDeliveryZone] = useState("local");

  const formatPrice = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const totals = useMemo(
    () => calculateCartTotals(cartItems),
    [cartItems]
  );

  const shipping = useMemo(
    () =>
      calculateShipping(
        deliveryZone,
        totals.totalWeight,
        totals.totalQuantity
      ),
    [deliveryZone, totals.totalWeight, totals.totalQuantity]
  );

  const grandTotal = calculateGrandTotal({
    productSubtotal: totals.productSubtotal,
    refundableDeposit: totals.refundableDeposit,
    shipping,
  });

  if (cartItems.length === 0) {
    return (
      <div className="cart-page">
        <div className="empty-cart">
          <ShoppingBag size={65} />

          <h2>Your Cart is Empty</h2>

          <p>
            You haven't added any costumes or accessories to your cart yet.
          </p>

          <div className="empty-cart-actions">
            <Link
              to="/costumes"
              className="continue-shopping-btn"
            >
              Explore Costumes
            </Link>

            <Link
              to="/accessories"
              className="continue-shopping-btn"
            >
              Explore Accessories
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h1>Shopping Cart</h1>

        <p>
          {totals.totalQuantity} item(s) in your cart
        </p>
      </div>

      <div className="cart-layout">
        {/* LEFT SECTION: CART ITEMS */}
        <div className="cart-items-section">
          {cartItems.map((item) => {
            const itemType = item.itemType || "costume";
            const comboId = item.comboId || null;

            const unitPrice =
              item.mode === "rent"
                ? item.rentalPrice
                : item.sellingPrice;

            const itemSubtotal = unitPrice * item.quantity;

            return (
              <div
                className="cart-item"
                key={`${itemType}-${item.id}-${item.mode}-${comboId || "standard"}`}
              >
                {/* Product Image */}
                <div className="cart-item-image">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                    />
                  ) : (
                    <div className="cart-image-placeholder">
                      {itemType === "accessory" ? "💍" : "🎭"}
                    </div>
                  )}
                </div>

                {/* Product Details */}
                <div className="cart-item-details">
                  <span className="cart-item-type">
                    {itemType === "accessory" ? "Accessory" : "Costume"}
                  </span>

                  <h3>{item.name}</h3>

                  <p className="cart-item-category">
                    {item.category}
                  </p>

                  {/* Combo Information */}
                  {item.isCombo && (
                    <div className="cart-combo-details">
                      <strong>
                        {item.comboName || "Selected Combo"}
                      </strong>

                      {item.includedAccessories?.length > 0 && (
                        <div>
                          <span>Included accessories:</span>

                          <ul>
                            {item.includedAccessories.map(
                              (accessory, index) => (
                                <li key={`${accessory}-${index}`}>
                                  {accessory}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <span className={`cart-mode ${item.mode}`}>
                    {item.mode === "rent" ? "Rent" : "Buy"}
                  </span>

                  <p className="cart-item-price">
                    {formatPrice(unitPrice)} per item
                  </p>

                  {item.mode === "rent" && (
                    <p className="cart-item-deposit">
                      Refundable deposit:{" "}
                      {formatPrice(item.depositPerItem)} per item
                    </p>
                  )}

                  {/* Quantity Controls */}
                  <div className="cart-quantity">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(
                          item.id,
                          item.mode,
                          item.quantity - 1,
                          itemType,
                          comboId
                        )
                      }
                      disabled={item.quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={15} />
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(
                          item.id,
                          item.mode,
                          item.quantity + 1,
                          itemType,
                          comboId
                        )
                      }
                      disabled={
                        item.quantity >= item.stockQuantity
                      }
                      aria-label="Increase quantity"
                    >
                      <Plus size={15} />
                    </button>
                  </div>

                  {/* Remove Item */}
                  <button
                    type="button"
                    className="remove-cart-item"
                    onClick={() =>
                      removeFromCart(
                        item.id,
                        item.mode,
                        itemType,
                        comboId
                      )
                    }
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                </div>

                {/* Item Subtotal */}
                <div className="cart-item-subtotal">
                  <span>Subtotal</span>

                  <strong>
                    {formatPrice(itemSubtotal)}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT SECTION: ORDER SUMMARY */}
        <div className="cart-summary">
          <h2>Order Summary</h2>

          <div className="summary-row">
            <span>Rental Subtotal</span>
            <strong>
              {formatPrice(totals.rentalSubtotal)}
            </strong>
          </div>

          <div className="summary-row">
            <span>Purchase Subtotal</span>
            <strong>
              {formatPrice(totals.purchaseSubtotal)}
            </strong>
          </div>

          <div className="summary-row">
            <span>Refundable Deposit</span>
            <strong>
              {formatPrice(totals.refundableDeposit)}
            </strong>
          </div>

          <div className="summary-divider" />

          {/* Delivery Zone */}
          <div className="delivery-section">
            <h3>
              <Truck size={18} />
              Delivery Location
            </h3>

            <label htmlFor="delivery-zone">
              Select delivery zone
            </label>

            <select
              id="delivery-zone"
              value={deliveryZone}
              onChange={(event) =>
                setDeliveryZone(event.target.value)
              }
            >
              <option value="local">Local</option>
              <option value="nearby">Nearby City</option>
              <option value="other">Other Location</option>
            </select>

            <p className="shipping-note">
              Shipping is currently a demo estimate.
              Actual courier charges will be calculated
              after delivery details are provided.
            </p>
          </div>

          <div className="summary-row">
            <span>Estimated Shipping</span>
            <strong>
              {formatPrice(shipping)}
            </strong>
          </div>

          <div className="summary-divider" />

          {/* Grand Total */}
          <div className="summary-row grand-total">
            <span>Grand Total</span>
            <strong>
              {formatPrice(grandTotal)}
            </strong>
          </div>

          <p className="deposit-note">
            Note: The refundable deposit is collected
            for rental items and is returned according
            to the rental return and inspection policy.
          </p>

          <button
            type="button"
            className="checkout-btn"
            onClick={() =>
              navigate("/checkout", {
                state: { deliveryZone },
              })
            }
          >
            Proceed to Checkout
          </button>

          <div className="cart-continue-links">
            <Link
              to="/costumes"
              className="continue-shopping-link"
            >
              Continue Shopping Costumes
            </Link>

            <Link
              to="/accessories"
              className="continue-shopping-link"
            >
              Continue Shopping Accessories
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cart;
