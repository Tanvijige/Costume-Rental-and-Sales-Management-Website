
import React, { useEffect, useState } from "react";
import {
  getBookingPaymentSummary,
  updateBookingPaymentSettings,
  recordBookingPayment,
} from "../../services/bookingService";

import "./PaymentManagement.css";

// ------------------------------------------
// HELPERS
// ------------------------------------------

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatDateTime = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDate = (date) => {
  if (!date) return "No due date";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Invalid date";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateTimeLocal = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  const offset = parsedDate.getTimezoneOffset() * 60000;

  return new Date(parsedDate.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const toDateInput = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  const offset = parsedDate.getTimezoneOffset() * 60000;

  return new Date(parsedDate.getTime() - offset)
    .toISOString()
    .slice(0, 10);
};

const transactionLabels = {
  purchase_payment: "Purchase Payment Received",
  rental_advance: "Rental Advance Received",
  advance_payment: "Rental Advance Received",
  rental_balance: "Rental Balance Received",
  shipping_payment: "Shipping Payment Received",
  order_payment: "Order Payment Received",
  order_refund: "Order Payment Refunded",
  deposit_collection: "Security Deposit Collected",
  deposit_refund: "Security Deposit Refunded",
};

const methodLabels = {
  cash: "Cash",
  upi: "UPI",
  debit_card: "Debit Card",
  credit_card: "Credit Card",
  netbanking: "Net Banking",
  bank_transfer: "Bank Transfer",
  card: "Card",
  other: "Other",
};

const installmentStatusLabels = {
  pending: "Pending",
  partially_paid: "Partially Paid",
  paid: "Paid",
  overdue: "Overdue",
};

const transactionOptions = [
  {
    value: "purchase_payment",
    label: "Purchase Payment Received",
  },
  {
    value: "rental_advance",
    label: "Rental Advance Received",
  },
  {
    value: "rental_balance",
    label: "Rental Balance Received",
  },
  {
    value: "shipping_payment",
    label: "Shipping Payment Received",
  },
  {
    value: "order_payment",
    label: "General Order Payment (Legacy)",
  },
  {
    value: "deposit_collection",
    label: "Security Deposit Collected",
  },
  {
    value: "deposit_refund",
    label: "Security Deposit Refunded",
  },
  {
    value: "order_refund",
    label: "Order Payment Refund",
  },
];

const createInstallment = (index, amount = 0, dueDate = "") => ({
  id: `INST${Date.now()}${index}`,
  label: `Instalment ${index}`,
  amount: String(amount),
  dueDate,
});

// ------------------------------------------
// COMPONENT
// ------------------------------------------

function PaymentManagement({ booking, onUpdated }) {
  const bookingId = String(
    booking?.bookingId || booking?.id || ""
  );

  const [summary, setSummary] = useState(() =>
    getBookingPaymentSummary(booking)
  );

  const [advanceMode, setAdvanceMode] = useState("amount");
  const [advanceValue, setAdvanceValue] = useState("0");

  const [purchasePaymentMode, setPurchasePaymentMode] =
    useState("full");

  const [purchaseInstallments, setPurchaseInstallments] =
    useState([]);

  const [depositValue, setDepositValue] = useState("0");
  const [dueDate, setDueDate] = useState("");

  const [transactionType, setTransactionType] =
    useState("purchase_payment");

  const [transactionAmount, setTransactionAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentDate, setPaymentDate] = useState("");
  const [transactionReference, setTransactionReference] =
    useState("");
  const [transactionNote, setTransactionNote] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ------------------------------------------
  // INSTALLMENT TOTAL
  // ------------------------------------------

  const installmentTotal = purchaseInstallments.reduce(
    (total, installment) => {
      const amount = Number(installment.amount);

      return (
        total +
        (Number.isFinite(amount) && amount > 0 ? amount : 0)
      );
    },
    0
  );

  const installmentDifference =
    summary.purchaseSubtotal - installmentTotal;

  // ------------------------------------------
  // INITIALIZE / REFRESH
  // ------------------------------------------

  useEffect(() => {
    const latestSummary = getBookingPaymentSummary(booking);

    setSummary(latestSummary);

    const savedAdvanceAmount =
      booking?.payment?.rentalAdvanceAmount;

    if (
      savedAdvanceAmount !== undefined &&
      savedAdvanceAmount !== null &&
      savedAdvanceAmount !== ""
    ) {
      setAdvanceMode("amount");
      setAdvanceValue(String(savedAdvanceAmount));
    } else {
      setAdvanceMode("percentage");

      setAdvanceValue(
        String(latestSummary.rentalAdvancePercent ?? 100)
      );
    }

    setPurchasePaymentMode(
      latestSummary.purchasePaymentMode || "full"
    );

    const savedInstallments =
      latestSummary.purchaseInstallments || [];

    setPurchaseInstallments(
      savedInstallments.map((installment, index) => ({
        id: installment.id || `INST${index + 1}`,
        label:
          installment.label || `Instalment ${index + 1}`,
        amount: String(installment.amount ?? ""),
        dueDate: toDateInput(installment.dueDate),
      }))
    );

    setDepositValue(
      String(latestSummary.refundableDeposit ?? 0)
    );

    setDueDate(toDateTimeLocal(latestSummary.dueDate));

    setTransactionType(
      latestSummary.hasPurchaseItems
        ? "purchase_payment"
        : latestSummary.hasRentalItems
          ? "rental_advance"
          : "shipping_payment"
    );

    setTransactionAmount("");
    setPaymentMethod("cash");
    setPaymentDate("");
    setTransactionReference("");
    setTransactionNote("");

    setError("");
    setSuccess("");
  }, [booking, bookingId]);

  const refreshPayment = (updatedBooking) => {
    const latestSummary = getBookingPaymentSummary(
      updatedBooking || booking
    );

    setSummary(latestSummary);

    if (typeof onUpdated === "function") {
      onUpdated(bookingId);
    }
  };

  // ------------------------------------------
  // ADVANCE MODE
  // ------------------------------------------

  const handleAdvanceModeChange = (mode) => {
    setAdvanceMode(mode);

    if (mode === "amount") {
      setAdvanceValue(
        String(summary.rentalAdvanceRequired || 0)
      );
    } else {
      setAdvanceValue(
        String(summary.rentalAdvancePercent ?? 100)
      );
    }

    setError("");
    setSuccess("");
  };

  // ------------------------------------------
  // PURCHASE PAYMENT MODE
  // ------------------------------------------

  const handlePurchasePaymentModeChange = (mode) => {
    setPurchasePaymentMode(mode);

    if (
      mode === "installments" &&
      purchaseInstallments.length === 0
    ) {
      const firstAmount = Math.floor(
        summary.purchaseSubtotal / 2
      );

      const secondAmount =
        summary.purchaseSubtotal - firstAmount;

      setPurchaseInstallments([
        createInstallment(1, firstAmount),
        createInstallment(2, secondAmount),
      ]);
    }

    setError("");
    setSuccess("");
  };

  const handleInstallmentChange = (index, field, value) => {
    setPurchaseInstallments((previous) =>
      previous.map((installment, installmentIndex) =>
        installmentIndex === index
          ? {
              ...installment,
              [field]: value,
            }
          : installment
      )
    );

    setError("");
    setSuccess("");
  };

  const handleAddInstallment = () => {
    setPurchaseInstallments((previous) => [
      ...previous,
      createInstallment(previous.length + 1),
    ]);

    setError("");
    setSuccess("");
  };

  const handleRemoveInstallment = (index) => {
    setPurchaseInstallments((previous) =>
      previous
        .filter((_, installmentIndex) => installmentIndex !== index)
        .map((installment, installmentIndex) => ({
          ...installment,
          label: `Instalment ${installmentIndex + 1}`,
        }))
    );

    setError("");
    setSuccess("");
  };

  // ------------------------------------------
  // SAVE PAYMENT SETTINGS
  // ------------------------------------------

  const handleSaveSettings = () => {
    setError("");
    setSuccess("");

    const advance = Number(advanceValue);
    const deposit = Number(depositValue);

    if (
      !Number.isFinite(advance) ||
      advance < 0 ||
      !Number.isInteger(advance)
    ) {
      setError("Enter a valid whole-number rental advance.");
      return;
    }

    if (advanceMode === "percentage" && advance > 100) {
      setError("Advance percentage cannot exceed 100%.");
      return;
    }

    if (
      advanceMode === "amount" &&
      advance > summary.rentalSubtotal
    ) {
      setError(
        `Rental advance cannot exceed ${formatCurrency(
          summary.rentalSubtotal
        )}.`
      );
      return;
    }

    if (
      !Number.isFinite(deposit) ||
      deposit < 0 ||
      !Number.isInteger(deposit)
    ) {
      setError(
        "Enter a valid whole-number refundable deposit."
      );
      return;
    }

    let savedDueDate = null;

    if (dueDate) {
      const parsedDate = new Date(dueDate);

      if (Number.isNaN(parsedDate.getTime())) {
        setError("Enter a valid payment deadline.");
        return;
      }

      savedDueDate = parsedDate.toISOString();
    }

    const settings = {
      dueDate: savedDueDate,
      refundableDeposit: deposit,
    };

    if (summary.hasRentalItems) {
      if (advanceMode === "amount") {
        settings.rentalAdvanceAmount = advance;
      } else {
        settings.rentalAdvancePercent = advance;
      }
    }

    if (summary.hasPurchaseItems) {
      settings.purchasePaymentMode = purchasePaymentMode;

      if (purchasePaymentMode === "installments") {
        if (purchaseInstallments.length < 2) {
          setError(
            "Add at least two instalments for an instalment payment plan."
          );
          return;
        }

        const preparedInstallments = [];

        for (
          let index = 0;
          index < purchaseInstallments.length;
          index += 1
        ) {
          const installment = purchaseInstallments[index];
          const amount = Number(installment.amount);

          if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !Number.isInteger(amount)
          ) {
            setError(
              `Enter a valid whole-number amount for instalment ${index + 1}.`
            );
            return;
          }

          let installmentDueDate = null;

          if (installment.dueDate) {
            const parsedDate = new Date(
              `${installment.dueDate}T23:59:59`
            );

            if (Number.isNaN(parsedDate.getTime())) {
              setError(
                `Enter a valid due date for instalment ${index + 1}.`
              );
              return;
            }

            installmentDueDate = parsedDate.toISOString();
          }

          preparedInstallments.push({
            id: installment.id,
            label:
              installment.label ||
              `Instalment ${index + 1}`,
            amount,
            dueDate: installmentDueDate,
          });
        }

        const total = preparedInstallments.reduce(
          (sum, installment) => sum + installment.amount,
          0
        );

        if (total !== summary.purchaseSubtotal) {
          setError(
            `Purchase instalments must total exactly ${formatCurrency(
              summary.purchaseSubtotal
            )}. Current total: ${formatCurrency(total)}.`
          );
          return;
        }

        settings.purchaseInstallments = preparedInstallments;
      } else {
        settings.purchaseInstallments = [];
      }
    }

    setLoading(true);

    try {
      const result = updateBookingPaymentSettings(
        bookingId,
        settings
      );

      if (!result?.success) {
        throw new Error(
          result?.message ||
            "Unable to save payment settings."
        );
      }

      refreshPayment(result.booking);

      setSuccess(
        "Payment settings, purchase payment plan, refundable deposit and deadline saved successfully."
      );
    } catch (err) {
      setError(
        err.message || "Unable to save payment settings."
      );
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------
  // TRANSACTION LIMITS
  // ------------------------------------------

  const getTransactionLimit = () => {
    switch (transactionType) {
      case "purchase_payment":
        return summary.purchaseRemaining;

      case "rental_advance":
        return Math.max(
          0,
          summary.rentalAdvanceRequired -
            summary.rentalAdvancePaid
        );

      case "rental_balance":
        return summary.rentalBalanceDue;

      case "shipping_payment":
        return summary.shippingRemaining;

      case "order_payment":
        return summary.remainingBalance;

      case "order_refund":
        return summary.netPaidAmount;

      case "deposit_collection":
        return summary.depositRemaining;

      case "deposit_refund":
        return summary.depositToRefund;

      default:
        return 0;
    }
  };

  const transactionLimit = getTransactionLimit();

  const getTransactionHelp = () => {
    switch (transactionType) {
      case "purchase_payment":
        return `Purchase amount remaining: ${formatCurrency(
          summary.purchaseRemaining
        )}`;

      case "rental_advance":
        return `Rental advance remaining: ${formatCurrency(
          Math.max(
            0,
            summary.rentalAdvanceRequired -
              summary.rentalAdvancePaid
          )
        )}`;

      case "rental_balance":
        return `Rental balance remaining: ${formatCurrency(
          summary.rentalBalanceDue
        )}`;

      case "shipping_payment":
        return `Shipping amount remaining: ${formatCurrency(
          summary.shippingRemaining
        )}`;

      case "order_payment":
        return `Remaining order balance: ${formatCurrency(
          summary.remainingBalance
        )}`;

      case "order_refund":
        return `Maximum refundable order payment: ${formatCurrency(
          summary.netPaidAmount
        )}`;

      case "deposit_collection":
        return `Security deposit still to collect: ${formatCurrency(
          summary.depositRemaining
        )}`;

      case "deposit_refund":
        return `Security deposit currently held: ${formatCurrency(
          summary.depositToRefund
        )}`;

      default:
        return "";
    }
  };

  // ------------------------------------------
  // RECORD TRANSACTION
  // ------------------------------------------

  const handleRecordTransaction = () => {
    setError("");
    setSuccess("");

    const amount = Number(transactionAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    if (!Number.isInteger(amount)) {
      setError(
        "Enter the amount as a whole number of rupees."
      );
      return;
    }

    if (amount > transactionLimit) {
      setError(
        `The maximum amount allowed for this transaction is ${formatCurrency(
          transactionLimit
        )}.`
      );
      return;
    }

    setLoading(true);

    try {
      const result = recordBookingPayment(bookingId, {
        type: transactionType,
        amount,
        method: paymentMethod,
        paymentDate: paymentDate || undefined,
        reference: transactionReference,
        note: transactionNote,
      });

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to record transaction."
        );
      }

      refreshPayment(result.booking);

      setTransactionAmount("");
      setTransactionReference("");
      setTransactionNote("");
      setPaymentDate("");

      setSuccess(
        result.message || "Transaction recorded successfully."
      );
    } catch (err) {
      setError(
        err.message || "Unable to record transaction."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!booking) return null;

  // ------------------------------------------
  // UI
  // ------------------------------------------

  return (
    <div className="payment-management">

      {/* PAYMENT OVERVIEW */}

      <div className="payment-overview-grid">
        <div className="payment-overview-card">
          <span>Grand Total</span>
          <strong>
            {formatCurrency(summary.grandTotal)}
          </strong>
        </div>

        <div className="payment-overview-card">
          <span>Order Amount</span>
          <strong>
            {formatCurrency(summary.orderAmount)}
          </strong>
        </div>

        <div className="payment-overview-card">
          <span>Amount Received</span>
          <strong>
            {formatCurrency(summary.netPaidAmount)}
          </strong>
        </div>

        <div className="payment-overview-card">
          <span>Remaining Balance</span>
          <strong>
            {formatCurrency(summary.remainingBalance)}
          </strong>
        </div>
      </div>

      {/* PAYMENT STATUS */}

      <div className="payment-status-row">
        <div>
          <span className="payment-field-label">
            Payment Status
          </span>

          <span
            className={`payment-status-badge ${summary.status}`}
          >
            {String(summary.status || "pending").replaceAll(
              "_",
              " "
            )}
          </span>
        </div>

        <div>
          <span className="payment-field-label">
            Payment Deadline
          </span>

          <strong>
            {formatDateTime(summary.dueDate)}
          </strong>
        </div>
      </div>

      {/* ORDER BREAKDOWN */}

      <div className="payment-section">
        <h4>Order Payment Breakdown</h4>

        <div className="deposit-summary-grid">
          <div>
            <span>Purchase Amount</span>
            <strong>
              {formatCurrency(summary.purchaseSubtotal)}
            </strong>
          </div>

          <div>
            <span>Purchase Received</span>
            <strong>
              {formatCurrency(summary.purchasePaid)}
            </strong>
          </div>

          <div>
            <span>Purchase Remaining</span>
            <strong>
              {formatCurrency(summary.purchaseRemaining)}
            </strong>
          </div>

          <div>
            <span>Rental Amount</span>
            <strong>
              {formatCurrency(summary.rentalSubtotal)}
            </strong>
          </div>

          <div>
            <span>Rental Advance Required</span>
            <strong>
              {formatCurrency(summary.rentalAdvanceRequired)}
            </strong>
          </div>

          <div>
            <span>Rental Advance Received</span>
            <strong>
              {formatCurrency(summary.rentalAdvancePaid)}
            </strong>
          </div>

          <div>
            <span>Rental Balance</span>
            <strong>
              {formatCurrency(summary.rentalBalanceDue)}
            </strong>
          </div>

          <div>
            <span>Shipping Charges</span>
            <strong>
              {formatCurrency(summary.shipping)}
            </strong>
          </div>

          <div>
            <span>Shipping Received</span>
            <strong>
              {formatCurrency(summary.shippingPaid)}
            </strong>
          </div>

          <div>
            <span>Shipping Remaining</span>
            <strong>
              {formatCurrency(summary.shippingRemaining)}
            </strong>
          </div>
        </div>
      </div>

      {/* PARENT PAYMENT SETTINGS */}

      <div className="payment-section">
        <h4>Parent Payment Settings</h4>

        <p className="payment-section-help">
          Parents decide the rental advance, purchase payment
          plan and refundable deposit separately for each
          booking.
        </p>

        {/* RENTAL ADVANCE */}

        {summary.hasRentalItems ? (
          <>
            <h4>Rental Advance Settings</h4>

            <div className="payment-form-grid">
              <label>
                Advance Type

                <select
                  value={advanceMode}
                  onChange={(e) =>
                    handleAdvanceModeChange(e.target.value)
                  }
                  disabled={loading}
                >
                  <option value="amount">
                    Custom Amount (₹)
                  </option>

                  <option value="percentage">
                    Percentage (%)
                  </option>
                </select>
              </label>

              <label>
                {advanceMode === "amount"
                  ? "Required Rental Advance (₹)"
                  : "Required Rental Advance (%)"}

                <input
                  type="number"
                  min="0"
                  max={
                    advanceMode === "amount"
                      ? summary.rentalSubtotal
                      : 100
                  }
                  step="1"
                  value={advanceValue}
                  onChange={(e) =>
                    setAdvanceValue(e.target.value)
                  }
                  disabled={loading}
                />
              </label>
            </div>

            <p className="payment-limit-help">
              Current required rental advance:{" "}
              <strong>
                {formatCurrency(summary.rentalAdvanceRequired)}
              </strong>
            </p>
          </>
        ) : (
          <p className="payment-section-help">
            This booking has no rental items. A rental advance
            setting is not required.
          </p>
        )}

        {/* PURCHASE PAYMENT PLAN */}

        {summary.hasPurchaseItems && (
          <>
            <hr />

            <h4>Purchase Payment Plan</h4>

            <p className="payment-section-help">
              Choose whether the customer must pay the full
              purchase amount together or whether parents
              approve instalments. Instalments must add up
              exactly to the purchase subtotal.
            </p>

            <div className="payment-form-grid">
              <label>
                Purchase Payment Mode

                <select
                  value={purchasePaymentMode}
                  onChange={(e) =>
                    handlePurchasePaymentModeChange(
                      e.target.value
                    )
                  }
                  disabled={loading}
                >
                  <option value="full">
                    Full Payment
                  </option>

                  <option value="installments">
                    Parent-Approved Instalments
                  </option>
                </select>
              </label>
            </div>

            {purchasePaymentMode === "full" ? (
              <div className="payment-section-help">
                <strong>Full purchase payment:</strong>{" "}
                {formatCurrency(summary.purchaseSubtotal)}

                <p>
                  The full purchase amount is required. Parents
                  can record one or more payments, but the
                  complete outstanding order amount must be
                  received before dispatch or handover, except
                  eligible purchase-only COD bookings.
                </p>
              </div>
            ) : (
              <>
                <div className="payment-section-help">
                  <strong>Purchase subtotal:</strong>{" "}
                  {formatCurrency(summary.purchaseSubtotal)}
                </div>

                {purchaseInstallments.map(
                  (installment, index) => (
                    <div
                      className="payment-form-grid"
                      key={installment.id || index}
                      style={{
                        padding: "14px",
                        marginTop: "12px",
                        border: "1px solid #eee7df",
                        borderRadius: "9px",
                      }}
                    >
                      <label>
                        Instalment Name

                        <input
                          type="text"
                          value={installment.label}
                          onChange={(e) =>
                            handleInstallmentChange(
                              index,
                              "label",
                              e.target.value
                            )
                          }
                          disabled={loading}
                          placeholder={`Instalment ${index + 1}`}
                        />
                      </label>

                      <label>
                        Amount (₹)

                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={installment.amount}
                          onChange={(e) =>
                            handleInstallmentChange(
                              index,
                              "amount",
                              e.target.value
                            )
                          }
                          disabled={loading}
                          placeholder="Enter amount"
                        />
                      </label>

                      <label>
                        Due Date

                        <input
                          type="date"
                          value={installment.dueDate}
                          onChange={(e) =>
                            handleInstallmentChange(
                              index,
                              "dueDate",
                              e.target.value
                            )
                          }
                          disabled={loading}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveInstallment(index)
                        }
                        disabled={
                          loading ||
                          purchaseInstallments.length <= 2
                        }
                        style={{
                          alignSelf: "end",
                          padding: "11px 14px",
                          border: "1px solid #e8caca",
                          borderRadius: "8px",
                          background: "#fff4f4",
                          color: "#a73535",
                          cursor:
                            loading ||
                            purchaseInstallments.length <= 2
                              ? "not-allowed"
                              : "pointer",
                          opacity:
                            purchaseInstallments.length <= 2
                              ? 0.5
                              : 1,
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  )
                )}

                <button
                  type="button"
                  className="payment-primary-btn"
                  onClick={handleAddInstallment}
                  disabled={loading}
                  style={{ marginTop: "12px" }}
                >
                  + Add Instalment
                </button>

                <div
                  className="deposit-summary-grid"
                  style={{ marginTop: "16px" }}
                >
                  <div>
                    <span>Purchase Subtotal</span>
                    <strong>
                      {formatCurrency(summary.purchaseSubtotal)}
                    </strong>
                  </div>

                  <div>
                    <span>Instalment Total</span>
                    <strong>
                      {formatCurrency(installmentTotal)}
                    </strong>
                  </div>

                  <div>
                    <span>
                      {installmentDifference >= 0
                        ? "Amount Still To Allocate"
                        : "Amount Exceeding Subtotal"}
                    </span>

                    <strong
                      style={{
                        color:
                          installmentDifference === 0
                            ? "#27834a"
                            : "#c03939",
                      }}
                    >
                      {formatCurrency(
                        Math.abs(installmentDifference)
                      )}
                    </strong>
                  </div>
                </div>

                {installmentDifference === 0 &&
                  purchaseInstallments.length >= 2 && (
                    <p className="payment-section-help">
                      Instalment amounts match the purchase
                      subtotal.
                    </p>
                  )}

                <p className="payment-section-help">
                  Purchase payments are allocated to the
                  earliest unpaid instalment. A single payment
                  can cover part or all of multiple instalments.
                  The progress is displayed below.
                </p>
              </>
            )}
          </>
        )}

        {/* DEPOSIT AND DEADLINE */}

        <hr />

        <h4>Deposit and Payment Deadline</h4>

        <div className="payment-form-grid">
          <label>
            Refundable Security Deposit (₹)

            <input
              type="number"
              min="0"
              step="1"
              value={depositValue}
              onChange={(e) =>
                setDepositValue(e.target.value)
              }
              disabled={loading}
            />
          </label>

          <label>
            Payment Deadline

            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) =>
                setDueDate(e.target.value)
              }
              disabled={loading}
            />
          </label>
        </div>

        <p className="payment-section-help">
          The default payment deadline is 24 hours after
          booking confirmation. Parents can change it here.
        </p>

        <button
          type="button"
          className="payment-primary-btn"
          onClick={handleSaveSettings}
          disabled={loading}
        >
          {loading ? "Saving..." : "Save Payment Settings"}
        </button>
      </div>

      {/* PURCHASE INSTALLMENT PROGRESS */}

      {summary.hasPurchaseItems &&
        summary.purchasePaymentMode === "installments" && (
          <div className="payment-section">
            <h4>Purchase Instalment Progress</h4>

            <p className="payment-section-help">
              This section shows how much has been received
              against each parent-approved purchase instalment.
            </p>

            <div className="deposit-summary-grid">
              <div>
                <span>Total Purchase Amount</span>
                <strong>
                  {formatCurrency(summary.purchaseSubtotal)}
                </strong>
              </div>

              <div>
                <span>Total Purchase Received</span>
                <strong>
                  {formatCurrency(summary.purchasePaid)}
                </strong>
              </div>

              <div>
                <span>Purchase Amount Remaining</span>
                <strong>
                  {formatCurrency(summary.purchaseRemaining)}
                </strong>
              </div>
            </div>

            {summary.purchaseInstallmentProgress?.length > 0 ? (
              <div className="payment-installment-summary">
                {summary.purchaseInstallmentProgress.map(
                  (installment, index) => {
                    const percentage =
                      installment.amount > 0
                        ? Math.min(
                            100,
                            (installment.paid /
                              installment.amount) *
                              100
                          )
                        : 0;

                    return (
                      <div
                        className="payment-installment-row"
                        key={installment.installmentId}
                      >
                        <div className="payment-installment-heading">
                          <strong>
                            {installment.label ||
                              `Instalment ${index + 1}`}
                          </strong>

                          <span
                            className={`payment-status-badge ${installment.status}`}
                          >
                            {installmentStatusLabels[
                              installment.status
                            ] || installment.status}
                          </span>
                        </div>

                        <div className="deposit-summary-grid">
                          <div>
                            <span>Instalment Amount</span>
                            <strong>
                              {formatCurrency(installment.amount)}
                            </strong>
                          </div>

                          <div>
                            <span>Amount Paid</span>
                            <strong>
                              {formatCurrency(installment.paid)}
                            </strong>
                          </div>

                          <div>
                            <span>Remaining</span>
                            <strong>
                              {formatCurrency(
                                installment.remaining
                              )}
                            </strong>
                          </div>

                          <div>
                            <span>Due Date</span>
                            <strong>
                              {formatDate(installment.dueDate)}
                            </strong>
                          </div>
                        </div>

                        <div className="payment-installment-progress-track">
                          <div
                            className="payment-installment-progress-fill"
                            style={{
                              width: `${percentage}%`,
                            }}
                          />
                        </div>

                        <p className="payment-section-help">
                          {Math.round(percentage)}% paid
                        </p>
                      </div>
                    );
                  }
                )}
              </div>
            ) : (
              <p className="payment-empty-history">
                No instalment schedule has been saved yet.
              </p>
            )}
          </div>
        )}

      {/* INITIAL PAYMENT REQUIREMENT */}

      <div className="payment-section">
        <h4>Initial Payment Requirement</h4>

        <div className="deposit-summary-grid">
          <div>
            <span>Initial Purchase Payment</span>
            <strong>
              {formatCurrency(
                summary.purchaseInitialRequired
              )}
            </strong>
          </div>

          <div>
            <span>Rental Advance</span>
            <strong>
              {formatCurrency(summary.rentalAdvanceRequired)}
            </strong>
          </div>

          <div>
            <span>Shipping</span>
            <strong>
              {formatCurrency(summary.shipping)}
            </strong>
          </div>

          <div>
            <span>Security Deposit</span>
            <strong>
              {formatCurrency(summary.refundableDeposit)}
            </strong>
          </div>

          <div>
            <span>Total Initial Amount</span>
            <strong>
              {formatCurrency(summary.initialAmountDue)}
            </strong>
          </div>

          <div>
            <span>Initial Amount Remaining</span>
            <strong>
              {formatCurrency(summary.initialPaymentRemaining)}
            </strong>
          </div>
        </div>

        <p className="payment-section-help">
          The initial amount is calculated automatically from
          the first purchase instalment (if enabled), rental
          advance, shipping charges and refundable deposit.
        </p>

        <p className="payment-section-help">
          The team can prepare and pack the booking while
          payment is pending. All outstanding order payments
          and the required deposit must be collected before
          dispatch or physical handover, except for an eligible
          purchase-only COD booking.
        </p>
      </div>

      {/* RECORD PAYMENT */}

      <div className="payment-section">
        <h4>Record Payment or Refund</h4>

        <div className="payment-form-grid">
          <label>
            Transaction Type

            <select
              value={transactionType}
              onChange={(e) => {
                setTransactionType(e.target.value);
                setTransactionAmount("");
                setError("");
              }}
              disabled={loading}
            >
              {transactionOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Amount (₹)

            <input
              type="number"
              min="1"
              max={transactionLimit}
              step="1"
              value={transactionAmount}
              onChange={(e) =>
                setTransactionAmount(e.target.value)
              }
              placeholder="Enter amount"
              disabled={loading || transactionLimit <= 0}
            />
          </label>

          <label>
            Payment Method

            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value)
              }
              disabled={loading}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="debit_card">Debit Card</option>
              <option value="credit_card">Credit Card</option>
              <option value="netbanking">Net Banking</option>
              <option value="bank_transfer">
                Bank Transfer
              </option>
              <option value="other">Other</option>
            </select>
          </label>

          <label>
            Payment Date

            <input
              type="date"
              value={paymentDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) =>
                setPaymentDate(e.target.value)
              }
              disabled={loading}
            />
          </label>

          <label>
            Transaction Reference

            <input
              type="text"
              value={transactionReference}
              onChange={(e) =>
                setTransactionReference(e.target.value)
              }
              placeholder="UPI ID / transaction reference"
              disabled={loading}
            />
          </label>

          <label>
            Note

            <input
              type="text"
              value={transactionNote}
              onChange={(e) =>
                setTransactionNote(e.target.value)
              }
              placeholder="Optional note"
              disabled={loading}
            />
          </label>
        </div>

        <p className="payment-limit-help">
          {getTransactionHelp()}
        </p>

        <button
          type="button"
          className="payment-primary-btn"
          onClick={handleRecordTransaction}
          disabled={loading || transactionLimit <= 0}
        >
          {loading
            ? "Processing..."
            : "Record Transaction"}
        </button>
      </div>

      {/* SECURITY DEPOSIT */}

      <div className="payment-section">
        <h4>Refundable Security Deposit</h4>

        <p className="payment-section-help">
          The security deposit is tracked separately from
          purchase and rental income. It is refundable
          according to the applicable return and inspection
          conditions.
        </p>

        <div className="deposit-summary-grid">
          <div>
            <span>Total Deposit</span>
            <strong>
              {formatCurrency(summary.refundableDeposit)}
            </strong>
          </div>

          <div>
            <span>Collected</span>
            <strong>
              {formatCurrency(summary.depositCollected)}
            </strong>
          </div>

          <div>
            <span>Still To Collect</span>
            <strong>
              {formatCurrency(summary.depositRemaining)}
            </strong>
          </div>

          <div>
            <span>Currently Held</span>
            <strong>
              {formatCurrency(summary.depositToRefund)}
            </strong>
          </div>

          <div>
            <span>Already Refunded</span>
            <strong>
              {formatCurrency(summary.depositRefunded)}
            </strong>
          </div>
        </div>
      </div>

      {/* COD INFORMATION */}

      {summary.checkoutMethod === "cod" && (
        <div className="payment-section">
          <h4>Cash on Delivery Information</h4>

          <div className="deposit-summary-grid">
            <div>
              <span>COD Amount</span>
              <strong>
                {formatCurrency(summary.codAmount)}
              </strong>
            </div>

            <div>
              <span>COD Collection Status</span>
              <strong>
                {String(
                  summary.codStatus || "pending_collection"
                ).replaceAll("_", " ")}
              </strong>
            </div>

            <div>
              <span>COD Mode</span>
              <strong>
                {booking.payment?.cod?.mode ||
                  "Not specified"}
              </strong>
            </div>
          </div>

          <p className="payment-section-help">
            COD money is not treated as received while
            collection is pending. Local COD must be confirmed
            by the parents, and courier COD must be recorded
            only after the courier settles the collected amount.
          </p>
        </div>
      )}

      {/* PAYMENT HISTORY */}

      <div className="payment-section">
        <h4>Payment History</h4>

        {summary.history.length > 0 ? (
          <div className="payment-history-list">
            {summary.history
              .slice()
              .reverse()
              .map((entry, index) => (
                <div
                  className="payment-history-item"
                  key={
                    entry.id ||
                    `${entry.recordedAt}-${index}`
                  }
                >
                  <div className="payment-history-main">
                    <strong>
                      {transactionLabels[entry.type] ||
                        entry.description ||
                        "Payment Transaction"}
                    </strong>

                    <span>
                      Payment Date:{" "}
                      {formatDateTime(
                        entry.paymentDate || entry.recordedAt
                      )}
                    </span>

                    <small>
                      Recorded:{" "}
                      {formatDateTime(entry.recordedAt)}
                    </small>

                    <small>
                      Method:{" "}
                      {methodLabels[entry.method] ||
                        entry.method ||
                        "Other"}
                    </small>

                    {entry.reference && (
                      <small>
                        Reference: {entry.reference}
                      </small>
                    )}

                    {entry.note && (
                      <small>
                        Note: {entry.note}
                      </small>
                    )}

                    {entry.installmentAllocations?.length > 0 && (
                      <div className="payment-history-allocations">
                        <strong>
                          Instalment Allocation
                        </strong>

                        {entry.installmentAllocations.map(
                          (allocation, allocationIndex) => (
                            <small
                              key={`${allocation.installmentId}-${allocationIndex}`}
                            >
                              {allocation.label ||
                                `Instalment ${allocationIndex + 1}`}
                              :{" "}
                              {formatCurrency(allocation.amount)}
                            </small>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <strong className="payment-history-amount">
                    {formatCurrency(entry.amount)}
                  </strong>
                </div>
              ))}
          </div>
        ) : (
          <p className="payment-empty-history">
            No payment transactions recorded yet.
          </p>
        )}
      </div>

      {/* NOTIFICATIONS */}

      {error && (
        <div className="payment-message error">
          {error}
        </div>
      )}

      {success && (
        <div className="payment-message success">
          {success}
        </div>
      )}
    </div>
  );
}

export default PaymentManagement;
