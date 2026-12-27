
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  UserRound,
  MapPin,
  CalendarDays,
  ShoppingBag,
  CheckCircle,
  CreditCard,
} from "lucide-react";

import { createBooking } from "../../services/bookingService";
import { useCart } from "../Context/CartContext";

import {
  calculateCartTotals,
  calculateShipping,
  calculateGrandTotal,
} from "../Cart/cartUtils";

import "./Checkout.css";

// COD purchase subtotal limit.
// Shipping is NOT included in this limit.
const COD_PURCHASE_LIMIT = 15000;

function Checkout() {
  const location = useLocation();

  const deliveryZone = location.state?.deliveryZone || "local";

  const { cartItems, clearCart } = useCart();

  // ------------------------------------------
  // ORDER TYPE
  // ------------------------------------------

  const hasRentalItems = cartItems.some(
    (item) => item.mode === "rent"
  );

  const hasPurchaseItems = cartItems.some(
    (item) => item.mode === "buy"
  );

  // ------------------------------------------
  // FORM DATA
  // ------------------------------------------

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

  // ------------------------------------------
  // PAYMENT STATE
  // ------------------------------------------

  const [paymentMethod, setPaymentMethod] = useState("online");

  const [onlineMethod, setOnlineMethod] = useState("upi");

  // Local delivery uses manual COD confirmation by parents.
  // Other delivery zones use a COD-enabled courier partner.
  const codMode =
    deliveryZone === "local" ? "local" : "courier";

  // ------------------------------------------
  // GENERAL STATE
  // ------------------------------------------

  const [submitted, setSubmitted] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [error, setError] = useState("");

  // Today's date in YYYY-MM-DD format.
  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  // ------------------------------------------
  // CALCULATE ORDER TOTALS
  // ------------------------------------------

  const totals = useMemo(
    () => calculateCartTotals(cartItems),
    [cartItems]
  );

  // ------------------------------------------
  // ACTUAL PURCHASE SUBTOTAL
  // ------------------------------------------

  // Calculate purchase subtotal directly from cart items.
  // This prevents an incorrect or stale total from
  // accidentally allowing COD.

  const purchaseSubtotal = useMemo(() => {
    return cartItems
      .filter((item) => item.mode === "buy")
      .reduce((sum, item) => {
        const unitPrice = Number(
          item.salePrice ??
          item.sellingPrice ??
          item.price ??
          0
        );

        const quantity = Number(item.quantity || 1);

        return (
          sum +
          Math.max(0, unitPrice) *
            Math.max(0, quantity)
        );
      }, 0);
  }, [cartItems]);

  // ------------------------------------------
  // COD ELIGIBILITY
  // ------------------------------------------

  // COD is allowed only when:
  // 1. There are purchase items.
  // 2. There are NO rental items.
  // 3. Actual purchase subtotal is ₹15,000 or less.
  //
  // Shipping is excluded from the threshold.

  const isCODAllowed =
    hasPurchaseItems &&
    !hasRentalItems &&
    purchaseSubtotal <= COD_PURCHASE_LIMIT;

  // If the purchase amount increases above ₹15,000
  // while COD is selected, switch to Online Payment.

  useEffect(() => {
    if (!isCODAllowed && paymentMethod === "cod") {
      setPaymentMethod("online");
    }
  }, [isCODAllowed, paymentMethod]);

  // ------------------------------------------
  // CALCULATE SHIPPING
  // ------------------------------------------

  const shipping = calculateShipping(
    deliveryZone,
    totals.totalWeight,
    totals.totalQuantity
  );

  // ------------------------------------------
  // RENTAL ADVANCE CALCULATION
  // ------------------------------------------

  // Default rental advance is 100%.
  // Parents can adjust the advance after confirming
  // and reviewing the booking.

  const rentalAdvancePercent = 100;

  const rentalAdvanceRequired = Math.round(
    (totals.rentalSubtotal * rentalAdvancePercent) / 100
  );

  const rentalBalanceDue =
    totals.rentalSubtotal - rentalAdvanceRequired;

  // ------------------------------------------
  // PURCHASE PAYMENT CALCULATION
  // ------------------------------------------

  // Full purchase amount is the initial requirement.
  // Parents can approve instalments after reviewing
  // and confirming the booking.

  const purchaseAmountRequired = purchaseSubtotal;

  // ------------------------------------------
  // INITIAL PAYMENT CALCULATION
  // ------------------------------------------

  const initialOrderPaymentRequired =
    purchaseAmountRequired + rentalAdvanceRequired;

  // Security deposit is included in the estimated
  // initial requirement. Parents can adjust the
  // payment settings after confirmation.

  const initialAmountDue =
    initialOrderPaymentRequired +
    totals.refundableDeposit +
    shipping;

  // ------------------------------------------
  // GRAND TOTAL
  // ------------------------------------------

  const grandTotal = calculateGrandTotal({
    productSubtotal: totals.productSubtotal,
    refundableDeposit: totals.refundableDeposit,
    shipping,
  });

  // ------------------------------------------
  // COD AMOUNT
  // ------------------------------------------

  // COD amount = purchase subtotal + shipping.
  // COD is available only for eligible purchase-only bookings.

  const codAmount = purchaseSubtotal + shipping;

  // ------------------------------------------
  // FORMAT CURRENCY
  // ------------------------------------------

  const formatPrice = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  // ------------------------------------------
  // UPDATE FORM FIELDS
  // ------------------------------------------

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setError("");
  };

  // ------------------------------------------
  // HANDLE PAYMENT METHOD
  // ------------------------------------------

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);
    setError("");
  };

  const handleOnlineMethodChange = (method) => {
    setOnlineMethod(method);
    setError("");
  };

  // ------------------------------------------
  // SUBMIT BOOKING REQUEST
  // ------------------------------------------

  const handleSubmit = (event) => {
    event.preventDefault();

    setError("");

    // Check cart.
    if (cartItems.length === 0) {
      setError(
        "Your cart is empty. Please add costumes or accessories first."
      );
      return;
    }

    // Validate COD eligibility.
    if (paymentMethod === "cod" && !isCODAllowed) {
      setError(
        "COD is available only for purchase-only bookings with a purchase subtotal of ₹15,000 or less. Please select Online Payment."
      );
      return;
    }

    // Validate payment method.
    if (
      paymentMethod !== "online" &&
      paymentMethod !== "cod"
    ) {
      setError("Please select a valid payment method.");
      return;
    }

    if (
      paymentMethod === "online" &&
      !["upi", "debit_card", "credit_card", "netbanking"].includes(
        onlineMethod
      )
    ) {
      setError("Please select an online payment option.");
      return;
    }

    // Validate customer name.
    if (!formData.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    // Validate Indian mobile number.
    if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      setError(
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    // Validate address.
    if (
      !formData.address.trim() ||
      !formData.city.trim()
    ) {
      setError(
        "Please enter your complete delivery address."
      );
      return;
    }

    // Validate PIN code.
    if (!/^\d{6}$/.test(formData.pincode)) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    // Validate event date.
    if (
      !formData.eventDate ||
      formData.eventDate < todayString
    ) {
      setError("Please select a valid event date.");
      return;
    }

    // Validate delivery date.
    if (
      !formData.deliveryDate ||
      formData.deliveryDate < todayString
    ) {
      setError("Please select a valid delivery date.");
      return;
    }

    if (formData.deliveryDate > formData.eventDate) {
      setError(
        "Delivery date should be on or before the event date."
      );
      return;
    }

    // Validate rental return date.
    if (
      hasRentalItems &&
      (
        !formData.returnDate ||
        formData.returnDate <= formData.eventDate
      )
    ) {
      setError(
        "Rental return date must be after the event date."
      );
      return;
    }

    // ------------------------------------------
    // PRESERVE CART ITEM INFORMATION
    // ------------------------------------------

    const bookingItems = cartItems.map((item) => {
      const normalizedSalePrice =
        item.salePrice ??
        item.sellingPrice ??
        item.price ??
        0;

      return {
        ...item,

        itemType: item.itemType || "costume",

        // Preserve a consistent purchase price field
        // for bookingService COD validation.
        ...(item.mode === "buy"
          ? { salePrice: normalizedSalePrice }
          : {}),

        // Preserve combo information.
        comboId: item.comboId || null,
        comboName: item.comboName || "",

        comboAccessoryIds: Array.isArray(
          item.comboAccessoryIds
        )
          ? [...item.comboAccessoryIds]
          : [],

        includedAccessories: Array.isArray(
          item.includedAccessories
        )
          ? [...item.includedAccessories]
          : [],

        isCombo: Boolean(item.isCombo),
      };
    });

    // ------------------------------------------
    // PREPARE BOOKING INFORMATION
    // ------------------------------------------

    const bookingData = {
      customer: {
        fullName: formData.fullName.trim(),
        phone: formData.phone,
        email: formData.email.trim(),
      },

      items: bookingItems,

      deliveryAddress: {
        address: formData.address.trim(),
        landmark: formData.landmark.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode,
      },

      eventDetails: {
        eventType: formData.eventType,
        eventDate: formData.eventDate,
        deliveryDate: formData.deliveryDate,

        returnDate: hasRentalItems
          ? formData.returnDate
          : null,

        notes: formData.notes.trim(),
      },

      deliveryZone,

      // ----------------------------------------
      // TOTALS
      // ----------------------------------------

      totals: {
        rentalSubtotal: totals.rentalSubtotal,
        purchaseSubtotal,
        refundableDeposit: totals.refundableDeposit,
        shipping,
        productSubtotal: totals.productSubtotal,
        grandTotal,
        totalWeight: totals.totalWeight,
        totalQuantity: totals.totalQuantity,
      },

      // ----------------------------------------
      // PAYMENT INFORMATION
      // ----------------------------------------

      payment: {
        checkoutMethod: paymentMethod,

        onlineMethod:
          paymentMethod === "online"
            ? onlineMethod
            : null,

        codMode:
          paymentMethod === "cod"
            ? codMode
            : null,

        rentalAdvancePercent,

        rentalAdvanceRequired,

        rentalBalanceDue,

        purchaseAmountRequired,

        initialOrderPaymentRequired,

        initialAmountDue,

        codAmount:
          paymentMethod === "cod"
            ? codAmount
            : 0,
      },
    };

    // ------------------------------------------
    // SAVE BOOKING
    // ------------------------------------------

    const result = createBooking(bookingData);

    if (!result.success) {
      setError(result.message);
      return;
    }

    // Save booking details for confirmation screen.
    setCreatedBooking(result.booking);

    // Clear cart only after successful booking creation.
    clearCart();

    setSubmitted(true);
  };

  // ------------------------------------------
  // EMPTY CART
  // ------------------------------------------

  if (cartItems.length === 0 && !submitted) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">
          <ShoppingBag size={55} />

          <h2>Your cart is empty</h2>

          <p>
            Add costumes or accessories to your cart before
            proceeding to checkout.
          </p>

          <div className="checkout-empty-actions">
            <Link
              to="/costumes"
              className="checkout-primary-btn"
            >
              Explore Costumes
            </Link>

            <Link
              to="/accessories"
              className="checkout-primary-btn"
            >
              Explore Accessories
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------
  // BOOKING CONFIRMATION SCREEN
  // ------------------------------------------

  if (submitted) {
    const savedPayment = createdBooking?.payment || {};

    const savedInitialAmount =
      savedPayment.initialAmountDue ??
      initialAmountDue;

    const savedCheckoutMethod =
      savedPayment.checkoutMethod ||
      paymentMethod;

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

            <strong>
              {createdBooking?.bookingId}
            </strong>

            <span>Customer</span>

            <strong>
              {createdBooking?.customer?.fullName}
            </strong>

            <span>Mobile Number</span>

            <strong>
              {createdBooking?.customer?.phone}
            </strong>

            <span>Estimated Order Total</span>

            <strong>
              {formatPrice(
                createdBooking?.totals?.grandTotal
              )}
            </strong>

            <span>Selected Payment Method</span>

            <strong>
              {savedCheckoutMethod === "cod"
                ? "Cash on Delivery"
                : "Online Payment"}
            </strong>

            {savedCheckoutMethod === "online" && (
              <>
                <span>Preferred Online Payment Option</span>

                <strong>
                  {(
                    savedPayment.onlineMethod ||
                    onlineMethod
                  )
                    .replace("_", " ")
                    .toUpperCase()}
                </strong>
              </>
            )}

            <span>Estimated Initial Amount</span>

            <strong>
              {formatPrice(savedInitialAmount)}
            </strong>

            {hasRentalItems && (
              <>
                <span>Remaining Rental Balance</span>

                <strong>
                  {formatPrice(rentalBalanceDue)}
                </strong>
              </>
            )}

            {savedCheckoutMethod === "cod" && (
              <>
                <span>COD Amount</span>

                <strong>
                  {formatPrice(
                    savedPayment.codAmount ?? codAmount
                  )}
                </strong>
              </>
            )}
          </div>

          <p className="success-note">
            Your booking request is awaiting confirmation.
            No payment has been collected at this stage.
            After reviewing availability, the parents will
            confirm your booking and communicate the payment
            amount and deadline. Actual online payment
            processing will be connected through the payment
            gateway later.
          </p>

          <div className="checkout-success-links">
            <Link
              to="/costumes"
              className="checkout-primary-btn"
            >
              Explore Costumes
            </Link>

            <Link
              to="/accessories"
              className="checkout-primary-btn"
            >
              Explore Accessories
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------
  // CHECKOUT PAGE
  // ------------------------------------------

  return (
    <div className="checkout-page">
      <div className="checkout-header">
        <h1>Checkout</h1>

        <p>
          Provide your details to request your costume and
          accessory booking.
        </p>
      </div>

      <form
        className="checkout-layout"
        onSubmit={handleSubmit}
      >
        {/* ====================================== */}
        {/* LEFT: CUSTOMER FORM */}
        {/* ====================================== */}

        <div className="checkout-form-section">

          {/* CUSTOMER DETAILS */}

          <section className="checkout-card">
            <h2>
              <UserRound size={21} />
              Customer Information
            </h2>

            <div className="checkout-form-grid">
              <div className="checkout-field full-width">
                <label htmlFor="fullName">
                  Full Name *
                </label>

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
                <label htmlFor="phone">
                  Mobile Number *
                </label>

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
                <label htmlFor="email">
                  Email Address
                </label>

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
                <label htmlFor="address">
                  Full Address *
                </label>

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
                <label htmlFor="landmark">
                  Landmark
                </label>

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
                <label htmlFor="city">
                  City *
                </label>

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
                <label htmlFor="state">
                  State *
                </label>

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
                <label htmlFor="pincode">
                  PIN Code *
                </label>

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
                <label htmlFor="eventType">
                  Function / Event Type *
                </label>

                <select
                  id="eventType"
                  name="eventType"
                  value={formData.eventType}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    Select event type
                  </option>

                  <option value="Annual Function">
                    Annual Function
                  </option>

                  <option value="School Cultural Program">
                    School Cultural Program
                  </option>

                  <option value="Dance Performance">
                    Dance Performance
                  </option>

                  <option value="Drama / Skit">
                    Drama / Skit
                  </option>

                  <option value="Festival Celebration">
                    Festival Celebration
                  </option>

                  <option value="Other">
                    Other
                  </option>
                </select>
              </div>

              <div className="checkout-field">
                <label htmlFor="eventDate">
                  Event Date *
                </label>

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
                <label htmlFor="deliveryDate">
                  Required Delivery Date *
                </label>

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
                  <label htmlFor="returnDate">
                    Rental Return Date *
                  </label>

                  <input
                    id="returnDate"
                    name="returnDate"
                    type="date"
                    min={
                      formData.eventDate || todayString
                    }
                    value={formData.returnDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              )}

              <div className="checkout-field full-width">
                <label htmlFor="notes">
                  Additional Requirements
                </label>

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

          {/* PAYMENT METHOD */}

          <section className="checkout-card">
            <h2>
              <CreditCard size={21} />
              Payment Method
            </h2>

            <p className="checkout-payment-intro">
              Select your preferred payment method. Payment
              will be arranged after your booking is reviewed
              and confirmed by Kamdhenu Drama.
            </p>

            <div className="checkout-payment-methods">

              {/* ONLINE PAYMENT OPTION */}

              <label className="checkout-payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={paymentMethod === "online"}
                  onChange={() =>
                    handlePaymentMethodChange("online")
                  }
                />

                <div>
                  <strong>Online Payment</strong>

                  <p>
                    Pay using UPI, debit card, credit card
                    or net banking after booking confirmation.
                  </p>
                </div>
              </label>

              {/* COD OPTION */}

              {isCODAllowed && (
                <label className="checkout-payment-option">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() =>
                      handlePaymentMethodChange("cod")
                    }
                  />

                  <div>
                    <strong>Cash on Delivery (COD)</strong>

                    <p>
                      Pay when your purchase order is delivered.
                    </p>
                  </div>
                </label>
              )}
            </div>

            {/* ONLINE PAYMENT SUB OPTIONS */}

            {paymentMethod === "online" && (
              <div className="checkout-online-options">
                <h3>Choose Preferred Online Payment Option</h3>

                <label className="checkout-online-option">
                  <input
                    type="radio"
                    name="onlineMethod"
                    value="upi"
                    checked={onlineMethod === "upi"}
                    onChange={() =>
                      handleOnlineMethodChange("upi")
                    }
                  />

                  <span>UPI</span>
                </label>

                <label className="checkout-online-option">
                  <input
                    type="radio"
                    name="onlineMethod"
                    value="debit_card"
                    checked={onlineMethod === "debit_card"}
                    onChange={() =>
                      handleOnlineMethodChange("debit_card")
                    }
                  />

                  <span>Debit Card</span>
                </label>

                <label className="checkout-online-option">
                  <input
                    type="radio"
                    name="onlineMethod"
                    value="credit_card"
                    checked={onlineMethod === "credit_card"}
                    onChange={() =>
                      handleOnlineMethodChange("credit_card")
                    }
                  />

                  <span>Credit Card</span>
                </label>

                <label className="checkout-online-option">
                  <input
                    type="radio"
                    name="onlineMethod"
                    value="netbanking"
                    checked={onlineMethod === "netbanking"}
                    onChange={() =>
                      handleOnlineMethodChange("netbanking")
                    }
                  />

                  <span>Net Banking</span>
                </label>
              </div>
            )}

            {/* COD INFORMATION */}

            {paymentMethod === "cod" && isCODAllowed && (
              <div className="checkout-payment-note">
                <strong>Cash on Delivery Information</strong>

                {codMode === "local" ? (
                  <p>
                    For local delivery, cash collection will
                    be confirmed manually by Kamdhenu Drama
                    or its local delivery person.
                  </p>
                ) : (
                  <p>
                    For out-of-city delivery, COD will be
                    available only through a courier partner
                    that supports Cash on Delivery. The courier
                    partner will collect the amount and remit
                    it to Kamdhenu Drama.
                  </p>
                )}

                <p>
                  COD is available only for purchase-only
                  bookings with a purchase subtotal of
                  ₹15,000 or less. Rental and mixed bookings
                  must use Online Payment.
                </p>
              </div>
            )}

            {/* RENTAL / MIXED PAYMENT INFORMATION */}

            {hasRentalItems && (
              <div className="checkout-payment-note">
                <strong>Important Rental Payment Rules</strong>

                <ul>
                  <li>
                    The default rental advance is 100%.
                    Parents can adjust the advance amount
                    after reviewing your booking.
                  </li>

                  <li>
                    The refundable security deposit is
                    determined and confirmed by the parents.
                  </li>

                  {hasPurchaseItems && (
                    <li>
                      The full purchase amount is required
                      before dispatch or handover, unless
                      parents approve an instalment schedule.
                    </li>
                  )}

                  <li>
                    Any remaining rental balance must be paid
                    before costume dispatch or handover.
                  </li>
                </ul>

                <p>
                  Cash paid directly to Kamdhenu Drama can
                  be recorded manually by the parents in
                  the booking.
                </p>
              </div>
            )}

            {!hasRentalItems && hasPurchaseItems && (
              <div className="checkout-payment-note">
                <strong>Purchase Payment Information</strong>

                <p>
                  Purchase-only bookings with a purchase
                  subtotal of ₹15,000 or less can use Online
                  Payment or Cash on Delivery. For purchase
                  subtotals above ₹15,000, COD is unavailable.
                  Parents may approve instalments after
                  confirming the booking. The full purchase
                  amount must be collected before dispatch,
                  except for an approved COD booking.
                </p>
              </div>
            )}

            <div className="checkout-payment-note">
              <strong>Important: No Payment at This Stage</strong>

              <p>
                Submitting this form only creates a booking
                request. It does not collect payment. Parents
                will first check availability, confirm the
                booking, and communicate the payment amount
                and deadline.
              </p>
            </div>
          </section>

          {/* ERROR MESSAGE */}

          {error && (
            <div
              className="checkout-error"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* SUBMIT BUTTON */}

          <button
            type="submit"
            className="checkout-submit-btn"
          >
            Submit Booking Request
          </button>

          <p className="checkout-disclaimer">
            This is a demo booking system. Your booking is
            saved in this browser using localStorage. Actual
            online payment processing and the live backend
            are not connected yet.
          </p>
        </div>

        {/* ====================================== */}
        {/* RIGHT: ORDER SUMMARY */}
        {/* ====================================== */}

        <aside className="checkout-summary">
          <h2>Order Summary</h2>

          {/* CART ITEMS */}

          {cartItems.map((item) => {
            const itemType = item.itemType || "costume";

            const unitPrice =
              item.mode === "rent"
                ? item.rentalPrice
                : (
                    item.salePrice ??
                    item.sellingPrice ??
                    item.price ??
                    0
                  );

            return (
              <div
                className="checkout-summary-item"
                key={`${itemType}-${item.id}-${item.mode}-${item.comboId || "standard"}`}
              >
                <div>
                  <strong>{item.name}</strong>

                  <span className="checkout-item-type">
                    {itemType === "accessory"
                      ? "Accessory"
                      : "Costume"}
                  </span>

                  {item.isCombo && (
                    <div className="checkout-combo-details">
                      <strong className="checkout-combo-name">
                        {item.comboName}
                      </strong>

                      <span>Included accessories:</span>

                      <ul>
                        {(item.includedAccessories || []).map(
                          (accessory, index) => (
                            <li key={`${accessory}-${index}`}>
                              {accessory}
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  <span>
                    {item.mode === "rent" ? "Rent" : "Buy"}
                    {" "}× {item.quantity}
                  </span>
                </div>

                <strong>
                  {formatPrice(
                    unitPrice * item.quantity
                  )}
                </strong>
              </div>
            );
          })}

          <div className="checkout-summary-divider" />

          {/* PRODUCT SUBTOTALS */}

          <div className="checkout-summary-row">
            <span>Rental Subtotal</span>

            <strong>
              {formatPrice(totals.rentalSubtotal)}
            </strong>
          </div>

          <div className="checkout-summary-row">
            <span>Purchase Subtotal</span>

            <strong>
              {formatPrice(purchaseSubtotal)}
            </strong>
          </div>

          {/* COD LIMIT INFORMATION */}

          {hasPurchaseItems && !hasRentalItems && (
            <p className="checkout-summary-note">
              COD limit: ₹10,000 purchase subtotal.
              {purchaseSubtotal > COD_PURCHASE_LIMIT
                ? " Your order exceeds this limit, so COD is unavailable."
                : " Your order is within the COD limit."}
            </p>
          )}

          {/* RENTAL PAYMENT BREAKDOWN */}

          {hasRentalItems && (
            <>
              <div className="checkout-summary-divider" />

              <h3>Rental Payment Estimate</h3>

              <div className="checkout-summary-row">
                <span>
                  Default Rental Advance ({rentalAdvancePercent}%)
                </span>

                <strong>
                  {formatPrice(rentalAdvanceRequired)}
                </strong>
              </div>

              <div className="checkout-summary-row">
                <span>Remaining Rental Balance</span>

                <strong>
                  {formatPrice(rentalBalanceDue)}
                </strong>
              </div>

              <p className="checkout-summary-note">
                Parents can change the advance and payment
                schedule after confirming your booking.
              </p>
            </>
          )}

          {/* DEPOSIT AND SHIPPING */}

          <div className="checkout-summary-divider" />

          <div className="checkout-summary-row">
            <span>Refundable Deposit</span>

            <strong>
              {formatPrice(totals.refundableDeposit)}
            </strong>
          </div>

          <div className="checkout-summary-row">
            <span>Estimated Shipping</span>

            <strong>
              {formatPrice(shipping)}
            </strong>
          </div>

          <div className="checkout-summary-divider" />

          {/* GRAND TOTAL */}

          <div className="checkout-grand-total">
            <span>Estimated Total</span>

            <strong>
              {formatPrice(grandTotal)}
            </strong>
          </div>

          {/* INITIAL PAYMENT ESTIMATE */}

          <div className="checkout-summary-divider" />

          {paymentMethod === "online" && (
            <>
              <div className="checkout-initial-due">
                <span>Estimated Initial Amount</span>

                <strong>
                  {formatPrice(initialAmountDue)}
                </strong>
              </div>

              <p className="checkout-summary-note">
                This is an estimate based on the current
                payment breakdown. Parents will confirm
                the actual amount, advance, deposit and
                deadline after reviewing your booking.
                No payment is collected now.
              </p>
            </>
          )}

          {paymentMethod === "cod" && isCODAllowed && (
            <>
              <div className="checkout-initial-due">
                <span>Amount Payable at Delivery</span>

                <strong>
                  {formatPrice(codAmount)}
                </strong>
              </div>

              <p className="checkout-summary-note">
                No online advance is required for this
                purchase-only COD booking. The amount will
                be collected at delivery and recorded
                after actual collection or courier settlement.
              </p>
            </>
          )}

          {/* GENERAL NOTES */}

          <p className="checkout-summary-note">
            Shipping and availability are estimates.
            Final charges will be confirmed by Kamdhenu
            Drama after reviewing your booking request.
          </p>

          {hasRentalItems && (
            <p className="checkout-summary-note">
              Rental deposit is refundable according to
              the applicable return and inspection policy.
            </p>
          )}
        </aside>
      </form>
    </div>
  );
}

export default Checkout;
