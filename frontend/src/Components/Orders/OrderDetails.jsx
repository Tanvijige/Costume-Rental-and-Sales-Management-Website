
import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  MapPin,
  CalendarDays,
  Truck,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  ShoppingBag,
  RefreshCw,
} from "lucide-react";

import {
  getBookings,
  getBookingPaymentSummary,
} from "../../services/bookingService";

import "./OrderDetails.css";

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatLabel = (value) => {
  if (!value) return "Pending";

  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const getStatusDescription = (status) => {
  const descriptions = {
    order_placed: "Your booking has been received.",
    confirmed: "Your booking has been confirmed.",
    preparing: "Your order is being prepared.",
    packed: "Your order has been packed.",
    ready_for_handover: "Your order is ready for handover.",
    handed_over: "Your rental items have been handed over.",
    dispatched: "Your order has been dispatched.",
    in_transit: "Your order is on its way.",
    out_for_delivery: "Your order is out for delivery.",
    delivered: "Your order has been delivered.",
    returned: "Rental items have been returned.",
    partially_returned: "Some rental items are still pending return.",
    cancelled: "This booking has been cancelled.",
  };

  return descriptions[status] || "Your booking status has been updated.";
};

const getStatusSteps = (booking) => {
  const isCancelled = booking.status === "cancelled";
  const hasRental = (booking.items || []).some(
    (item) => item.mode === "rent"
  );

  const steps = [
    { key: "order_placed", label: "Booking Placed" },
    { key: "confirmed", label: "Confirmed" },
    { key: "preparing", label: "Preparing" },
    { key: "packed", label: "Packed" },
  ];

  if (hasRental) {
    steps.push(
      { key: "ready_for_handover", label: "Ready for Handover" },
      { key: "handed_over", label: "Handed Over" },
      { key: "returned", label: "Rental Returned" }
    );
  } else {
    steps.push(
      { key: "dispatched", label: "Dispatched" },
      { key: "in_transit", label: "In Transit" },
      { key: "out_for_delivery", label: "Out for Delivery" },
      { key: "delivered", label: "Delivered" }
    );
  }

  if (isCancelled) {
    return [{ key: "cancelled", label: "Cancelled" }];
  }

  return steps;
};

function PaymentLine({ label, amount, detail }) {
  return (
    <div className="order-payment-line">
      <div>
        <span>{label}</span>
        {detail && <small>{detail}</small>}
      </div>
      <strong>{formatCurrency(amount)}</strong>
    </div>
  );
}

function OrderDetails() {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBooking = () => {
    try {
      setLoading(true);
      setError("");

      const allBookings = getBookings();
      const foundBooking = allBookings.find(
        (item) => String(item.bookingId) === String(bookingId)
      );

      setBooking(foundBooking || null);

      if (!foundBooking) {
        setError("We could not find this booking.");
      }
    } catch (err) {
      console.error("Unable to load booking:", err);
      setError("Unable to load booking details. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooking();
  }, [bookingId]);

  const paymentSummary = useMemo(() => {
    if (!booking) return null;

    try {
      return getBookingPaymentSummary(booking);
    } catch (err) {
      console.error("Unable to calculate payment summary:", err);
      return null;
    }
  }, [booking]);

  if (loading) {
    return (
      <div className="order-details-page order-details-message">
        <RefreshCw size={28} className="order-details-spinner" />
        <p>Loading your order details...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="order-details-page order-details-message">
        <AlertCircle size={38} />
        <h2>Booking Not Found</h2>
        <p>{error || "This booking may no longer be available."}</p>
        <Link to="/profile" className="order-back-button">
          <ArrowLeft size={17} />
          Back to My Profile
        </Link>
      </div>
    );
  }

  const tracking = booking.deliveryTracking || {};
  const courier = tracking.courier || {};
  const trackingEvents = tracking.trackingEvents || [];
  const currentStatus = tracking.status || booking.status || "order_placed";
  const statusSteps = getStatusSteps(booking);
  const currentStepIndex = statusSteps.findIndex(
    (step) => step.key === currentStatus
  );

  const items = booking.items || [];
  const address = booking.deliveryAddress || {};
  const customer = booking.customer || {};
  const eventDetails = booking.eventDetails || {};

  const hasRentalItems = items.some((item) => item.mode === "rent");
  const hasPurchaseItems = items.some((item) => item.mode === "buy");

  const purchaseInstallments =
    paymentSummary?.purchaseInstallmentProgress || [];

  const paymentHistory = paymentSummary?.history || [];

  const totalAmount =
    paymentSummary?.grandTotal ??
    booking.totals?.grandTotal ??
    0;

  const receivedAmount = paymentSummary?.netPaidAmount ?? 0;
  const remainingAmount = paymentSummary?.remainingBalance ?? 0;

  return (
    <div className="order-details-page">
      <div className="order-details-container">
        <Link to="/profile" className="order-details-back">
          <ArrowLeft size={17} />
          Back to My Profile
        </Link>

        {/* Booking Header */}
        <section className="order-details-header">
          <div>
            <span className="order-details-eyebrow">ORDER DETAILS</span>
            <h1>Booking #{booking.bookingId}</h1>
            <p>
              Placed on {formatDateTime(booking.createdAt)}
            </p>
          </div>

          <div className="order-current-status">
            <span>Status</span>
            <strong>{formatLabel(currentStatus)}</strong>
          </div>
        </section>

        {/* Order Status */}
        <section className="order-details-card">
          <div className="order-section-heading">
            <Package size={21} />
            <div>
              <h2>Order Progress</h2>
              <p>{getStatusDescription(currentStatus)}</p>
            </div>
          </div>

          <div className="order-progress-list">
            {statusSteps.map((step, index) => {
              const isCompleted =
                currentStepIndex >= 0 && index <= currentStepIndex;

              const isCurrent = step.key === currentStatus;

              return (
                <div
                  className={`order-progress-step ${
                    isCompleted ? "completed" : ""
                  } ${isCurrent ? "current" : ""}`}
                  key={step.key}
                >
                  <div className="order-progress-marker">
                    {isCompleted ? (
                      <CheckCircle2 size={19} />
                    ) : (
                      <Clock size={18} />
                    )}
                  </div>

                  <div className="order-progress-text">
                    <strong>{step.label}</strong>
                    {isCurrent && <small>Current status</small>}
                  </div>
                </div>
              );
            })}
          </div>

          {tracking.estimatedDelivery && (
            <div className="order-estimated-delivery">
              <CalendarDays size={18} />
              <span>
                Estimated delivery:{" "}
                <strong>{formatDate(tracking.estimatedDelivery)}</strong>
              </span>
            </div>
          )}
        </section>

        {/* Tracking Events */}
        {trackingEvents.length > 0 && (
          <section className="order-details-card">
            <div className="order-section-heading">
              <RefreshCw size={21} />
              <div>
                <h2>Tracking Updates</h2>
                <p>Updates recorded for your booking.</p>
              </div>
            </div>

            <div className="order-tracking-events">
              {[...trackingEvents].reverse().map((event, index) => (
                <div className="order-tracking-event" key={event.id || index}>
                  <div className="order-event-dot" />
                  <div>
                    <strong>
                      {event.title || formatLabel(event.status)}
                    </strong>

                    {event.description && <p>{event.description}</p>}

                    <small>
                      {formatDateTime(event.timestamp)}
                      {event.source ? ` • ${formatLabel(event.source)}` : ""}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Courier Information */}
        {(courier.name ||
          courier.trackingNumber ||
          courier.trackingUrl) && (
          <section className="order-details-card">
            <div className="order-section-heading">
              <Truck size={21} />
              <div>
                <h2>Courier Details</h2>
                <p>Delivery partner information.</p>
              </div>
            </div>

            <div className="order-info-grid">
              {courier.name && (
                <div>
                  <span>Courier Partner</span>
                  <strong>{courier.name}</strong>
                </div>
              )}

              {courier.trackingNumber && (
                <div>
                  <span>Tracking Number</span>
                  <strong>{courier.trackingNumber}</strong>
                </div>
              )}
            </div>

            {courier.trackingUrl && (
              <a
                href={courier.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="order-courier-link"
              >
                Track with Courier
                <ExternalLink size={16} />
              </a>
            )}
          </section>
        )}

        {/* Ordered Items */}
        <section className="order-details-card">
          <div className="order-section-heading">
            <ShoppingBag size={21} />
            <div>
              <h2>Items in This Booking</h2>
              <p>{items.length} item type(s)</p>
            </div>
          </div>

          <div className="order-detail-items">
            {items.map((item, index) => (
              <div className="order-detail-item" key={item.id || index}>
                <div className="order-detail-item-image">
                  {item.image ? (
                    <img src={item.image} alt={item.name || "Order item"} />
                  ) : (
                    <Package size={26} />
                  )}
                </div>

                <div className="order-detail-item-info">
                  <strong>{item.name || "Costume / Accessory"}</strong>
                  <span>
                    {item.mode === "rent" ? "Rental" : "Purchase"} • Qty:{" "}
                    {item.quantity || 1}
                  </span>
                  {item.size && <span>Size: {item.size}</span>}
                </div>

                <span
                  className={`order-item-mode ${
                    item.mode === "rent" ? "rental" : "purchase"
                  }`}
                >
                  {item.mode === "rent" ? "Rent" : "Buy"}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Payment Summary */}
        {paymentSummary && (
          <section className="order-details-card">
            <div className="order-section-heading">
              <CreditCard size={21} />
              <div>
                <h2>Payment Summary</h2>
                <p>Your payment requirements and outstanding amount.</p>
              </div>
            </div>

            <div className="order-payment-total-grid">
              <div>
                <span>Booking Total</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </div>

              <div>
                <span>Amount Received</span>
                <strong>{formatCurrency(receivedAmount)}</strong>
              </div>

              <div>
                <span>Remaining Balance</span>
                <strong>{formatCurrency(remainingAmount)}</strong>
              </div>
            </div>

            <div className="order-payment-breakdown">
              <h3>Amount Breakdown</h3>

              {hasPurchaseItems && (
                <>
                  <PaymentLine
                    label="Purchase Subtotal"
                    amount={paymentSummary.purchaseSubtotal}
                  />
                  <PaymentLine
                    label="Purchase Amount Received"
                    amount={paymentSummary.purchasePaid}
                  />
                  <PaymentLine
                    label="Purchase Remaining"
                    amount={paymentSummary.purchaseRemaining}
                  />
                </>
              )}

              {hasRentalItems && (
                <>
                  <PaymentLine
                    label="Rental Subtotal"
                    amount={paymentSummary.rentalSubtotal}
                  />
                  <PaymentLine
                    label="Rental Advance Required"
                    amount={paymentSummary.rentalAdvanceRequired}
                  />
                  <PaymentLine
                    label="Rental Advance Received"
                    amount={paymentSummary.rentalAdvancePaid}
                  />
                  <PaymentLine
                    label="Rental Balance Due"
                    amount={paymentSummary.rentalBalanceDue}
                  />
                </>
              )}

              <PaymentLine
                label="Shipping"
                amount={paymentSummary.shipping}
              />
              <PaymentLine
                label="Shipping Received"
                amount={paymentSummary.shippingPaid}
              />
              <PaymentLine
                label="Shipping Remaining"
                amount={paymentSummary.shippingRemaining}
              />

              <PaymentLine
                label="Refundable Deposit"
                amount={paymentSummary.refundableDeposit}
              />
              <PaymentLine
                label="Deposit Collected"
                amount={paymentSummary.depositCollected}
              />
              <PaymentLine
                label="Deposit Remaining"
                amount={paymentSummary.depositRemaining}
              />

              {paymentSummary.depositToRefund > 0 && (
                <PaymentLine
                  label="Deposit Pending Refund"
                  amount={paymentSummary.depositToRefund}
                />
              )}
            </div>

            {/* Purchase Instalments */}
            {purchaseInstallments.length > 0 && (
              <div className="order-installments">
                <h3>Purchase Instalment Schedule</h3>

                {purchaseInstallments.map((installment, index) => (
                  <div
                    className="order-installment-card"
                    key={installment.installmentId || index}
                  >
                    <div className="order-installment-heading">
                      <strong>
                        {installment.label || `Instalment ${index + 1}`}
                      </strong>
                      <span className={`installment-status ${installment.status}`}>
                        {formatLabel(installment.status)}
                      </span>
                    </div>

                    <div className="order-installment-values">
                      <span>
                        Amount: {formatCurrency(installment.amount)}
                      </span>
                      <span>
                        Paid: {formatCurrency(installment.paid)}
                      </span>
                      <span>
                        Remaining: {formatCurrency(installment.remaining)}
                      </span>
                    </div>

                    {installment.dueDate && (
                      <small>
                        Due date: {formatDate(installment.dueDate)}
                      </small>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Payment Deadline */}
            {paymentSummary.dueDate && (
              <div className="order-payment-deadline">
                <CalendarDays size={18} />
                <span>
                  Payment deadline:{" "}
                  <strong>{formatDateTime(paymentSummary.dueDate)}</strong>
                </span>
              </div>
            )}

            {/* COD Information */}
            {paymentSummary.checkoutMethod === "cod" && (
              <div className="order-cod-box">
                <strong>Cash on Delivery</strong>
                <p>
                  COD Amount: {formatCurrency(paymentSummary.codAmount)}
                </p>
                <p>
                  COD Status: {formatLabel(paymentSummary.codStatus)}
                </p>
                <small>
                  COD is treated as received only after actual collection or
                  courier settlement.
                </small>
              </div>
            )}

            {/* Payment History */}
            <div className="order-payment-history">
              <h3>Payment History</h3>

              {paymentHistory.length === 0 ? (
                <p className="order-no-history">
                  No payments have been recorded yet.
                </p>
              ) : (
                paymentHistory.map((entry, index) => (
                  <div
                    className="order-payment-history-item"
                    key={entry.id || index}
                  >
                    <div>
                      <strong>
                        {entry.description || formatLabel(entry.type)}
                      </strong>
                      <small>
                        {formatDateTime(
                          entry.paymentDate || entry.recordedAt
                        )}
                      </small>

                      {entry.method && (
                        <small>Method: {formatLabel(entry.method)}</small>
                      )}

                      {entry.reference && (
                        <small>Reference: {entry.reference}</small>
                      )}

                      {entry.note && <small>{entry.note}</small>}
                    </div>

                    <strong>{formatCurrency(entry.amount)}</strong>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {!paymentSummary && (
          <section className="order-details-card">
            <div className="order-section-heading">
              <AlertCircle size={21} />
              <div>
                <h2>Payment Summary</h2>
                <p>Payment information is currently unavailable.</p>
              </div>
            </div>
          </section>
        )}

        {/* Delivery Address */}
        <section className="order-details-card">
          <div className="order-section-heading">
            <MapPin size={21} />
            <div>
              <h2>Delivery Information</h2>
              <p>Address and event details for this booking.</p>
            </div>
          </div>

          <div className="order-info-grid">
            <div>
              <span>Customer Name</span>
              <strong>
                {customer.name || address.fullName || "Not available"}
              </strong>
            </div>

            <div>
              <span>Mobile Number</span>
              <strong>
                {customer.phone || address.phone || "Not available"}
              </strong>
            </div>

            <div>
              <span>Address</span>
              <strong>
                {[
                  address.address,
                  address.area,
                  address.landmark,
                  address.city,
                  address.district,
                  address.state,
                  address.pincode,
                ]
                  .filter(Boolean)
                  .join(", ") || "Not available"}
              </strong>
            </div>

            <div>
              <span>Event Date</span>
              <strong>
                {formatDate(
                  eventDetails.eventDate ||
                    eventDetails.date ||
                    booking.eventDate
                )}
              </strong>
            </div>
          </div>
        </section>

        {/* Rental Information */}
        {hasRentalItems && booking.rentalTracking && (
          <section className="order-details-card">
            <div className="order-section-heading">
              <RefreshCw size={21} />
              <div>
                <h2>Rental Return Information</h2>
                <p>Return status for your rental items.</p>
              </div>
            </div>

            <div className="order-info-grid">
              <div>
                <span>Return Status</span>
                <strong>
                  {formatLabel(booking.rentalTracking.status)}
                </strong>
              </div>

              {booking.rentalTracking.returnDate && (
                <div>
                  <span>Return Date</span>
                  <strong>
                    {formatDate(booking.rentalTracking.returnDate)}
                  </strong>
                </div>
              )}

              {booking.rentalTracking.note && (
                <div>
                  <span>Return Note</span>
                  <strong>{booking.rentalTracking.note}</strong>
                </div>
              )}
            </div>
          </section>
        )}

        <div className="order-details-bottom">
          <Link to="/profile" className="order-back-button">
            <ArrowLeft size={17} />
            Back to My Profile
          </Link>

          <button
            type="button"
            className="order-refresh-button"
            onClick={loadBooking}
          >
            <RefreshCw size={16} />
            Refresh Details
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderDetails;
