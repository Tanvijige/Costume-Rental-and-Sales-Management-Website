
import React, { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  UserRound,
  MapPin,
  CalendarDays,
  ShoppingBag,
  CheckCircle,
} from "lucide-react";
import { createBooking } from "../../services/bookingService";
import { useCart } from "../Context/CartContext";

import {
  calculateCartTotals,
  calculateShipping,
  calculateGrandTotal,
} from "../Cart/cartUtils";

import "./Checkout.css";

function Checkout() {
    const location = useLocation();

const deliveryZone =
  location.state?.deliveryZone || "local";
  const {
  cartItems,
  clearCart,
} = useCart();
  const hasRentalItems = cartItems.some(
    (item) => item.mode === "rent"
  );

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    landmark: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
    eventType: "",
    eventDate: "",
    deliveryDate: "",
    returnDate: "",
    notes: "",
  });

const [submitted, setSubmitted] = useState(false);
const [createdBooking, setCreatedBooking] = useState(null);
const [error, setError] = useState("");

  // Get today's date in YYYY-MM-DD format
  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  // Calculate order totals
  const totals = useMemo(
    () => calculateCartTotals(cartItems),
    [cartItems]
  );

  // Demo shipping estimate
const shipping = calculateShipping(
  deliveryZone,
  totals.totalWeight,
  totals.totalQuantity
);
  const grandTotal = calculateGrandTotal({
    productSubtotal: totals.productSubtotal,
    refundableDeposit: totals.refundableDeposit,
    shipping,
  });

  // Format currency
  const formatPrice = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  // Update form fields
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setError("");
  };

  // Submit booking request (frontend demo only)

const handleSubmit = (event) => {
  event.preventDefault();
  setError("");

  if (cartItems.length === 0) {
    setError("Your cart is empty. Please add costumes first.");
    return;
  }

  if (!/^[6-9]\d{9}$/.test(formData.phone)) {
    setError("Please enter a valid 10-digit Indian mobile number.");
    return;
  }

  if (!/^\d{6}$/.test(formData.pincode)) {
    setError("Please enter a valid 6-digit PIN code.");
    return;
  }

  if (formData.eventDate < todayString) {
    setError("Event date cannot be in the past.");
    return;
  }

  if (formData.deliveryDate < todayString) {
    setError("Delivery date cannot be in the past.");
    return;
  }

  if (formData.deliveryDate > formData.eventDate) {
    setError("Delivery date should be on or before the event date.");
    return;
  }

  if (
    hasRentalItems &&
    formData.returnDate <= formData.eventDate
  ) {
    setError("Rental return date must be after the event date.");
    return;
  }

  // Prepare booking information
  const bookingData = {
    customer: {
      fullName: formData.fullName,
      phone: formData.phone,
      email: formData.email,
    },

    items: cartItems.map((item) => ({
      ...item,
    })),

    deliveryAddress: {
      address: formData.address,
      landmark: formData.landmark,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,
    },

    eventDetails: {
      eventType: formData.eventType,
      eventDate: formData.eventDate,
      deliveryDate: formData.deliveryDate,
      returnDate: hasRentalItems
        ? formData.returnDate
        : null,
      notes: formData.notes,
    },

    deliveryZone,

    totals: {
      rentalSubtotal: totals.rentalSubtotal,
      purchaseSubtotal: totals.purchaseSubtotal,
      refundableDeposit: totals.refundableDeposit,
      shipping,
      productSubtotal: totals.productSubtotal,
      grandTotal,
      totalWeight: totals.totalWeight,
      totalQuantity: totals.totalQuantity,
    },
  };

  // Save booking using booking service
  const result = createBooking(bookingData);

  if (!result.success) {
    setError(result.message);
    return;
  }

  // Save booking details for confirmation screen
  setCreatedBooking(result.booking);

  // Clear cart only after successful booking creation
  clearCart();

  setSubmitted(true);
};


  // Empty cart
if (cartItems.length === 0 && !submitted) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">
          <ShoppingBag size={55} />
          <h2>Your cart is empty</h2>
          <p>Add costumes to your cart before proceeding to checkout.</p>
          <Link to="/costumes" className="checkout-primary-btn">
            Explore Costumes
          </Link>
        </div>
      </div>
    );
  }

  // Demo confirmation screen
  if (submitted) {
    return (
      <div className="checkout-page">
        <div className="checkout-success">
          <CheckCircle size={65} />

          <h1>Booking Request Submitted!</h1>

<p>
  Your booking has been saved successfully.
  Kamdhenu Drama will review and confirm your request.
</p>

<div className="success-summary">

  <span>Booking ID</span>
  <strong>{createdBooking?.bookingId}</strong>

  <span>Customer</span>
  <strong>{createdBooking?.customer?.fullName}</strong>

  <span>Mobile Number</span>
  <strong>{createdBooking?.customer?.phone}</strong>

  <span>Estimated Order Total</span>
  <strong>{formatPrice(createdBooking?.totals?.grandTotal)}</strong>

</div>

<p className="success-note">
  Your booking is currently awaiting confirmation.
  You can track its progress from the My Orders section
  once that page is connected.
</p>

          <Link to="/costumes" className="checkout-primary-btn">
            Continue Exploring
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">

      <div className="checkout-header">
        <h1>Checkout</h1>
        <p>Provide your details to request your costume booking.</p>
      </div>

      <form
        className="checkout-layout"
        onSubmit={handleSubmit}
      >

        {/* LEFT: CUSTOMER FORM */}
        <div className="checkout-form-section">

          {/* CUSTOMER DETAILS */}
          <section className="checkout-card">

            <h2>
              <UserRound size={21} />
              Customer Information
            </h2>

            <div className="checkout-form-grid">

              <div className="checkout-field full-width">
                <label htmlFor="fullName">Full Name *</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="phone">Mobile Number *</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength="10"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="example@email.com"
                  autoComplete="email"
                />
              </div>

            </div>
          </section>

          {/* DELIVERY ADDRESS */}
          <section className="checkout-card">

            <h2>
              <MapPin size={21} />
              Delivery Address
            </h2>

            <div className="checkout-form-grid">

              <div className="checkout-field full-width">
                <label htmlFor="address">Full Address *</label>
                <textarea
                  id="address"
                  name="address"
                  rows="3"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="House number, street, area..."
                  autoComplete="street-address"
                  required
                />
              </div>

              <div className="checkout-field full-width">
                <label htmlFor="landmark">Landmark</label>
                <input
                  id="landmark"
                  name="landmark"
                  type="text"
                  value={formData.landmark}
                  onChange={handleChange}
                  placeholder="Nearby landmark (optional)"
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="city">City *</label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Enter city"
                  autoComplete="address-level2"
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="state">State *</label>
                <input
                  id="state"
                  name="state"
                  type="text"
                  value={formData.state}
                  onChange={handleChange}
                  autoComplete="address-level1"
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="pincode">PIN Code *</label>
                <input
                  id="pincode"
                  name="pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength="6"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="6-digit PIN code"
                  autoComplete="postal-code"
                  required
                />
              </div>

            </div>
          </section>

          {/* EVENT DETAILS */}
          <section className="checkout-card">

            <h2>
              <CalendarDays size={21} />
              Event Details
            </h2>

            <div className="checkout-form-grid">

              <div className="checkout-field full-width">
                <label htmlFor="eventType">Function / Event Type *</label>
                <select
                  id="eventType"
                  name="eventType"
                  value={formData.eventType}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select event type</option>
                  <option value="Annual Function">Annual Function</option>
                  <option value="School Cultural Program">School Cultural Program</option>
                  <option value="Dance Performance">Dance Performance</option>
                  <option value="Drama / Skit">Drama / Skit</option>
                  <option value="Festival Celebration">Festival Celebration</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="checkout-field">
                <label htmlFor="eventDate">Event Date *</label>
                <input
                  id="eventDate"
                  name="eventDate"
                  type="date"
                  min={todayString}
                  value={formData.eventDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="deliveryDate">Required Delivery Date *</label>
                <input
                  id="deliveryDate"
                  name="deliveryDate"
                  type="date"
                  min={todayString}
                  value={formData.deliveryDate}
                  onChange={handleChange}
                  required
                />
              </div>

              {hasRentalItems && (
                <div className="checkout-field">
                  <label htmlFor="returnDate">Rental Return Date *</label>
                  <input
                    id="returnDate"
                    name="returnDate"
                    type="date"
                    min={formData.eventDate || todayString}
                    value={formData.returnDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              )}

              <div className="checkout-field full-width">
                <label htmlFor="notes">Additional Requirements</label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="4"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Mention size requirements, measurements, song/theme, special instructions, etc."
                />
              </div>

            </div>
          </section>

          {error && (
            <div className="checkout-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="checkout-submit-btn"
          >
            Submit Booking Request
          </button>

          <p className="checkout-disclaimer">
            This is a demo booking system. Your booking is saved
            in this browser using localStorage. It is not yet
            submitted to a live backend.
            </p>

        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <aside className="checkout-summary">

          <h2>Order Summary</h2>

          {cartItems.map((item) => {
            const unitPrice =
              item.mode === "rent"
                ? item.rentalPrice
                : item.sellingPrice;

            return (
              <div
                className="checkout-summary-item"
                key={`${item.id}-${item.mode}`}
              >
                <div>
                  <strong>{item.name}</strong>
                  <span>
                    {item.mode === "rent" ? "Rent" : "Buy"}
                    {" "} × {item.quantity}
                  </span>
                </div>

                <strong>
                  {formatPrice(unitPrice * item.quantity)}
                </strong>
              </div>
            );
          })}

          <div className="checkout-summary-divider" />

          <div className="checkout-summary-row">
            <span>Rental Subtotal</span>
            <strong>{formatPrice(totals.rentalSubtotal)}</strong>
          </div>

          <div className="checkout-summary-row">
            <span>Purchase Subtotal</span>
            <strong>{formatPrice(totals.purchaseSubtotal)}</strong>
          </div>

          <div className="checkout-summary-row">
            <span>Refundable Deposit</span>
            <strong>{formatPrice(totals.refundableDeposit)}</strong>
          </div>

          <div className="checkout-summary-row">
            <span>Estimated Shipping</span>
            <strong>{formatPrice(shipping)}</strong>
          </div>

          <div className="checkout-summary-divider" />

          <div className="checkout-grand-total">
            <span>Estimated Total</span>
            <strong>{formatPrice(grandTotal)}</strong>
          </div>

          <p className="checkout-summary-note">
            Shipping and availability are estimates. Final charges
            will be confirmed by Kamdhenu Drama after reviewing
            your booking request.
          </p>

          {hasRentalItems && (
            <p className="checkout-summary-note">
              Rental deposit is refundable according to the
              applicable return and inspection policy.
            </p>
          )}

        </aside>

      </form>
    </div>
  );
}

export default Checkout;
