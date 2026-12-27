
import React, { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  IndianRupee,
  Clock,
  CheckCircle,
  AlertCircle,
  Search,
  RefreshCw,
  X,
  CreditCard,
  CalendarDays,
  Building2,
  User,
  History,
  Plus,
} from "lucide-react";

import {
  getPaymentDashboardSummary,
  getBookingPaymentSummary,
  recordBookingPayment,
} from "../../services/bookingService";

import "./PaymentDashboard.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatDate = (date) => {
  if (!date) return "Not set";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not set";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getCustomerName = (booking) => {
  const customer = booking?.customer || {};

  return (
    customer.organizationName ||
    customer.schoolName ||
    customer.fullName ||
    customer.name ||
    customer.contactPerson ||
    customer.email ||
    "Customer"
  );
};

const getCustomerType = (booking) => {
  const customer = booking?.customer || {};

  if (
    customer.organizationName ||
    customer.schoolName ||
    customer.organizationType ||
    customer.customerType === "school"
  ) {
    return "School / Organization";
  }

  return "Individual Customer";
};

const getPaymentStatusLabel = (status) => {
  const labels = {
    unpaid: "Unpaid",
    partially_paid: "Partially Paid",
    paid: "Paid",
    refunded: "Refunded",
  };

  return labels[status] || status;
};

const getBookingEvent = (booking) => {
  return (
    booking?.eventDetails?.eventName ||
    booking?.eventDetails?.eventType ||
    booking?.eventDetails?.name ||
    booking?.eventDetails?.event ||
    "Costume Booking"
  );
};

const getMethodLabel = (method) => {
  const methods = {
    cash: "Cash",
    upi: "UPI",
    bank_transfer: "Bank Transfer",
    card: "Card",
    other: "Other",
  };

  return methods[method] || method || "—";
};

const getTransactionLabel = (type) => {
  const labels = {
    advance_payment: "Advance Payment",
    order_payment: "Order Payment",
    order_refund: "Order Refund",
    deposit_collection: "Security Deposit Collected",
    deposit_refund: "Security Deposit Refunded",
  };

  return labels[type] || "Payment";
};

const PaymentDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedBooking, setSelectedBooking] = useState(null);

  const [paymentType, setPaymentType] = useState("advance_payment");
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(getToday());
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = () => {
    setLoading(true);

    try {
      const result = getPaymentDashboardSummary();
      setDashboard(result);
    } catch (error) {
      console.error("Payment dashboard error:", error);
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const bookingRows = dashboard?.bookings || [];

  const filteredBookings = useMemo(() => {
    return bookingRows.filter((item) => {
      const booking = item.booking;
      const customerName = getCustomerName(booking).toLowerCase();
      const bookingId = String(item.bookingId || "").toLowerCase();
      const eventName = getBookingEvent(booking).toLowerCase();

      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        !search ||
        customerName.includes(search) ||
        bookingId.includes(search) ||
        eventName.includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [bookingRows, searchTerm, statusFilter]);

  const openPaymentModal = (booking) => {
    setSelectedBooking(booking);

    setPaymentType("advance_payment");
    setAmount("");
    setPaymentDate(getToday());
    setPaymentMethod("upi");
    setReference("");
    setNote("");

    setMessage("");
    setErrorMessage("");
  };

  const closePaymentModal = () => {
    if (saving) return;

    setSelectedBooking(null);
    setMessage("");
    setErrorMessage("");
  };

  const selectedSummary = selectedBooking
    ? getBookingPaymentSummary(selectedBooking)
    : null;

  const getMaximumAmount = () => {
    if (!selectedSummary) return 0;

    if (
      paymentType === "advance_payment" ||
      paymentType === "order_payment"
    ) {
      return selectedSummary.remainingBalance;
    }

    if (paymentType === "deposit_collection") {
      return selectedSummary.depositRemaining;
    }

    if (paymentType === "deposit_refund") {
      return selectedSummary.depositToRefund;
    }

    if (paymentType === "order_refund") {
      return selectedSummary.netPaidAmount;
    }

    return 0;
  };

  const getAmountLabel = () => {
    const labels = {
      advance_payment: "Advance amount received",
      order_payment: "Additional payment received",
      order_refund: "Order refund amount",
      deposit_collection: "Security deposit collected",
      deposit_refund: "Security deposit refunded",
    };

    return labels[paymentType] || "Amount";
  };

  const getSubmitLabel = () => {
    const labels = {
      advance_payment: "Save Advance Payment",
      order_payment: "Save Payment",
      order_refund: "Save Order Refund",
      deposit_collection: "Save Deposit Collection",
      deposit_refund: "Save Deposit Refund",
    };

    return labels[paymentType] || "Save Payment";
  };

  const handleRecordPayment = (event) => {
    event.preventDefault();

    if (!selectedBooking) return;

    setMessage("");
    setErrorMessage("");

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage("Enter a valid payment amount.");
      return;
    }

    if (!Number.isInteger(numericAmount)) {
      setErrorMessage("Enter a whole amount in rupees.");
      return;
    }

    if (!paymentDate) {
      setErrorMessage("Select the payment date.");
      return;
    }

    if (new Date(`${paymentDate}T00:00:00`) > new Date()) {
      setErrorMessage("Payment date cannot be in the future.");
      return;
    }

    setSaving(true);

    try {
      const result = recordBookingPayment(
        selectedBooking.bookingId || selectedBooking.id,
        {
          type: paymentType,
          amount: numericAmount,
          paymentDate,
          method: paymentMethod,
          reference,
          note,
        }
      );

      if (!result.success) {
        setErrorMessage(result.message || "Unable to save payment.");
        return;
      }

      setMessage("Payment recorded successfully.");

      setSelectedBooking(result.booking);

      loadDashboard();

      setAmount("");
      setReference("");
      setNote("");
    } catch (error) {
      console.error("Payment save error:", error);
      setErrorMessage("Something went wrong while saving payment.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="payment-dashboard-loading">
        <RefreshCw className="spin-icon" size={24} />
        <p>Loading payment dashboard...</p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="payment-dashboard-empty">
        <AlertCircle size={30} />
        <h3>Unable to load payment dashboard</h3>
        <button onClick={loadDashboard}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="payment-dashboard">
      <div className="payment-dashboard-header">
        <div>
          <h1>Payment Management</h1>
          <p>
            Manage payments, outstanding balances and security deposits
            across all bookings.
          </p>
        </div>

        <button
          className="payment-refresh-btn"
          onClick={loadDashboard}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="payment-summary-grid">
        <div className="payment-summary-card">
          <div className="payment-summary-icon blue">
            <Wallet size={22} />
          </div>
          <div>
            <span>Total Bookings</span>
            <h2>{dashboard.totalBookings}</h2>
          </div>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-icon green">
            <IndianRupee size={22} />
          </div>
          <div>
            <span>Total Received</span>
            <h2>{formatCurrency(dashboard.totalReceived)}</h2>
          </div>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-icon orange">
            <Clock size={22} />
          </div>
          <div>
            <span>Outstanding Balance</span>
            <h2>{formatCurrency(dashboard.totalOutstanding)}</h2>
          </div>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-icon purple">
            <CheckCircle size={22} />
          </div>
          <div>
            <span>Fully Paid Bookings</span>
            <h2>{dashboard.paidBookings}</h2>
          </div>
        </div>
      </div>

      {/* PAYMENT STATUS COUNTS */}

      <div className="payment-status-overview">
        <div>
          <span className="status-dot unpaid-dot" />
          Unpaid
          <strong>{dashboard.unpaidBookings}</strong>
        </div>

        <div>
          <span className="status-dot partial-dot" />
          Partially Paid
          <strong>{dashboard.partiallyPaidBookings}</strong>
        </div>

        <div>
          <span className="status-dot paid-dot" />
          Paid
          <strong>{dashboard.paidBookings}</strong>
        </div>

        <div>
          <span className="status-dot overdue-dot" />
          Overdue
          <strong>{dashboard.overdueBookings}</strong>
        </div>
      </div>

      {/* DEPOSIT SUMMARY */}

      <div className="payment-deposit-summary">
        <div>
          <span>Security Deposit Expected</span>
          <strong>
            {formatCurrency(dashboard.totalDepositExpected)}
          </strong>
        </div>

        <div>
          <span>Deposit Collected</span>
          <strong>
            {formatCurrency(dashboard.totalDepositCollected)}
          </strong>
        </div>

        <div>
          <span>Deposit Pending Refund</span>
          <strong>
            {formatCurrency(dashboard.totalDepositToRefund)}
          </strong>
        </div>
      </div>

      {/* BOOKINGS TABLE */}

      <div className="payment-bookings-section">
        <div className="payment-bookings-heading">
          <div>
            <h2>Booking Payments</h2>
            <p>
              View and manage payments for each customer or school.
            </p>
          </div>
        </div>

        <div className="payment-booking-filters">
          <div className="payment-search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search school, customer or booking ID..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All Payment Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        <div className="payment-table-wrapper">
          <table className="payment-bookings-table">
            <thead>
              <tr>
                <th>Booking / Customer</th>
                <th>Order Amount</th>
                <th>Received</th>
                <th>Remaining</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="7" className="payment-no-results">
                    No bookings found.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((item) => {
                  const booking = item.booking;

                  return (
                    <tr key={item.bookingId}>
                      <td>
                        <div className="payment-customer-cell">
                          <strong>{getCustomerName(booking)}</strong>
                          <span>{item.bookingId}</span>
                          <small>{getCustomerType(booking)}</small>
                        </div>
                      </td>

                      <td>{formatCurrency(item.orderAmount)}</td>

                      <td className="payment-received">
                        {formatCurrency(item.netPaidAmount)}
                      </td>

                      <td className="payment-remaining">
                        {formatCurrency(item.remainingBalance)}
                      </td>

                      <td>{formatDate(item.dueDate)}</td>

                      <td>
                        <span
                          className={`payment-status-badge ${item.status}`}
                        >
                          {getPaymentStatusLabel(item.status)}
                        </span>
                      </td>

                      <td>
                        <button
                          className="payment-manage-btn"
                          onClick={() => openPaymentModal(booking)}
                        >
                          <Plus size={15} />
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="payment-table-footer">
          Showing {filteredBookings.length} of {bookingRows.length} bookings
        </div>
      </div>

      {/* PAYMENT MODAL */}

      {selectedBooking && selectedSummary && (
        <div
          className="payment-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closePaymentModal();
            }
          }}
        >
          <div className="payment-modal">
            <div className="payment-modal-header">
              <div>
                <h2>Manage Booking Payment</h2>
                <p>
                  {getCustomerName(selectedBooking)} ·{" "}
                  {selectedBooking.bookingId}
                </p>
              </div>

              <button
                className="payment-modal-close"
                onClick={closePaymentModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <div className="payment-modal-summary">
              <div>
                <span>Order Amount</span>
                <strong>
                  {formatCurrency(selectedSummary.orderAmount)}
                </strong>
              </div>

              <div>
                <span>Received</span>
                <strong className="payment-received">
                  {formatCurrency(selectedSummary.netPaidAmount)}
                </strong>
              </div>

              <div>
                <span>Remaining</span>
                <strong className="payment-remaining">
                  {formatCurrency(selectedSummary.remainingBalance)}
                </strong>
              </div>
            </div>

            <div className="payment-modal-section">
              <h3>
                <CreditCard size={18} />
                Record Payment
              </h3>

              <form onSubmit={handleRecordPayment}>
                <div className="payment-form-group">
                  <label>Payment Category</label>
                  <select
                    value={paymentType}
                    onChange={(event) => {
                      setPaymentType(event.target.value);
                      setAmount("");
                      setErrorMessage("");
                    }}
                  >
                    <option value="advance_payment">
                      Advance Payment
                    </option>
                    <option value="order_payment">
                      Additional Order Payment
                    </option>
                    <option value="deposit_collection">
                      Security Deposit Collection
                    </option>
                    <option value="deposit_refund">
                      Security Deposit Refund
                    </option>
                    <option value="order_refund">
                      Order Payment Refund
                    </option>
                  </select>
                </div>

                <div className="payment-form-group">
                  <label>{getAmountLabel()}</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    max={getMaximumAmount()}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="Enter amount in ₹"
                    required
                  />
                  <small>
                    Maximum allowed: {formatCurrency(getMaximumAmount())}
                  </small>
                </div>

                <div className="payment-form-row">
                  <div className="payment-form-group">
                    <label>
                      <CalendarDays size={15} />
                      Payment Date
                    </label>
                    <input
                      type="date"
                      max={getToday()}
                      value={paymentDate}
                      onChange={(event) => setPaymentDate(event.target.value)}
                      required
                    />
                  </div>

                  <div className="payment-form-group">
                    <label>Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(event) =>
                        setPaymentMethod(event.target.value)
                      }
                    >
                      <option value="upi">UPI</option>
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="card">Card</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="payment-form-group">
                  <label>Transaction Reference (Optional)</label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    placeholder="UPI transaction ID / receipt number"
                  />
                </div>

                <div className="payment-form-group">
                  <label>Notes (Optional)</label>
                  <textarea
                    rows="2"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Add payment details..."
                  />
                </div>

                {errorMessage && (
                  <div className="payment-form-message error">
                    <AlertCircle size={16} />
                    {errorMessage}
                  </div>
                )}

                {message && (
                  <div className="payment-form-message success">
                    <CheckCircle size={16} />
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  className="payment-submit-btn"
                  disabled={saving || getMaximumAmount() <= 0}
                >
                  {saving ? "Saving..." : getSubmitLabel()}
                </button>
              </form>
            </div>

            {/* DEPOSIT DETAILS */}

            <div className="payment-modal-section">
              <h3>
                <Wallet size={18} />
                Security Deposit
              </h3>

              <div className="payment-deposit-details">
                <div>
                  <span>Deposit Expected</span>
                  <strong>
                    {formatCurrency(selectedSummary.refundableDeposit)}
                  </strong>
                </div>

                <div>
                  <span>Collected</span>
                  <strong>
                    {formatCurrency(selectedSummary.depositCollected)}
                  </strong>
                </div>

                <div>
                  <span>Yet to Collect</span>
                  <strong>
                    {formatCurrency(selectedSummary.depositRemaining)}
                  </strong>
                </div>

                <div>
                  <span>Available to Refund</span>
                  <strong>
                    {formatCurrency(selectedSummary.depositToRefund)}
                  </strong>
                </div>
              </div>
            </div>

            {/* PAYMENT HISTORY */}

            <div className="payment-modal-section">
              <h3>
                <History size={18} />
                Payment History
              </h3>

              {selectedSummary.history.length === 0 ? (
                <div className="payment-history-empty">
                  No payment records yet.
                </div>
              ) : (
                <div className="payment-history-list">
                  {selectedSummary.history.map((entry) => (
                    <div className="payment-history-item" key={entry.id}>
                      <div className="payment-history-icon">
                        <IndianRupee size={17} />
                      </div>

                      <div className="payment-history-info">
                        <strong>
                          {getTransactionLabel(entry.type)}
                        </strong>
                        <span>
                          {formatDate(entry.paymentDate || entry.recordedAt)}
                          {" · "}
                          {getMethodLabel(entry.method)}
                        </span>

                        {entry.reference && (
                          <small>Ref: {entry.reference}</small>
                        )}

                        {entry.note && <small>{entry.note}</small>}
                      </div>

                      <strong className="payment-history-amount">
                        {formatCurrency(entry.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="payment-modal-footer">
              <button
                type="button"
                onClick={closePaymentModal}
                className="payment-close-btn"
                disabled={saving}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentDashboard;
