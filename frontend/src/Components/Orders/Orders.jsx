import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Package,
  CalendarDays,
  MapPin,
  ShoppingBag,
  ArrowRight,
  RefreshCw,
  CreditCard,
} from "lucide-react";

import {
  getBookings,
  getBookingPaymentSummary,
} from "../../services/bookingService";

import "./Orders.css";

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

function getStatusLabel(status) {
  const statusLabels = {
    order_placed: "Order Placed",
    confirmed: "Confirmed",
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

  return statusLabels[status] || "Order Placed";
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

  const installments = summary.purchaseInstallmentProgress || [];

  const purchaseAmount = Number(summary.purchaseSubtotal) || 0;
  const rentalAmount = Number(summary.rentalSubtotal) || 0;
  const shipping = Number(summary.shipping) || 0;
  const deposit = Number(summary.refundableDeposit) || 0;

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

  const received = Number(summary.netPaidAmount) || 0;
  const remaining = Number(summary.remainingBalance) || 0;

  const depositCollected = Number(summary.depositCollected) || 0;
  const depositRemaining = Number(summary.depositRemaining) || 0;

  return (
    <div className="customer-payment-summary">
      <div className="customer-payment-heading">
        <h3>
          <CreditCard size={19} />
          Payment Summary
        </h3>

        <span
          className={`customer-payment-status ${
            remaining <= 0 ? "paid" : "pending"
          }`}
        >
          {remaining <= 0 ? "Payment Complete" : "Payment Pending"}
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
        <p className="customer-payment-deadline">
          Payment Deadline: <strong>{formatDate(summary.dueDate)}</strong>
        </p>
      )}

      {/* PURCHASE */}

      {purchaseAmount > 0 && (
        <div className="customer-payment-section">
          <h4>Purchase Payment</h4>

          <div className="customer-payment-line">
            <span>Purchase Amount</span>
            <strong>{formatPrice(purchaseAmount)}</strong>
          </div>

          <div className="customer-payment-line">
            <span>Paid</span>
            <strong className="payment-success-text">
              {formatPrice(purchasePaid)}
            </strong>
          </div>

          <div className="customer-payment-line">
            <span>Remaining</span>
            <strong>{formatPrice(purchaseRemaining)}</strong>
          </div>

          {installments.length > 0 && (
            <div className="customer-installment-section">
              <h5>Purchase Instalment Schedule</h5>

              <div className="customer-installment-list">
                {installments.map((installment, index) => (
                  <div
                    className="customer-installment-card"
                    key={installment.installmentId || index}
                  >
                    <div className="customer-installment-header">
                      <strong>
                        {installment.label || `Instalment ${index + 1}`}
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
                      <span>Amount</span>
                      <strong>{formatPrice(installment.amount)}</strong>
                    </div>

                    <div className="customer-payment-line">
                      <span>Paid</span>
                      <strong className="payment-success-text">
                        {formatPrice(installment.paid)}
                      </strong>
                    </div>

                    <div className="customer-payment-line">
                      <span>Remaining</span>
                      <strong>{formatPrice(installment.remaining)}</strong>
                    </div>

                    <div className="customer-installment-due">
                      Due Date:{" "}
                      <strong>{formatDate(installment.dueDate)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* RENTAL */}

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

          <div className="customer-payment-line">
            <span>Remaining Rental Balance</span>
            <strong>{formatPrice(rentalBalanceDue)}</strong>
          </div>

          {rentalBalanceDue > 0 && (
            <p className="customer-payment-note">
              The remaining rental balance must be paid before dispatch
              or physical handover.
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
        </div>
      )}

      {/* REFUNDABLE DEPOSIT */}

      {deposit > 0 && (
        <div className="customer-payment-section customer-deposit-section">
          <h4>Refundable Security Deposit</h4>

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
            This deposit is refundable after rental return and inspection,
            subject to the applicable return conditions.
          </p>

          {Number(summary.depositToRefund) > 0 && (
            <div className="customer-payment-line">
              <span>Deposit Pending Refund</span>
              <strong>{formatPrice(summary.depositToRefund)}</strong>
            </div>
          )}
        </div>
      )}

      {/* COD */}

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
              : "COD will be recorded as received only after actual collection or courier settlement."}
          </p>
        </div>
      )}
    </div>
  );
}

function Orders() {
  const [bookings, setBookings] = useState([]);

  const loadBookings = () => {
    const savedBookings = getBookings();
    setBookings(savedBookings);
  };

  useEffect(() => {
    loadBookings();
  }, []);

  if (bookings.length === 0) {
    return (
      <div className="orders-page">
        <div className="orders-empty">
          <ShoppingBag size={60} />

          <h2>No Orders Yet</h2>

          <p>
            You haven't placed any bookings yet. Explore our costumes
            and place your first booking.
          </p>

          <Link to="/costumes" className="orders-shop-btn">
            Explore Costumes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <div className="orders-header">
        <div>
          <h1>My Orders</h1>
          <p>View your bookings, payment details and track their progress.</p>
        </div>

        <button
          type="button"
          className="orders-refresh-btn"
          onClick={loadBookings}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="orders-list">
        {bookings.map((booking) => {
          const currentStatus =
            booking.deliveryTracking?.status ||
            booking.status ||
            "order_placed";

          return (
            <div className="order-card" key={booking.bookingId}>
              {/* BOOKING HEADER */}

              <div className="order-card-header">
                <div>
                  <span className="order-label">Booking ID</span>
                  <strong>{booking.bookingId}</strong>
                </div>

                <span className="order-status">
                  {getStatusLabel(currentStatus)}
                </span>
              </div>

              {/* BOOKING INFORMATION */}

              <div className="order-card-info">
                <div>
                  <CalendarDays size={17} />
                  <span>Placed on {formatDate(booking.createdAt)}</span>
                </div>

                <div>
                  <Package size={17} />
                  <span>
                    {booking.totals?.totalQuantity || 0} item(s)
                  </span>
                </div>

                <div>
                  <MapPin size={17} />
                  <span>
                    {booking.deliveryAddress?.city ||
                      "Location not available"}
                  </span>
                </div>
              </div>

              {/* ORDERED ITEMS */}

              <div className="order-card-items">
                {booking.items?.map((item, index) => (
                  <div
                    className="order-product"
                    key={`${item.id}-${item.mode}-${index}`}
                  >
                    <div className="order-product-image">
                      {item.image ? (
                        <img src={item.image} alt={item.name} />
                      ) : (
                        <span>🎭</span>
                      )}
                    </div>

                    <div className="order-product-details">
                      <strong>{item.name}</strong>

                      <span>
                        {item.mode === "rent" ? "Rent" : "Buy"}
                        {" "} × {item.quantity}
                      </span>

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

              {/* ORDER FOOTER */}

              <div className="order-card-footer">
                <div>
                  <span className="order-label">Estimated Total</span>

                  <strong>
                    {formatPrice(booking.totals?.grandTotal)}
                  </strong>
                </div>

                <Link
                  to={`/orders/${booking.bookingId}`}
                  className="track-order-btn"
                >
                  Track Order
                  <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Orders;