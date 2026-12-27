
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  UserRound,
  MapPin,
  ShoppingBag,
  Settings,
  LogOut,
  Edit,
  Phone,
  Mail,
  CalendarDays,
  Save,
  X,
  Package,
  Truck,
  Ban,
  CreditCard,
  IndianRupee,
} from "lucide-react";

import {
  getBookings,
  cancelBooking,
  getBookingPaymentSummary,
} from "../../services/bookingService";

import "./Profile.css";

// --------------------------------------------------
// INITIAL DATA
// --------------------------------------------------

const initialProfile = {
  name: "Customer Name",
  email: "customer@example.com",
  phone: "",
  joined: "December 2026",
};

const statusLabels = {
  order_placed: "Order Placed",
  confirmed: "Booking Confirmed",
  preparing: "Preparing",
  packed: "Packed",
  ready_for_handover: "Ready for Handover",
  dispatched: "Dispatched",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  handed_over: "Handed Over",
  partially_returned: "Partially Returned",
  returned: "Returned",
  cancelled: "Cancelled",
};

const CANCELLATION_ALLOWED_STATUSES = [
  "order_placed",
  "confirmed",
];

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

function formatPrice(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getPaymentStatusLabel(status) {
  const labels = {
    paid: "Paid",
    partially_paid: "Partially Paid",
    overdue: "Overdue",
    pending: "Pending",
  };

  return labels[status] || "Pending";
}

// --------------------------------------------------
// CUSTOMER PAYMENT SUMMARY
// --------------------------------------------------

function CustomerPaymentSummary({ booking }) {
  const summary = getBookingPaymentSummary(booking);

  if (!summary) return null;

  const installmentProgress =
    summary.purchaseInstallmentProgress || [];

  const purchaseAmount = Number(summary.purchaseSubtotal) || 0;
  const rentalAmount = Number(summary.rentalSubtotal) || 0;
  const shipping = Number(summary.shipping) || 0;
  const deposit = Number(summary.refundableDeposit) || 0;

  const received = Number(summary.netPaidAmount) || 0;
  const remaining = Number(summary.remainingBalance) || 0;

  const purchasePaid = Number(summary.purchasePaid) || 0;
  const purchaseRemaining = Number(summary.purchaseRemaining) || 0;

  const rentalAdvanceRequired =
    Number(summary.rentalAdvanceRequired) || 0;

  const rentalAdvancePaid =
    Number(summary.rentalAdvancePaid) || 0;

  const rentalBalanceDue =
    Number(summary.rentalBalanceDue) || 0;

  const shippingPaid = Number(summary.shippingPaid) || 0;
  const shippingRemaining =
    Number(summary.shippingRemaining) || 0;

  const depositCollected =
    Number(summary.depositCollected) || 0;

  const depositRemaining =
    Number(summary.depositRemaining) || 0;

  const purchaseProgress =
    purchaseAmount > 0
      ? Math.min(100, (purchasePaid / purchaseAmount) * 100)
      : 0;

  const rentalProgress =
    rentalAdvanceRequired > 0
      ? Math.min(
          100,
          (rentalAdvancePaid / rentalAdvanceRequired) * 100
        )
      : 0;

  const shippingProgress =
    shipping > 0
      ? Math.min(100, (shippingPaid / shipping) * 100)
      : 0;

  return (
    <div className="customer-payment-summary">
      <div className="customer-payment-heading">
        <div>
          <h3>
            <CreditCard size={19} />
            Payment Summary
          </h3>

          <p>
            View your payment requirements and payment progress.
          </p>
        </div>

        <span
          className={`customer-payment-status ${
            remaining <= 0 ? "paid" : "pending"
          }`}
        >
          {remaining <= 0
            ? "Payment Complete"
            : "Payment Pending"}
        </span>
      </div>

      {/* TOTAL PAYMENT */}

      <div className="customer-payment-total-grid">
        <div className="customer-payment-total-card">
          <span>Total Booking Amount</span>
          <strong>{formatPrice(summary.grandTotal)}</strong>
        </div>

        <div className="customer-payment-total-card">
          <span>Amount Received</span>
          <strong className="payment-success-text">
            {formatPrice(received)}
          </strong>
        </div>

        <div className="customer-payment-total-card">
          <span>Remaining Amount</span>
          <strong className="payment-pending-text">
            {formatPrice(remaining)}
          </strong>
        </div>
      </div>

      {summary.dueDate && remaining > 0 && (
        <div className="customer-payment-deadline">
          Payment Deadline:{" "}
          <strong>{formatDateTime(summary.dueDate)}</strong>
        </div>
      )}

      {/* PURCHASE PAYMENT */}

      {purchaseAmount > 0 && (
        <div className="customer-payment-section">
          <h4>Purchase Payment</h4>

          <div className="customer-payment-line">
            <span>Purchase Amount</span>
            <strong>{formatPrice(purchaseAmount)}</strong>
          </div>

          <div className="customer-payment-line">
            <span>Amount Paid</span>
            <strong className="payment-success-text">
              {formatPrice(purchasePaid)}
            </strong>
          </div>

          <div className="customer-payment-line">
            <span>Remaining Purchase Amount</span>
            <strong>{formatPrice(purchaseRemaining)}</strong>
          </div>

          <div className="customer-payment-progress">
            <div className="customer-payment-progress-track">
              <div
                className="customer-payment-progress-fill"
                style={{ width: `${purchaseProgress}%` }}
              />
            </div>
            <span>{Math.round(purchaseProgress)}% paid</span>
          </div>

          {/* PURCHASE INSTALMENTS */}

          {installmentProgress.length > 0 && (
            <div className="customer-installment-section">
              <h5>Purchase Instalment Schedule</h5>

              <div className="customer-installment-list">
                {installmentProgress.map((installment, index) => (
                  <div
                    className="customer-installment-card"
                    key={installment.installmentId || index}
                  >
                    <div className="customer-installment-header">
                      <strong>
                        {installment.label ||
                          `Instalment ${index + 1}`}
                      </strong>

                      <span
                        className={`customer-installment-status ${
                          installment.status || "pending"
                        }`}
                      >
                        {getPaymentStatusLabel(installment.status)}
                      </span>
                    </div>

                    <div className="customer-payment-line">
                      <span>Instalment Amount</span>
                      <strong>
                        {formatPrice(installment.amount)}
                      </strong>
                    </div>

                    <div className="customer-payment-line">
                      <span>Paid</span>
                      <strong className="payment-success-text">
                        {formatPrice(installment.paid)}
                      </strong>
                    </div>

                    <div className="customer-payment-line">
                      <span>Remaining</span>
                      <strong>
                        {formatPrice(installment.remaining)}
                      </strong>
                    </div>

                    <div className="customer-installment-due">
                      Due Date:{" "}
                      <strong>
                        {formatDate(installment.dueDate)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* RENTAL PAYMENT */}

      {rentalAmount > 0 && (
        <div className="customer-payment-section">
          <h4>Rental Payment</h4>

          <div className="customer-payment-line">
            <span>Total Rental Amount</span>
            <strong>{formatPrice(rentalAmount)}</strong>
          </div>

          <div className="customer-payment-line">
            <span>Rental Advance Required</span>
            <strong>{formatPrice(rentalAdvanceRequired)}</strong>
          </div>

          <div className="customer-payment-line">
            <span>Rental Advance Paid</span>
            <strong className="payment-success-text">
              {formatPrice(rentalAdvancePaid)}
            </strong>
          </div>

          <div className="customer-payment-progress">
            <div className="customer-payment-progress-track">
              <div
                className="customer-payment-progress-fill"
                style={{ width: `${rentalProgress}%` }}
              />
            </div>
            <span>
              {Math.round(rentalProgress)}% of advance paid
            </span>
          </div>

          <div className="customer-payment-line">
            <span>Remaining Rental Balance</span>
            <strong>{formatPrice(rentalBalanceDue)}</strong>
          </div>

          {rentalBalanceDue > 0 && (
            <p className="customer-payment-note">
              The remaining rental balance must be paid before
              dispatch or physical handover, according to the
              agreed payment schedule.
            </p>
          )}
        </div>
      )}

      {/* SHIPPING */}

      {shipping > 0 && (
        <div className="customer-payment-section">
          <h4>Shipping Payment</h4>

          <div className="customer-payment-line">
            <span>Shipping Amount</span>
            <strong>{formatPrice(shipping)}</strong>
          </div>

          <div className="customer-payment-line">
            <span>Shipping Paid</span>
            <strong className="payment-success-text">
              {formatPrice(shippingPaid)}
            </strong>
          </div>

          <div className="customer-payment-line">
            <span>Shipping Remaining</span>
            <strong>{formatPrice(shippingRemaining)}</strong>
          </div>

          <div className="customer-payment-progress">
            <div className="customer-payment-progress-track">
              <div
                className="customer-payment-progress-fill"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
            <span>{Math.round(shippingProgress)}% paid</span>
          </div>
        </div>
      )}

      {/* REFUNDABLE DEPOSIT */}

      {deposit > 0 && (
        <div className="customer-payment-section customer-deposit-section">
          <h4>
            <IndianRupee size={17} />
            Refundable Security Deposit
          </h4>

          <div className="customer-payment-line">
            <span>Deposit Required</span>
            <strong>{formatPrice(deposit)}</strong>
          </div>

          <div className="customer-payment-line">
            <span>Deposit Collected</span>
            <strong className="payment-success-text">
              {formatPrice(depositCollected)}
            </strong>
          </div>

          <div className="customer-payment-line">
            <span>Deposit Remaining</span>
            <strong>{formatPrice(depositRemaining)}</strong>
          </div>

          <p className="customer-payment-note">
            The security deposit is refundable after the rental
            items are returned and inspected, subject to the
            applicable return conditions.
          </p>

          {Number(summary.depositToRefund) > 0 && (
            <div className="customer-payment-line">
              <span>Deposit Pending Refund</span>
              <strong>
                {formatPrice(summary.depositToRefund)}
              </strong>
            </div>
          )}
        </div>
      )}

      {/* COD INFORMATION */}

      {summary.checkoutMethod === "cod" && (
        <div className="customer-cod-information">
          <h4>Cash on Delivery</h4>

          <div className="customer-payment-line">
            <span>COD Amount</span>
            <strong>{formatPrice(summary.codAmount)}</strong>
          </div>

          <p>
            {summary.codStatus === "settled" ||
            summary.codStatus === "collected"
              ? "Your COD payment has been recorded as received."
              : "COD payment will be recorded as received only after actual collection or courier settlement."}
          </p>
        </div>
      )}

      {/* PAYMENT HISTORY */}

      {summary.history?.length > 0 && (
        <div className="customer-payment-section">
          <h4>Payment History</h4>

          <div className="customer-payment-history">
            {summary.history.map((entry, index) => (
              <div
                className="customer-payment-history-item"
                key={entry.id || index}
              >
                <div>
                  <strong>
                    {(entry.type || "Payment")
                      .replaceAll("_", " ")
                      .replace(/\b\w/g, (letter) =>
                        letter.toUpperCase()
                      )}
                  </strong>

                  <small>
                    {formatDateTime(
                      entry.date || entry.createdAt
                    )}
                  </small>
                </div>

                <strong>{formatPrice(entry.amount)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// PROFILE COMPONENT
// --------------------------------------------------

function Profile() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("profile");
  const [profile, setProfile] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [bookings, setBookings] = useState([]);

  // Load bookings when the Orders tab is opened.
  useEffect(() => {
    if (activeTab === "orders") {
      loadBookings();
    }
  }, [activeTab]);

  const loadBookings = () => {
    const savedBookings = getBookings();
    setBookings(Array.isArray(savedBookings) ? savedBookings : []);
  };

  // ------------------------------------------------
  // PROFILE HANDLERS
  // ------------------------------------------------

  const handleChange = (e) => {
    setProfile((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSave = () => {
    if (!profile.name.trim() || !profile.email.trim()) {
      alert("Name and email are required.");
      return;
    }

    setEditing(false);
    alert("Profile updated in this demo!");
  };

  const getStatusLabel = (status) => {
    return statusLabels[status] || "Order Placed";
  };

  // ------------------------------------------------
  // RETURN ITEM NAME
  // ------------------------------------------------

  const getReturnItemName = (booking, returnItem) => {
    const returnId = String(returnItem.id);
    const returnType = returnItem.itemType || "costume";

    const directItem = booking.items?.find(
      (item) =>
        String(item.id) === returnId &&
        (item.itemType || "costume") === returnType
    );

    if (directItem?.name) {
      return directItem.name;
    }

    if (returnType === "accessory") {
      for (const item of booking.items || []) {
        const includedAccessory =
          item.includedAccessories?.find(
            (accessory) => String(accessory.id) === returnId
          );

        if (includedAccessory?.name) {
          return includedAccessory.name;
        }
      }

      return "Accessory";
    }

    return "Costume";
  };

  // ------------------------------------------------
  // CANCEL BOOKING
  // ------------------------------------------------

  const handleCancelBooking = async (booking) => {
    const currentStatus =
      booking.deliveryTracking?.status ||
      booking.status ||
      "order_placed";

    if (!CANCELLATION_ALLOWED_STATUSES.includes(currentStatus)) {
      alert(
        "Cancellation is not allowed after costume preparation starts."
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel booking ${booking.bookingId}?`
    );

    if (!confirmed) return;

    const reason = window.prompt(
      "Please enter your cancellation reason:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
      alert("Please enter a cancellation reason.");
      return;
    }

    const result = await cancelBooking(
      booking.bookingId,
      reason.trim()
    );

    if (result.success) {
      loadBookings();
      alert("Your booking has been cancelled successfully.");
    } else {
      alert(result.message || "Unable to cancel this booking.");
    }
  };

  // ------------------------------------------------
  // PROFILE MENU
  // ------------------------------------------------

  const menuItems = [
    { id: "profile", label: "My Profile", icon: UserRound },
    { id: "addresses", label: "My Addresses", icon: MapPin },
    { id: "orders", label: "My Orders", icon: ShoppingBag },
    { id: "settings", label: "Account Settings", icon: Settings },
  ];

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <h1>My Account</h1>
        <p>Manage your Kamdhenu Drama account</p>
      </div>

      <div className="profile-layout">
        {/* SIDEBAR */}

        <aside className="profile-sidebar">
          <div className="profile-user">
            <div className="profile-avatar">
              <UserRound size={35} />
            </div>

            <h3>{profile.name}</h3>
            <p>{profile.email}</p>
          </div>

          <div className="profile-menu">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={
                    activeTab === item.id ? "active" : ""
                  }
                  onClick={() => {
                    setActiveTab(item.id);
                    setEditing(false);
                  }}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              className="logout-option"
              onClick={() =>
                alert(
                  "Logout will be connected to backend later."
                )
              }
            >
              <LogOut size={19} />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT */}

        <main className="profile-content">
          {/* MY PROFILE */}

          {activeTab === "profile" && (
            <section>
              <div className="content-header">
                <div>
                  <h2>Personal Information</h2>
                  <p>Manage your personal details.</p>
                </div>

                {!editing ? (
                  <button
                    className="edit-button"
                    onClick={() => setEditing(true)}
                  >
                    <Edit size={16} />
                    Edit Profile
                  </button>
                ) : (
                  <button
                    className="cancel-button"
                    onClick={() => {
                      setProfile(initialProfile);
                      setEditing(false);
                    }}
                  >
                    <X size={16} />
                    Cancel
                  </button>
                )}
              </div>

              <div className="profile-form">
                <div className="profile-field">
                  <label>Full Name</label>
                  <div className="field-input">
                    <UserRound size={18} />
                    <input
                      name="name"
                      value={profile.name}
                      onChange={handleChange}
                      disabled={!editing}
                    />
                  </div>
                </div>

                <div className="profile-field">
                  <label>Email Address</label>
                  <div className="field-input">
                    <Mail size={18} />
                    <input
                      name="email"
                      type="email"
                      value={profile.email}
                      onChange={handleChange}
                      disabled={!editing}
                    />
                  </div>
                </div>

                <div className="profile-field">
                  <label>Mobile Number</label>
                  <div className="field-input">
                    <Phone size={18} />
                    <input
                      name="phone"
                      value={profile.phone}
                      onChange={handleChange}
                      placeholder="Enter mobile number"
                      disabled={!editing}
                    />
                  </div>
                </div>

                <div className="profile-field">
                  <label>Member Since</label>
                  <div className="field-input">
                    <CalendarDays size={18} />
                    <input value={profile.joined} disabled />
                  </div>
                </div>
              </div>

              {editing && (
                <button className="save-button" onClick={handleSave}>
                  <Save size={17} />
                  Save Changes
                </button>
              )}
            </section>
          )}

          {/* MY ADDRESSES */}

          {activeTab === "addresses" && (
            <section>
              <h2>My Addresses</h2>
              <p className="empty-message">
                You haven't added any addresses yet. Address
                management will be implemented here.
              </p>
            </section>
          )}

          {/* MY ORDERS */}

          {activeTab === "orders" && (
            <section className="my-orders-section">
              <div className="content-header">
                <div>
                  <h2>My Orders</h2>
                  <p>
                    View your bookings, payment schedule and track
                    your costumes.
                  </p>
                </div>

                <button
                  className="orders-refresh-btn"
                  onClick={loadBookings}
                >
                  Refresh
                </button>
              </div>

              {bookings.length === 0 ? (
                <div className="orders-empty">
                  <ShoppingBag size={50} />
                  <h3>No Orders Yet</h3>
                  <p>
                    Your rental and purchase bookings will appear
                    here after checkout.
                  </p>
                </div>
              ) : (
                <div className="profile-orders-list">
                  {bookings.map((booking) => {
                    const currentStatus =
                      booking.deliveryTracking?.status ||
                      booking.status ||
                      "order_placed";

                    const rentalTracking = booking.rentalTracking;
                    const returnItems =
                      rentalTracking?.returnItems || [];

                    const canCancel =
                      CANCELLATION_ALLOWED_STATUSES.includes(
                        currentStatus
                      );

                    return (
                      <div
                        className="profile-order-card"
                        key={booking.bookingId}
                      >
                        {/* ORDER HEADER */}

                        <div className="profile-order-header">
                          <div>
                            <span>Booking ID</span>
                            <strong>{booking.bookingId}</strong>
                          </div>

                          <span className="profile-order-status">
                            {getStatusLabel(
                              rentalTracking?.status === "returned" ||
                              rentalTracking?.status ===
                                "partially_returned"
                                ? rentalTracking.status
                                : currentStatus
                            )}
                          </span>
                        </div>

                        {/* ORDER INFORMATION */}

                        <div className="profile-order-info">
                          <div>
                            <CalendarDays size={16} />
                            <span>
                              {formatDate(booking.createdAt)}
                            </span>
                          </div>

                          <div>
                            <Package size={16} />
                            <span>
                              {booking.totals?.totalQuantity || 0}{" "}
                              item(s)
                            </span>
                          </div>

                          <div>
                            <MapPin size={16} />
                            <span>
                              {booking.deliveryAddress?.city ||
                                "Location unavailable"}
                            </span>
                          </div>
                        </div>

                        {/* ORDERED ITEMS */}

                        <div className="profile-order-items">
                          {booking.items?.map((item, index) => (
                            <div
                              className="profile-order-item"
                              key={`${item.id}-${item.mode}-${index}`}
                            >
                              <div className="profile-order-image">
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                  />
                                ) : (
                                  <span>🎭</span>
                                )}
                              </div>

                              <div className="profile-order-item-details">
                                <strong>{item.name}</strong>

                                <span>
                                  {item.mode === "rent" ? "Rent" : "Buy"}
                                  {" "}× {item.quantity}
                                </span>

                                {item.isCombo && item.comboName && (
                                  <span>
                                    Combo: {item.comboName}
                                  </span>
                                )}

                                {item.includedAccessories?.length > 0 && (
                                  <span>
                                    Includes:{" "}
                                    {item.includedAccessories
                                      .map((accessory) => accessory.name)
                                      .join(", ")}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* CUSTOMER PAYMENT SUMMARY */}

                        <CustomerPaymentSummary booking={booking} />

                        {/* RENTAL RETURN DETAILS */}

                        {returnItems.length > 0 && (
                          <div className="profile-rental-return">
                            <div className="profile-return-heading">
                              <div>
                                <h3>Rental Return Details</h3>
                                <p>
                                  Inspection and return summary
                                </p>
                              </div>

                              <span className="profile-return-status">
                                {rentalTracking.status === "returned"
                                  ? "Returned"
                                  : "Partially Returned"}
                              </span>
                            </div>

                            <div className="profile-return-list">
                              {returnItems.map((returnItem, index) => (
                                <div
                                  className="profile-return-item"
                                  key={`${returnItem.itemType}-${returnItem.id}-${index}`}
                                >
                                  <div className="profile-return-item-title">
                                    <strong>
                                      {getReturnItemName(
                                        booking,
                                        returnItem
                                      )}
                                    </strong>

                                    <span>
                                      {returnItem.itemType === "accessory"
                                        ? "Accessory"
                                        : "Costume"}
                                    </span>
                                  </div>

                                  <div className="profile-return-quantities">
                                    <div>
                                      <span>Handed Over</span>
                                      <strong>
                                        {returnItem.handedOverQuantity}
                                      </strong>
                                    </div>

                                    <div>
                                      <span>Accounted For</span>
                                      <strong>
                                        {returnItem.accountedForQuantity}
                                      </strong>
                                    </div>

                                    <div>
                                      <span>Good</span>
                                      <strong className="return-good">
                                        {returnItem.goodQuantity}
                                      </strong>
                                    </div>

                                    <div>
                                      <span>Damaged</span>
                                      <strong className="return-damaged">
                                        {returnItem.damagedQuantity}
                                      </strong>
                                    </div>

                                    <div>
                                      <span>Missing</span>
                                      <strong className="return-missing">
                                        {returnItem.missingQuantity}
                                      </strong>
                                    </div>

                                    <div>
                                      <span>Outstanding</span>
                                      <strong>
                                        {returnItem.outstandingQuantity}
                                      </strong>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {rentalTracking.lastReturnRecordedAt && (
                              <p className="profile-return-date">
                                Last return recorded:{" "}
                                {formatDateTime(
                                  rentalTracking.lastReturnRecordedAt
                                )}
                              </p>
                            )}
                          </div>
                        )}

                        {/* CANCELLATION INFORMATION */}

                        {currentStatus === "cancelled" && (
                          <div className="tracking-cancelled">
                            <strong>Booking Cancelled</strong>

                            <p>
                              Reason:{" "}
                              {booking.cancellation?.reason ||
                                "Not provided"}
                            </p>

                            <small>
                              Cancelled on:{" "}
                              {formatDate(
                                booking.cancellation?.cancelledAt
                              )}
                            </small>
                          </div>
                        )}

                        {/* ORDER FOOTER */}

                        <div className="profile-order-footer">
                          <div>
                            <span>Estimated Total</span>
                            <strong>
                              {formatPrice(
                                booking.totals?.grandTotal
                              )}
                            </strong>
                          </div>

                          <button
                            type="button"
                            className="profile-track-button"
                            onClick={() => {
                              if (!booking.bookingId) {
                                alert("Booking ID is not available.");
                                return;
                              }

                              navigate(
                                `/orders/${encodeURIComponent(
                                  booking.bookingId
                                )}`
                              );
                            }}
                          >
                            <Truck size={17} />
                            Track Order
                          </button>

                          {canCancel && (
                            <button
                              type="button"
                              className="profile-cancel-booking-btn"
                              onClick={() =>
                                handleCancelBooking(booking)
                              }
                            >
                              <Ban size={17} />
                              Cancel Booking
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ACCOUNT SETTINGS */}

          {activeTab === "settings" && (
            <section>
              <h2>Account Settings</h2>
              <p className="empty-message">
                Password and account preferences will be available
                here after backend integration.
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default Profile;
