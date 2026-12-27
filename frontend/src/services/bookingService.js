import {
  reserveBookingStock,
  releaseBookingReservation,
  handoverBookingStock,
  recordRentalReturn as recordInventoryRentalReturn,
  getBookingInventoryStatus,
} from "./inventoryService";

const BOOKINGS_STORAGE_KEY = "kamdhenu-bookings";
const COD_PURCHASE_LIMIT = 15000;

// ------------------------------------------
// GENERAL HELPERS
// ------------------------------------------

const getNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

const generateBookingId = () => {
  const randomNumber = Math.floor(Math.random() * 900000) + 100000;
  return `KD${Date.now().toString().slice(-6)}${randomNumber}`;
};

const generatePaymentId = () =>
  `PAY${Date.now()}${Math.floor(Math.random() * 10000)}`;

const getBookingId = (booking) =>
  String(booking?.bookingId || booking?.id || "");

const isBookingCancelled = (booking) =>
  booking?.cancellation?.isCancelled === true ||
  booking?.deliveryTracking?.status === "cancelled";

const getActualPurchaseSubtotal = (items = []) => {
  if (!Array.isArray(items)) return 0;

  return Math.max(
    0,
    items
      .filter((item) => item.mode === "buy")
      .reduce((sum, item) => {
        const price = Math.max(
          0,
          getNumber(item.salePrice ?? item.price)
        );

        const quantity = Math.max(
          0,
          getNumber(item.quantity || 1)
        );

        return sum + price * quantity;
      }, 0)
  );
};

const getBookingAmounts = (booking) => {
  const totals = booking?.totals || {};
  const items = Array.isArray(booking?.items) ? booking.items : [];

  const rentalSubtotal = Math.max(
    0,
    getNumber(
      totals.rentalSubtotal ??
        items
          .filter((item) => item.mode === "rent")
          .reduce(
            (sum, item) =>
              sum +
              getNumber(
                item.rentalPrice ?? item.rentPrice ?? item.price
              ) *
                getNumber(item.quantity || 1),
            0
          )
    )
  );

  const purchaseSubtotal = getActualPurchaseSubtotal(items);

  const refundableDeposit = Math.max(
    0,
    getNumber(
      booking?.payment?.refundableDeposit ??
        totals.refundableDeposit
    )
  );

  const shipping = Math.max(0, getNumber(totals.shipping));

  const grandTotal = Math.max(
    0,
    getNumber(
      totals.grandTotal ??
        totals.total ??
        booking?.totalAmount ??
        rentalSubtotal + purchaseSubtotal + refundableDeposit + shipping
    )
  );

  return {
    rentalSubtotal,
    purchaseSubtotal,
    refundableDeposit,
    shipping,
    grandTotal,
    orderAmount: Math.max(0, grandTotal - refundableDeposit),
  };
};

// ------------------------------------------
// RENTAL ADVANCE HELPERS
// ------------------------------------------

const getRentalAdvancePercent = (booking) => {
  const value = Number(booking?.payment?.rentalAdvancePercent ?? 100);

  if (!Number.isFinite(value)) return 100;

  return Math.min(100, Math.max(0, value));
};

const getRentalAdvanceRequired = (booking, rentalSubtotal) => {
  const payment = booking?.payment || {};

  if (
    payment.rentalAdvanceAmount !== undefined &&
    payment.rentalAdvanceAmount !== null &&
    payment.rentalAdvanceAmount !== ""
  ) {
    return Math.min(
      rentalSubtotal,
      Math.max(0, getNumber(payment.rentalAdvanceAmount))
    );
  }

  return Math.min(
    rentalSubtotal,
    Math.round(
      (rentalSubtotal * getRentalAdvancePercent(booking)) / 100
    )
  );
};

// ------------------------------------------
// PURCHASE PAYMENT PLAN HELPERS
// ------------------------------------------

const getPurchasePaymentMode = (booking) =>
  booking?.payment?.purchasePaymentMode === "installments"
    ? "installments"
    : "full";

const getPurchaseInstallments = (booking) => {
  const installments = booking?.payment?.purchaseInstallments;
  return Array.isArray(installments) ? installments : [];
};

const getPurchaseInitialRequired = (booking, purchaseSubtotal) => {
  if (purchaseSubtotal <= 0) return 0;

  if (getPurchasePaymentMode(booking) !== "installments") {
    return purchaseSubtotal;
  }

  const installments = getPurchaseInstallments(booking);

  return Math.min(
    purchaseSubtotal,
    Math.max(0, getNumber(installments[0]?.amount))
  );
};

const getPaymentHistory = (booking) =>
  Array.isArray(booking?.payment?.history)
    ? booking.payment.history
    : [];

/**
 * Allocates a payment to the earliest instalments that still
 * have an outstanding balance.
 *
 * Example:
 * Instalment 1: ₹500 remaining
 * Instalment 2: ₹700 remaining
 * Payment: ₹800
 *
 * Allocation:
 * Instalment 1: ₹500
 * Instalment 2: ₹300
 */
const allocatePurchasePayment = (
  amount,
  installments,
  progress
) => {
  let remainingAmount = Math.max(0, getNumber(amount));
  const allocations = [];

  installments.forEach((installment) => {
    if (remainingAmount <= 0) return;

    const installmentId = String(installment.id);
    const alreadyPaid = getNumber(
      progress[installmentId]?.paid
    );

    const installmentAmount = getNumber(installment.amount);
    const installmentRemaining = Math.max(
      0,
      installmentAmount - alreadyPaid
    );

    if (installmentRemaining <= 0) return;

    const allocatedAmount = Math.min(
      remainingAmount,
      installmentRemaining
    );

    allocations.push({
      installmentId,
      label: installment.label,
      amount: allocatedAmount,
    });

    remainingAmount -= allocatedAmount;
  });

  if (remainingAmount > 0) {
    throw new Error(
      "The payment amount exceeds the remaining instalment balance."
    );
  }

  return allocations;
};

/**
 * Builds instalment progress from payment history.
 *
 * New payment records contain installmentAllocations.
 * Older records without allocations are automatically
 * distributed to the earliest unpaid instalments.
 */
const getPurchaseInstallmentProgress = (
  booking,
  purchaseSubtotal,
  purchasePaid
) => {
  const installments = getPurchaseInstallments(booking);

  if (
    getPurchasePaymentMode(booking) !== "installments" ||
    installments.length === 0
  ) {
    return [];
  }

  const progress = {};

  installments.forEach((installment, index) => {
    const id = String(
      installment.id || `INST${index + 1}`
    );

    progress[id] = {
      installmentId: id,
      label:
        installment.label || `Instalment ${index + 1}`,
      amount: getNumber(installment.amount),
      dueDate: installment.dueDate || null,
      paid: 0,
      remaining: getNumber(installment.amount),
      status: "pending",
    };
  });

  const history = [...getPaymentHistory(booking)].sort(
    (a, b) =>
      new Date(a.paymentDate || a.recordedAt || 0) -
      new Date(b.paymentDate || b.recordedAt || 0)
  );

  let allocatedFromHistory = 0;

  history
    .filter((entry) => entry.type === "purchase_payment")
    .forEach((entry) => {
      const entryAllocations = Array.isArray(
        entry.installmentAllocations
      )
        ? entry.installmentAllocations
        : [];

      if (entryAllocations.length > 0) {
        entryAllocations.forEach((allocation) => {
          const id = String(allocation.installmentId);
          const installment = progress[id];

          if (!installment) return;

          const available = Math.max(
            0,
            installment.amount - installment.paid
          );

          const allocated = Math.min(
            available,
            getNumber(allocation.amount)
          );

          installment.paid += allocated;
          allocatedFromHistory += allocated;
        });
      } else {
        // Backward compatibility for older payment records.
        let legacyAmount = getNumber(entry.amount);

        installments.forEach((item, index) => {
          if (legacyAmount <= 0) return;

          const id = String(item.id || `INST${index + 1}`);
          const installment = progress[id];

          if (!installment) return;

          const available = Math.max(
            0,
            installment.amount - installment.paid
          );

          const allocated = Math.min(
            available,
            legacyAmount
          );

          installment.paid += allocated;
          legacyAmount -= allocated;
          allocatedFromHistory += allocated;
        });
      }
    });

  // Legacy order_payment records and old paidAmount values
  // can contribute to purchasePaid without a purchase_payment
  // history entry. Allocate that difference as well.
  let unallocatedPaid = Math.max(
    0,
    getNumber(purchasePaid) - allocatedFromHistory
  );

  installments.forEach((item, index) => {
    if (unallocatedPaid <= 0) return;

    const id = String(item.id || `INST${index + 1}`);
    const installment = progress[id];

    if (!installment) return;

    const available = Math.max(
      0,
      installment.amount - installment.paid
    );

    const allocated = Math.min(
      available,
      unallocatedPaid
    );

    installment.paid += allocated;
    unallocatedPaid -= allocated;
  });

  const now = new Date();

  return installments.map((item, index) => {
    const id = String(item.id || `INST${index + 1}`);
    const installment = progress[id];

    const paid = Math.min(
      installment.amount,
      installment.paid
    );

    const remaining = Math.max(
      0,
      installment.amount - paid
    );

    let status = "pending";

    if (remaining <= 0) {
      status = "paid";
    } else if (paid > 0) {
      status = "partially_paid";
    } else if (
      installment.dueDate &&
      new Date(installment.dueDate) < now
    ) {
      status = "overdue";
    }

    return {
      installmentId: id,
      label: installment.label,
      amount: installment.amount,
      paid,
      remaining,
      dueDate: installment.dueDate,
      status,
    };
  });
};

// COD eligibility is based on actual purchase item prices.
// Shipping is not included in the ₹15,000 threshold.
const isCODAllowedForBooking = (booking) => {
  const items = Array.isArray(booking?.items) ? booking.items : [];

  const actualPurchaseSubtotal = getActualPurchaseSubtotal(items);

  const hasRentalItems = items.some(
    (item) => item.mode === "rent"
  );

  const hasPurchaseItems = items.some(
    (item) => item.mode === "buy"
  );

  return (
    hasPurchaseItems &&
    !hasRentalItems &&
    actualPurchaseSubtotal > 0 &&
    actualPurchaseSubtotal <= COD_PURCHASE_LIMIT
  );
};

const getDefaultPaymentDeadline = (date = new Date()) => {
  const deadline = new Date(date);
  deadline.setHours(deadline.getHours() + 24);
  return deadline.toISOString();
};

const getStatusTitle = (status) => {
  const labels = {
    order_placed: "Order Placed",
    confirmed: "Booking Confirmed",
    preparing: "Preparing Your Costumes",
    packed: "Costumes Packed",
    ready_for_handover: "Ready for Handover",
    dispatched: "Dispatched",
    in_transit: "In Transit",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    handed_over: "Handed Over",
    returned: "Returned",
    partially_returned: "Partially Returned",
    cancelled: "Booking Cancelled",
  };

  return labels[status] || status.replaceAll("_", " ");
};

// ------------------------------------------
// GET AND SAVE BOOKINGS
// ------------------------------------------

export const getBookings = () => {
  try {
    const savedBookings = localStorage.getItem(BOOKINGS_STORAGE_KEY);

    if (!savedBookings) return [];

    const bookings = JSON.parse(savedBookings);
    return Array.isArray(bookings) ? bookings : [];
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return [];
  }
};

const saveBookings = (bookings) => {
  try {
    localStorage.setItem(
      BOOKINGS_STORAGE_KEY,
      JSON.stringify(bookings)
    );
    return true;
  } catch (error) {
    console.error("Error saving bookings:", error);
    return false;
  }
};

// ------------------------------------------
// PAYMENT SUMMARY
// ------------------------------------------

export const getBookingPaymentSummary = (booking) => {
  const payment = booking?.payment || {};
  const amounts = getBookingAmounts(booking);

  const {
    grandTotal,
    refundableDeposit,
    orderAmount,
    rentalSubtotal,
    purchaseSubtotal,
    shipping,
  } = amounts;

  const history = getPaymentHistory(booking);

  const getHistoryTotal = (types) =>
    history
      .filter((entry) => types.includes(entry.type))
      .reduce(
        (total, entry) => total + getNumber(entry.amount),
        0
      );

  const purchasePayments = getHistoryTotal([
    "purchase_payment",
  ]);

  const rentalAdvancePayments = getHistoryTotal([
    "rental_advance",
    "advance_payment",
  ]);

  const rentalBalancePayments = getHistoryTotal([
    "rental_balance",
  ]);

  const shippingPayments = getHistoryTotal([
    "shipping_payment",
  ]);

  const legacyOrderPayments = getHistoryTotal([
    "order_payment",
  ]);

  const legacyPaidAmount =
    history.length === 0
      ? Math.max(0, getNumber(payment.paidAmount))
      : 0;

  let legacyRemaining = legacyOrderPayments + legacyPaidAmount;

  const specificPurchasePaid = Math.min(
    purchaseSubtotal,
    purchasePayments
  );

  const specificRentalPaid = Math.min(
    rentalSubtotal,
    rentalAdvancePayments + rentalBalancePayments
  );

  const specificShippingPaid = Math.min(
    shipping,
    shippingPayments
  );

  const legacyPurchaseAllocation = Math.min(
    Math.max(0, purchaseSubtotal - specificPurchasePaid),
    legacyRemaining
  );

  legacyRemaining -= legacyPurchaseAllocation;

  const legacyRentalAllocation = Math.min(
    Math.max(0, rentalSubtotal - specificRentalPaid),
    legacyRemaining
  );

  legacyRemaining -= legacyRentalAllocation;

  const legacyShippingAllocation = Math.min(
    Math.max(0, shipping - specificShippingPaid),
    legacyRemaining
  );

  const purchasePaid =
    specificPurchasePaid + legacyPurchaseAllocation;

  const rentalPaid =
    specificRentalPaid + legacyRentalAllocation;

  const shippingPaid =
    specificShippingPaid + legacyShippingAllocation;

  const rentalAdvanceRequired = getRentalAdvanceRequired(
    booking,
    rentalSubtotal
  );

  const rentalAdvancePaid = Math.min(
    rentalAdvanceRequired,
    rentalAdvancePayments + legacyRentalAllocation
  );

  const purchaseRemaining = Math.max(
    0,
    purchaseSubtotal - purchasePaid
  );

  const rentalBalanceDue = Math.max(
    0,
    rentalSubtotal - rentalPaid
  );

  const shippingRemaining = Math.max(
    0,
    shipping - shippingPaid
  );

  const orderRefunds =
    getHistoryTotal(["order_refund"]) +
    (history.length === 0
      ? Math.max(0, getNumber(payment.refundedAmount))
      : 0);

  const paidAmount =
    purchasePaid + rentalPaid + shippingPaid;

  const netPaidAmount = Math.max(
    0,
    paidAmount - orderRefunds
  );

  const remainingBalance = Math.max(
    0,
    orderAmount - netPaidAmount
  );

  const historyDepositCollected = getHistoryTotal([
    "deposit_collection",
  ]);

  const historyDepositRefunded = getHistoryTotal([
    "deposit_refund",
  ]);

  const depositCollected = Math.max(
    0,
    payment.depositCollected !== undefined
      ? getNumber(payment.depositCollected)
      : historyDepositCollected
  );

  const depositRefunded = Math.max(
    0,
    payment.depositRefunded !== undefined
      ? getNumber(payment.depositRefunded)
      : historyDepositRefunded
  );

  const depositRemaining = Math.max(
    0,
    refundableDeposit - depositCollected
  );

  const depositToRefund = Math.max(
    0,
    depositCollected - depositRefunded
  );

  const hasRentalItems = rentalSubtotal > 0;
  const hasPurchaseItems = purchaseSubtotal > 0;

  const purchasePaymentMode = getPurchasePaymentMode(booking);
  const purchaseInstallments = getPurchaseInstallments(booking);

  const purchaseInitialRequired = getPurchaseInitialRequired(
    booking,
    purchaseSubtotal
  );

  const purchaseInitialRemaining = Math.max(
    0,
    purchaseInitialRequired - purchasePaid
  );

  const purchaseInstallmentProgress =
    getPurchaseInstallmentProgress(
      booking,
      purchaseSubtotal,
      purchasePaid
    );

  const initialOrderPaymentRequired =
    purchaseInitialRequired + rentalAdvanceRequired;

  const initialAmountDue =
    initialOrderPaymentRequired +
    refundableDeposit +
    shipping;

  const codEligible = isCODAllowedForBooking(booking);
  const checkoutMethod = payment.checkoutMethod || null;
  const codStatus = payment.cod?.status || "not_applicable";

  const initialPaymentRemaining = Math.max(
    0,
    purchaseInitialRemaining +
      Math.max(0, rentalAdvanceRequired - rentalAdvancePaid) +
      shippingRemaining +
      depositRemaining
  );

  let status = "unpaid";

  if (orderRefunds > 0 && netPaidAmount === 0) {
    status = "refunded";
  } else if (orderAmount === 0 || netPaidAmount >= orderAmount) {
    status = "paid";
  } else if (netPaidAmount > 0) {
    status = "partially_paid";
  }

  return {
    bookingId: getBookingId(booking),

    grandTotal,
    orderAmount,
    refundableDeposit,
    shipping,

    rentalSubtotal,
    purchaseSubtotal,

    hasRentalItems,
    hasPurchaseItems,

    rentalAdvancePercent: getRentalAdvancePercent(booking),
    rentalAdvanceRequired,
    rentalAdvancePaid,
    rentalBalanceDue,

    purchasePaid,
    purchaseRemaining,
    purchasePaymentMode,
    purchaseInstallments,
    purchaseInstallmentProgress,
    purchaseInitialRequired,
    purchaseInitialRemaining,

    shippingPaid,
    shippingRemaining,

    initialOrderPaymentRequired,
    initialAmountDue,
    initialPaymentRemaining,

    advanceAmount: rentalAdvancePaid,
    paidAmount,
    refundedAmount: orderRefunds,
    netPaidAmount,
    remainingBalance,

    depositCollected,
    depositRefunded,
    depositRemaining,
    depositToRefund,

    codEligible,
    checkoutMethod,
    codStatus,
    codAmount: getNumber(payment.cod?.amount),

    dueDate: payment.dueDate || null,
    status,

    history: [...history].sort(
      (a, b) =>
        new Date(b.paymentDate || b.recordedAt || 0) -
        new Date(a.paymentDate || a.recordedAt || 0)
    ),
  };
};

// ------------------------------------------
// CENTRAL PAYMENT DASHBOARD SUMMARY
// ------------------------------------------

export const getPaymentDashboardSummary = () => {
  const bookings = getBookings();

  const activeBookings = bookings.filter(
    (booking) => !isBookingCancelled(booking)
  );

  const bookingSummaries = activeBookings.map((booking) => ({
    booking,
    ...getBookingPaymentSummary(booking),
  }));

  const totals = bookingSummaries.reduce(
    (result, item) => {
      result.totalBookings += 1;
      result.totalOrderAmount += item.orderAmount;
      result.totalReceived += item.netPaidAmount;
      result.totalOutstanding += item.remainingBalance;

      result.totalDepositExpected += item.refundableDeposit;
      result.totalDepositCollected += item.depositCollected;
      result.totalDepositToRefund += item.depositToRefund;

      result.totalPurchaseAmount += item.purchaseSubtotal;
      result.totalRentalAmount += item.rentalSubtotal;

      if (item.checkoutMethod === "online") {
        result.onlineBookings += 1;
      }

      if (item.checkoutMethod === "cod") {
        result.codBookings += 1;

        if (
          ["pending_collection", "pending"].includes(item.codStatus)
        ) {
          result.codPendingAmount += item.codAmount;
        }

        if (item.codStatus === "collected") {
          result.codCollectedAmount += item.codAmount;
        }

        if (item.codStatus === "settled") {
          result.codSettledAmount += item.codAmount;
        }
      }

      item.history.forEach((entry) => {
        if (
          [
            "deposit_collection",
            "deposit_refund",
            "order_refund",
          ].includes(entry.type)
        ) {
          return;
        }

        if (entry.method === "cash") {
          result.cashReceived += getNumber(entry.amount);
        }

        if (
          [
            "upi",
            "debit_card",
            "credit_card",
            "netbanking",
            "card",
          ].includes(entry.method)
        ) {
          result.onlinePaymentsReceived += getNumber(entry.amount);
        }
      });

      if (item.status === "unpaid") {
        result.unpaidBookings += 1;
      }

      if (item.status === "partially_paid") {
        result.partiallyPaidBookings += 1;
      }

      if (item.status === "paid") {
        result.paidBookings += 1;
      }

      if (
        item.remainingBalance > 0 &&
        item.dueDate &&
        new Date(item.dueDate) < new Date()
      ) {
        result.overdueBookings += 1;
      }

      return result;
    },
    {
      totalBookings: 0,
      totalOrderAmount: 0,
      totalReceived: 0,
      totalOutstanding: 0,

      totalDepositExpected: 0,
      totalDepositCollected: 0,
      totalDepositToRefund: 0,

      totalPurchaseAmount: 0,
      totalRentalAmount: 0,

      onlineBookings: 0,
      onlinePaymentsReceived: 0,
      cashReceived: 0,

      codBookings: 0,
      codPendingAmount: 0,
      codCollectedAmount: 0,
      codSettledAmount: 0,

      unpaidBookings: 0,
      partiallyPaidBookings: 0,
      paidBookings: 0,
      overdueBookings: 0,
    }
  );

  return {
    ...totals,
    cancelledBookings: bookings.filter(isBookingCancelled).length,
    bookings: bookingSummaries,
  };
};

// ------------------------------------------
// CREATE NEW BOOKING
// ------------------------------------------

export const createBooking = (bookingData) => {
  try {
    if (
      !Array.isArray(bookingData?.items) ||
      bookingData.items.length === 0
    ) {
      return {
        success: false,
        message: "Your booking must contain at least one item.",
      };
    }

    const existingBookings = getBookings();

    const hasRentalItems = bookingData.items.some(
      (item) => item.mode === "rent"
    );

    const hasPurchaseItems = bookingData.items.some(
      (item) => item.mode === "buy"
    );

    const rentalSubtotal = Math.max(
      0,
      getNumber(
        bookingData.totals?.rentalSubtotal ??
          bookingData.items
            .filter((item) => item.mode === "rent")
            .reduce(
              (sum, item) =>
                sum +
                getNumber(
                  item.rentalPrice ?? item.rentPrice ?? item.price
                ) *
                  getNumber(item.quantity || 1),
              0
            )
      )
    );

    const purchaseSubtotal = getActualPurchaseSubtotal(
      bookingData.items
    );

    const refundableDeposit = Math.max(
      0,
      getNumber(bookingData.totals?.refundableDeposit)
    );

    const shipping = Math.max(
      0,
      getNumber(bookingData.totals?.shipping)
    );

    const requestedAdvancePercent = Number(
      bookingData.payment?.rentalAdvancePercent ?? 100
    );

    const rentalAdvancePercent = Number.isFinite(
      requestedAdvancePercent
    )
      ? Math.min(100, Math.max(0, requestedAdvancePercent))
      : 100;

    const requestedAdvanceAmount =
      bookingData.payment?.rentalAdvanceAmount;

    const rentalAdvanceRequired =
      requestedAdvanceAmount !== undefined &&
      requestedAdvanceAmount !== null &&
      requestedAdvanceAmount !== ""
        ? Math.min(
            rentalSubtotal,
            Math.max(0, getNumber(requestedAdvanceAmount))
          )
        : Math.min(
            rentalSubtotal,
            Math.round(
              (rentalSubtotal * rentalAdvancePercent) / 100
            )
          );

    const requestedCheckoutMethod =
      bookingData.payment?.checkoutMethod ||
      bookingData.paymentMethod ||
      null;

    const codEligible =
      hasPurchaseItems &&
      !hasRentalItems &&
      purchaseSubtotal > 0 &&
      purchaseSubtotal <= COD_PURCHASE_LIMIT;

    if (requestedCheckoutMethod === "cod" && !codEligible) {
      return {
        success: false,
        message: hasRentalItems
          ? "Cash on Delivery is available only for purchase-only bookings."
          : `Cash on Delivery is not available for purchase amounts above ₹${COD_PURCHASE_LIMIT.toLocaleString("en-IN")}. Please select online payment.`,
      };
    }

    if (
      requestedCheckoutMethod &&
      !["online", "cod"].includes(requestedCheckoutMethod)
    ) {
      return {
        success: false,
        message: "Invalid checkout payment method.",
      };
    }

    if (requestedCheckoutMethod === "online") {
      const allowedOnlineMethods = [
        "upi",
        "debit_card",
        "credit_card",
        "netbanking",
      ];

      if (
        !allowedOnlineMethods.includes(
          bookingData.payment?.onlineMethod
        )
      ) {
        return {
          success: false,
          message: "Select a valid online payment option.",
        };
      }
    }

    const initialOrderPaymentRequired =
      purchaseSubtotal + rentalAdvanceRequired;

    const initialAmountDue =
      initialOrderPaymentRequired +
      refundableDeposit +
      shipping;

    const codAmount = purchaseSubtotal + shipping;

    const newBooking = {
      bookingId: generateBookingId(),
      createdAt: new Date().toISOString(),

      customer: bookingData.customer,
      items: bookingData.items,
      deliveryAddress: bookingData.deliveryAddress,
      eventDetails: bookingData.eventDetails,
      deliveryZone: bookingData.deliveryZone,

      totals: {
        ...(bookingData.totals || {}),
        purchaseSubtotal,
      },

      payment: {
        status: "unpaid",

        paidAmount: 0,
        refundedAmount: 0,

        refundableDeposit,

        depositCollected: 0,
        depositRefunded: 0,

        dueDate: null,

        checkoutMethod: requestedCheckoutMethod,
        onlineMethod: bookingData.payment?.onlineMethod || null,

        purchasePaymentMode: "full",
        purchaseInstallments: [],

        cod:
          codEligible && requestedCheckoutMethod === "cod"
            ? {
                enabled: true,
                mode:
                  bookingData.payment?.codMode ||
                  (bookingData.deliveryZone === "local"
                    ? "local"
                    : "courier"),
                status: "pending_collection",
                courierProvider:
                  bookingData.payment?.courierProvider || null,
                amount: codAmount,
                collectedAt: null,
                settledAt: null,
                note: "",
              }
            : {
                enabled: false,
                mode: null,
                status: "not_applicable",
                courierProvider: null,
                amount: 0,
                collectedAt: null,
                settledAt: null,
                note: "",
              },

        rentalAdvancePercent,
        rentalAdvanceAmount:
          requestedAdvanceAmount !== undefined &&
          requestedAdvanceAmount !== null &&
          requestedAdvanceAmount !== ""
            ? rentalAdvanceRequired
            : null,

        rentalAdvanceRequired,

        purchaseAmountRequired: purchaseSubtotal,
        rentalAmountRequired: rentalSubtotal,

        initialOrderPaymentRequired,
        initialAmountDue,

        history: [],
      },

      cancellation: {
        isCancelled: false,
        reason: null,
        cancelledAt: null,
      },

      deliveryTracking: {
        status: "order_placed",
        estimatedDelivery: null,

        courier: {
          name: null,
          trackingNumber: null,
          trackingUrl: null,
        },

        trackingEvents: [
          {
            status: "order_placed",
            title: "Order Placed",
            description: "Your booking has been received.",
            timestamp: new Date().toISOString(),
            source: "system",
          },
        ],
      },

      rentalTracking: hasRentalItems
        ? {
            status: "not_started",
            trackingEvents: [],
            returnItems: [],
          }
        : null,
    };

    const updatedBookings = [newBooking, ...existingBookings];

    if (!saveBookings(updatedBookings)) {
      return {
        success: false,
        message: "Unable to save your booking.",
      };
    }

    return {
      success: true,
      booking: newBooking,
      message: "Booking created successfully.",
    };
  } catch (error) {
    console.error("Error creating booking:", error);

    return {
      success: false,
      message: "Something went wrong while creating your booking.",
    };
  }
};

// ------------------------------------------
// GET ONE BOOKING
// ------------------------------------------

export const getBookingById = (bookingId) => {
  const bookings = getBookings();

  return (
    bookings.find(
      (booking) => getBookingId(booking) === String(bookingId)
    ) || null
  );
};

// ------------------------------------------
// UPDATE BOOKING STATUS
// ------------------------------------------

export const updateBookingStatus = async (
  bookingId,
  newStatus,
  description = ""
) => {
  try {
    if (!bookingId || !newStatus) {
      return {
        success: false,
        message: "Booking ID and new status are required.",
      };
    }

    if (newStatus === "cancelled") {
      return {
        success: false,
        message: "Use cancelBooking to cancel a booking.",
      };
    }

    const bookings = getBookings();

    const bookingIndex = bookings.findIndex(
      (booking) => getBookingId(booking) === String(bookingId)
    );

    if (bookingIndex === -1) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const booking = bookings[bookingIndex];

    const currentStatus =
      booking.deliveryTracking?.status || "order_placed";

    if (currentStatus === "cancelled") {
      return {
        success: false,
        message: "A cancelled booking cannot be updated.",
      };
    }

    const paymentSummary = getBookingPaymentSummary(booking);

    const isPendingCOD =
      booking.payment?.checkoutMethod === "cod" &&
      booking.payment?.cod?.status === "pending_collection" &&
      isCODAllowedForBooking(booking);

    const updatedPayment = {
      ...(booking.payment || {}),
    };

    if (newStatus === "confirmed") {
      await reserveBookingStock(booking);

      if (!updatedPayment.dueDate) {
        updatedPayment.dueDate = getDefaultPaymentDeadline(
          new Date()
        );
      }
    }

    const dispatchStatuses = [
      "dispatched",
      "in_transit",
      "out_for_delivery",
      "delivered",
      "handed_over",
    ];

    if (dispatchStatuses.includes(newStatus)) {
      if (
        !isPendingCOD &&
        paymentSummary.remainingBalance > 0
      ) {
        return {
          success: false,
          message: `The remaining order payment of ₹${paymentSummary.remainingBalance.toLocaleString("en-IN")} must be received before dispatch or handover.`,
        };
      }

      if (paymentSummary.depositRemaining > 0) {
        return {
          success: false,
          message: `The refundable security deposit of ₹${paymentSummary.depositRemaining.toLocaleString("en-IN")} must be collected before dispatch or handover.`,
        };
      }
    }

    const timestamp = new Date().toISOString();

    const updatedBooking = {
      ...booking,
      payment: updatedPayment,

      deliveryTracking: {
        ...booking.deliveryTracking,
        status: newStatus,

        trackingEvents: [
          ...(booking.deliveryTracking?.trackingEvents || []),
          {
            status: newStatus,
            title: getStatusTitle(newStatus),
            description:
              description ||
              `Booking status updated to ${getStatusTitle(newStatus)}.`,
            timestamp,
            source: "admin",
          },
        ],
      },
    };

    bookings[bookingIndex] = updatedBooking;

    if (!saveBookings(bookings)) {
      if (newStatus === "confirmed") {
        await releaseBookingReservation(booking);
      }

      return {
        success: false,
        message: "Unable to save booking status.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      message: "Booking status updated successfully.",
    };
  } catch (error) {
    console.error("Error updating booking status:", error);

    return {
      success: false,
      message: error.message || "Unable to update booking status.",
    };
  }
};

// ------------------------------------------
// PHYSICAL HANDOVER
// ------------------------------------------

export const handoverBookingInventory = async (bookingId) => {
  try {
    const booking = getBookingById(bookingId);

    if (!booking) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const status = booking.deliveryTracking?.status;

    if (["order_placed", "cancelled"].includes(status)) {
      return {
        success: false,
        message: "This booking is not ready for handover.",
      };
    }

    const paymentSummary = getBookingPaymentSummary(booking);

    const isPendingCOD =
      booking.payment?.checkoutMethod === "cod" &&
      booking.payment?.cod?.status === "pending_collection" &&
      isCODAllowedForBooking(booking);

    if (
      !isPendingCOD &&
      paymentSummary.remainingBalance > 0
    ) {
      return {
        success: false,
        message: `The remaining order payment of ₹${paymentSummary.remainingBalance.toLocaleString("en-IN")} must be received before physical handover.`,
      };
    }

    if (paymentSummary.depositRemaining > 0) {
      return {
        success: false,
        message: `The refundable security deposit of ₹${paymentSummary.depositRemaining.toLocaleString("en-IN")} must be collected before physical handover.`,
      };
    }

    await handoverBookingStock(booking);

    const updatedBooking = {
      ...booking,

      rentalTracking: booking.rentalTracking
        ? {
            ...booking.rentalTracking,
            status: "handed_over",

            trackingEvents: [
              ...(booking.rentalTracking.trackingEvents || []),
              {
                status: "handed_over",
                title: "Costumes Handed Over",
                description:
                  "The rental costumes and accessories have been handed over.",
                timestamp: new Date().toISOString(),
                source: "admin",
              },
            ],
          }
        : null,
    };

    const bookings = getBookings();

    const index = bookings.findIndex(
      (item) => getBookingId(item) === String(bookingId)
    );

    if (index === -1) {
      return {
        success: false,
        message: "Booking not found while saving handover.",
      };
    }

    bookings[index] = updatedBooking;

    if (!saveBookings(bookings)) {
      return {
        success: false,
        message:
          "Inventory was updated, but the booking handover record could not be saved. Check inventory before retrying.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      message: "Booking items handed over successfully.",
    };
  } catch (error) {
    console.error("Error handing over booking:", error);

    return {
      success: false,
      message: error.message || "Unable to hand over booking items.",
    };
  }
};

// ------------------------------------------
// BUILD SAVED RENTAL RETURN DETAILS
// ------------------------------------------

const buildSavedReturnItems = (inventoryStatus) => {
  return (inventoryStatus?.lines || [])
    .filter((line) => line.mode === "rent")
    .map((line) => {
      const itemType = line.itemType || "costume";

      const id = String(
        itemType === "accessory"
          ? line.accessoryId ?? line.id
          : line.costumeId ?? line.id
      );

      const handedOverQuantity = getNumber(
        line.handedOverQuantity
      );

      const accountedForQuantity = getNumber(
        line.returnedQuantity
      );

      const damagedQuantity = getNumber(
        line.damagedReturnQuantity
      );

      const missingQuantity = getNumber(
        line.missingReturnQuantity
      );

      const goodQuantity = Math.max(
        0,
        accountedForQuantity -
          damagedQuantity -
          missingQuantity
      );

      return {
        itemType,
        id,
        quantity: getNumber(line.quantity),
        handedOverQuantity,
        accountedForQuantity,
        goodQuantity,
        damagedQuantity,
        missingQuantity,

        outstandingQuantity: Math.max(
          0,
          handedOverQuantity - accountedForQuantity
        ),
      };
    });
};

// ------------------------------------------
// RECORD RENTAL RETURNS
// ------------------------------------------

export const recordBookingRentalReturn = async (
  bookingId,
  returnItems
) => {
  try {
    const booking = getBookingById(bookingId);

    if (!booking) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    if (!Array.isArray(returnItems) || returnItems.length === 0) {
      return {
        success: false,
        message: "Add at least one rental return item.",
      };
    }

    const inventoryResult = await recordInventoryRentalReturn(
      bookingId,
      returnItems
    );

    if (!inventoryResult?.success) {
      return {
        success: false,
        message:
          inventoryResult?.message ||
          "Unable to update rental inventory.",
      };
    }

    const inventoryStatus = getBookingInventoryStatus(bookingId);
    const savedReturnItems = buildSavedReturnItems(inventoryStatus);

    const allRentalsReturned =
      inventoryStatus?.status === "returned" ||
      inventoryResult.allRentalsReturned === true;

    const timestamp = new Date().toISOString();

    const updatedBooking = {
      ...booking,

      rentalTracking: {
        ...(booking.rentalTracking || {}),

        status: allRentalsReturned
          ? "returned"
          : "partially_returned",

        returnItems: savedReturnItems,
        lastReturnRecordedAt: timestamp,

        trackingEvents: [
          ...(booking.rentalTracking?.trackingEvents || []),
          {
            status: allRentalsReturned
              ? "returned"
              : "partially_returned",

            title: allRentalsReturned
              ? "All Rental Items Returned"
              : "Partial Rental Return Recorded",

            description:
              "Returned, damaged, and missing quantities have been recorded after inspection.",

            timestamp,
            source: "admin",
          },
        ],
      },

      inventoryTracking: {
        status: inventoryStatus?.status || "handed_over",
      },
    };

    const bookings = getBookings();

    const index = bookings.findIndex(
      (item) => getBookingId(item) === String(bookingId)
    );

    if (index === -1) {
      return {
        success: false,
        message: "Booking not found while saving return details.",
      };
    }

    bookings[index] = updatedBooking;

    if (!saveBookings(bookings)) {
      return {
        success: false,
        message:
          "Inventory was updated, but booking return details could not be saved. Check inventory before retrying.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      allRentalsReturned,
      returnItems: savedReturnItems,
      message: "Rental return recorded successfully.",
    };
  } catch (error) {
    console.error("Error recording rental return:", error);

    return {
      success: false,
      message: error.message || "Unable to record rental return.",
    };
  }
};

// ------------------------------------------
// PAYMENT SETTINGS
// ------------------------------------------

export const updateBookingPaymentSettings = (
  bookingId,
  settings
) => {
  try {
    const bookings = getBookings();

    const index = bookings.findIndex(
      (booking) => getBookingId(booking) === String(bookingId)
    );

    if (index === -1) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const booking = bookings[index];
    const currentPayment = booking.payment || {};
    const amounts = getBookingAmounts(booking);

    let rentalAdvancePercent = getRentalAdvancePercent(booking);
    let rentalAdvanceAmount =
      currentPayment.rentalAdvanceAmount ?? null;

    if (settings?.rentalAdvancePercent !== undefined) {
      const requestedPercent = Number(
        settings.rentalAdvancePercent
      );

      if (
        !Number.isFinite(requestedPercent) ||
        requestedPercent < 0 ||
        requestedPercent > 100
      ) {
        return {
          success: false,
          message:
            "Rental advance percentage must be between 0 and 100.",
        };
      }

      rentalAdvancePercent = requestedPercent;
      rentalAdvanceAmount = null;
    }

    if (settings?.rentalAdvanceAmount !== undefined) {
      const requestedAmount = Number(
        settings.rentalAdvanceAmount
      );

      if (
        !Number.isFinite(requestedAmount) ||
        requestedAmount < 0 ||
        requestedAmount > amounts.rentalSubtotal
      ) {
        return {
          success: false,
          message: `Rental advance amount must be between ₹0 and ₹${amounts.rentalSubtotal}.`,
        };
      }

      rentalAdvanceAmount = requestedAmount;

      rentalAdvancePercent =
        amounts.rentalSubtotal > 0
          ? Math.round(
              (requestedAmount / amounts.rentalSubtotal) * 100
            )
          : 0;
    }

    let purchasePaymentMode = getPurchasePaymentMode(booking);
    let purchaseInstallments = getPurchaseInstallments(booking);

    if (settings?.purchasePaymentMode !== undefined) {
      if (
        !["full", "installments"].includes(
          settings.purchasePaymentMode
        )
      ) {
        return {
          success: false,
          message: "Select a valid purchase payment mode.",
        };
      }

      purchasePaymentMode = settings.purchasePaymentMode;
    }

    if (settings?.purchaseInstallments !== undefined) {
      if (!Array.isArray(settings.purchaseInstallments)) {
        return {
          success: false,
          message: "Purchase instalments must be a list.",
        };
      }

      purchaseInstallments = settings.purchaseInstallments.map(
        (installment, installmentIndex) => {
          const amount = Number(installment?.amount);

          if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !Number.isInteger(amount)
          ) {
            throw new Error(
              `Instalment ${installmentIndex + 1} must have a valid whole-rupee amount.`
            );
          }

          let dueDate = null;

          if (installment?.dueDate) {
            const parsedDate = new Date(installment.dueDate);

            if (Number.isNaN(parsedDate.getTime())) {
              throw new Error(
                `Enter a valid due date for instalment ${installmentIndex + 1}.`
              );
            }

            dueDate = parsedDate.toISOString();
          }

          return {
            id:
              installment.id ||
              `INST${installmentIndex + 1}`,
            label:
              String(installment.label || "").trim() ||
              `Instalment ${installmentIndex + 1}`,
            amount,
            dueDate,
          };
        }
      );
    }

    if (purchasePaymentMode === "installments") {
      if (amounts.purchaseSubtotal <= 0) {
        return {
          success: false,
          message: "This booking does not contain purchase items.",
        };
      }

      if (purchaseInstallments.length < 2) {
        return {
          success: false,
          message:
            "Add at least two instalments for an instalment payment plan.",
        };
      }

      const installmentTotal = purchaseInstallments.reduce(
        (total, installment) =>
          total + getNumber(installment.amount),
        0
      );

      if (installmentTotal !== amounts.purchaseSubtotal) {
        return {
          success: false,
          message: `The instalments must total exactly ₹${amounts.purchaseSubtotal.toLocaleString("en-IN")}. Current total: ₹${installmentTotal.toLocaleString("en-IN")}.`,
        };
      }

      // Do not allow parents to reduce an instalment below
      // the amount already paid toward that specific instalment.
      const currentSummary = getBookingPaymentSummary(booking);

      const currentProgress = new Map(
        currentSummary.purchaseInstallmentProgress.map(
          (item) => [String(item.installmentId), item]
        )
      );

      for (const installment of purchaseInstallments) {
        const previous = currentProgress.get(
          String(installment.id)
        );

        if (
          previous &&
          installment.amount < previous.paid
        ) {
          return {
            success: false,
            message: `${installment.label} cannot be reduced below the ₹${previous.paid.toLocaleString("en-IN")} already paid toward it.`,
          };
        }
      }

      for (const previous of currentSummary.purchaseInstallmentProgress) {
        if (
          previous.paid > 0 &&
          !purchaseInstallments.some(
            (item) =>
              String(item.id) === String(previous.installmentId)
          )
        ) {
          return {
            success: false,
            message: `Cannot remove ${previous.label} because ₹${previous.paid.toLocaleString("en-IN")} has already been paid toward it.`,
          };
        }
      }
    } else {
      purchaseInstallments = [];
    }

    let refundableDeposit = amounts.refundableDeposit;

    if (settings?.refundableDeposit !== undefined) {
      const requestedDeposit = Number(
        settings.refundableDeposit
      );

      if (
        !Number.isFinite(requestedDeposit) ||
        requestedDeposit < 0
      ) {
        return {
          success: false,
          message: "Enter a valid refundable deposit amount.",
        };
      }

      const existingHistory = getPaymentHistory(booking);

      const alreadyCollected = Math.max(
        getNumber(currentPayment.depositCollected),
        existingHistory
          .filter(
            (entry) => entry.type === "deposit_collection"
          )
          .reduce(
            (total, entry) => total + getNumber(entry.amount),
            0
          )
      );

      if (requestedDeposit < alreadyCollected) {
        return {
          success: false,
          message: `The deposit cannot be lower than the ₹${alreadyCollected} already collected.`,
        };
      }

      refundableDeposit = requestedDeposit;
    }

    const rentalAdvanceRequired =
      rentalAdvanceAmount !== null
        ? Math.min(
            amounts.rentalSubtotal,
            Math.max(0, getNumber(rentalAdvanceAmount))
          )
        : Math.min(
            amounts.rentalSubtotal,
            Math.round(
              (amounts.rentalSubtotal * rentalAdvancePercent) / 100
            )
          );

    const purchaseInitialRequired =
      purchasePaymentMode === "installments"
        ? getNumber(purchaseInstallments[0]?.amount)
        : amounts.purchaseSubtotal;

    const initialOrderPaymentRequired =
      purchaseInitialRequired + rentalAdvanceRequired;

    const initialAmountDue =
      initialOrderPaymentRequired +
      refundableDeposit +
      amounts.shipping;

    const updatedBooking = {
      ...booking,

      payment: {
        ...currentPayment,

        refundableDeposit,

        dueDate:
          settings?.dueDate !== undefined
            ? settings.dueDate || null
            : currentPayment.dueDate || null,

        rentalAdvancePercent,
        rentalAdvanceAmount,
        rentalAdvanceRequired,

        purchasePaymentMode,
        purchaseInstallments,

        purchaseAmountRequired: amounts.purchaseSubtotal,
        rentalAmountRequired: amounts.rentalSubtotal,

        initialOrderPaymentRequired,
        initialAmountDue,
      },
    };

    bookings[index] = updatedBooking;

    if (!saveBookings(bookings)) {
      return {
        success: false,
        message: "Unable to save payment settings.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      summary: getBookingPaymentSummary(updatedBooking),
      message: "Payment settings saved successfully.",
    };
  } catch (error) {
    console.error("Payment settings error:", error);

    return {
      success: false,
      message: error.message || "Unable to save payment settings.",
    };
  }
};

// ------------------------------------------
// RECORD PAYMENT TRANSACTIONS
// ------------------------------------------

export const recordBookingPayment = (bookingId, paymentData) => {
  try {
    const bookings = getBookings();

    const index = bookings.findIndex(
      (booking) => getBookingId(booking) === String(bookingId)
    );

    if (index === -1) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const booking = bookings[index];

    if (isBookingCancelled(booking)) {
      return {
        success: false,
        message: "Payments cannot be added to a cancelled booking.",
      };
    }

    const summary = getBookingPaymentSummary(booking);

    const amount = Number(paymentData?.amount);
    const type = paymentData?.type || "order_payment";

    if (!Number.isFinite(amount) || amount <= 0) {
      return {
        success: false,
        message: "Enter a valid amount greater than zero.",
      };
    }

    if (!Number.isInteger(amount)) {
      return {
        success: false,
        message: "Enter the amount as a whole number of rupees.",
      };
    }

    const payment = {
      ...(booking.payment || {}),
      refundableDeposit: summary.refundableDeposit,
      history: [...summary.history],
    };

    const methods = [
      "cash",
      "upi",
      "debit_card",
      "credit_card",
      "netbanking",
      "card",
      "bank_transfer",
      "other",
    ];

    if (!methods.includes(paymentData?.method)) {
      return {
        success: false,
        message: "Select a valid payment method.",
      };
    }

    const method = paymentData.method;
    const timestamp = new Date().toISOString();

    const paymentDate = paymentData?.paymentDate
      ? new Date(paymentData.paymentDate)
      : new Date(timestamp);

    if (Number.isNaN(paymentDate.getTime())) {
      return {
        success: false,
        message: "Enter a valid payment date.",
      };
    }

    if (paymentDate > new Date()) {
      return {
        success: false,
        message: "Payment date cannot be in the future.",
      };
    }

    const reference = String(
      paymentData?.reference || ""
    ).trim();

    const note = String(paymentData?.note || "").trim();

    let historyType = "";
    let description = "";
    let installmentAllocations = [];

    if (type === "purchase_payment") {
      if (!summary.hasPurchaseItems) {
        return {
          success: false,
          message: "This booking has no purchase items.",
        };
      }

      if (amount > summary.purchaseRemaining) {
        return {
          success: false,
          message: `The remaining purchase amount is ₹${summary.purchaseRemaining}.`,
        };
      }

      // Allocate the received amount to the earliest unpaid
      // instalments. A payment can cover part or all of several.
      if (summary.purchasePaymentMode === "installments") {
        try {
          const progressMap = {};

          summary.purchaseInstallmentProgress.forEach(
            (installment) => {
              progressMap[String(installment.installmentId)] = {
                paid: installment.paid,
              };
            }
          );

          installmentAllocations = allocatePurchasePayment(
            amount,
            summary.purchaseInstallments,
            progressMap
          );
        } catch (error) {
          return {
            success: false,
            message: error.message,
          };
        }
      }

      historyType = "purchase_payment";
      description = "Purchase payment received.";
    } else if (
      type === "rental_advance" ||
      type === "advance_payment"
    ) {
      if (!summary.hasRentalItems) {
        return {
          success: false,
          message: "This booking has no rental items.",
        };
      }

      const remainingAdvance = Math.max(
        0,
        summary.rentalAdvanceRequired -
          summary.rentalAdvancePaid
      );

      if (amount > remainingAdvance) {
        return {
          success: false,
          message: `The remaining rental advance to collect is ₹${remainingAdvance}.`,
        };
      }

      historyType = "rental_advance";
      description = "Rental advance payment received.";
    } else if (type === "rental_balance") {
      if (!summary.hasRentalItems) {
        return {
          success: false,
          message: "This booking has no rental items.",
        };
      }

      if (amount > summary.rentalBalanceDue) {
        return {
          success: false,
          message: `The remaining rental balance is ₹${summary.rentalBalanceDue}.`,
        };
      }

      historyType = "rental_balance";
      description = "Remaining rental payment received.";
    } else if (type === "shipping_payment") {
      if (amount > summary.shippingRemaining) {
        return {
          success: false,
          message: `The remaining shipping amount is ₹${summary.shippingRemaining}.`,
        };
      }

      historyType = "shipping_payment";
      description = "Shipping payment received.";
    } else if (type === "order_payment") {
      if (amount > summary.remainingBalance) {
        return {
          success: false,
          message: `The remaining order balance is ₹${summary.remainingBalance}.`,
        };
      }

      historyType = "order_payment";
      description = "Order payment received.";
    } else if (type === "order_refund") {
      if (amount > summary.netPaidAmount) {
        return {
          success: false,
          message: `You can refund up to ₹${summary.netPaidAmount} of the order payment.`,
        };
      }

      historyType = "order_refund";
      description = "Order payment refunded.";
    } else if (type === "deposit_collection") {
      if (amount > summary.depositRemaining) {
        return {
          success: false,
          message: `The remaining deposit to collect is ₹${summary.depositRemaining}.`,
        };
      }

      payment.depositCollected = summary.depositCollected + amount;
      historyType = "deposit_collection";
      description = "Refundable security deposit collected.";
    } else if (type === "deposit_refund") {
      if (amount > summary.depositToRefund) {
        return {
          success: false,
          message: `The refundable deposit available is ₹${summary.depositToRefund}.`,
        };
      }

      payment.depositRefunded = summary.depositRefunded + amount;
      historyType = "deposit_refund";
      description = "Security deposit refunded.";
    } else {
      return {
        success: false,
        message: "Invalid payment transaction type.",
      };
    }

    const historyEntry = {
      id: generatePaymentId(),
      bookingId: getBookingId(booking),

      type: historyType,
      amount,
      method,

      paymentDate: paymentDate.toISOString(),
      recordedAt: timestamp,

      reference,
      note,
      description,
    };

    // Save the instalment allocation with the payment record.
    // This keeps the exact payment-to-instalment relationship.
    if (
      historyType === "purchase_payment" &&
      installmentAllocations.length > 0
    ) {
      historyEntry.installmentAllocations =
        installmentAllocations;
    }

    payment.history.push(historyEntry);

    const updatedBooking = {
      ...booking,
      payment,
    };

    payment.status = getBookingPaymentSummary(
      updatedBooking
    ).status;

    bookings[index] = updatedBooking;

    if (!saveBookings(bookings)) {
      return {
        success: false,
        message: "Unable to save payment transaction.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      summary: getBookingPaymentSummary(updatedBooking),
      message: "Payment transaction recorded successfully.",
    };
  } catch (error) {
    console.error("Record payment error:", error);

    return {
      success: false,
      message: error.message || "Unable to record payment.",
    };
  }
};

// ------------------------------------------
// COD PAYMENT HISTORY HELPER
// ------------------------------------------

const addCODPaymentHistory = (
  booking,
  updatedPayment,
  details,
  timestamp
) => {
  const summary = getBookingPaymentSummary(booking);

  const purchaseRemaining = summary.purchaseRemaining;
  const shippingRemaining = summary.shippingRemaining;

  if (purchaseRemaining + shippingRemaining <= 0) {
    return {
      success: false,
      message: "There is no outstanding COD amount to collect.",
    };
  }

  const method =
    details.method ||
    (updatedPayment.cod?.mode === "local" ? "cash" : "other");

  const allowedMethods = [
    "cash",
    "upi",
    "debit_card",
    "credit_card",
    "netbanking",
    "card",
    "bank_transfer",
    "other",
  ];

  if (!allowedMethods.includes(method)) {
    return {
      success: false,
      message: "Select a valid COD collection method.",
    };
  }

  const paymentDate = details.paymentDate
    ? new Date(details.paymentDate)
    : new Date(timestamp);

  if (Number.isNaN(paymentDate.getTime())) {
    return {
      success: false,
      message: "Enter a valid COD collection date.",
    };
  }

  if (paymentDate > new Date()) {
    return {
      success: false,
      message: "COD collection date cannot be in the future.",
    };
  }

  const history = [...getPaymentHistory(booking)];

  if (purchaseRemaining > 0) {
    const purchaseEntry = {
      id: generatePaymentId(),
      bookingId: getBookingId(booking),
      type: "purchase_payment",
      amount: purchaseRemaining,
      method,
      paymentDate: paymentDate.toISOString(),
      recordedAt: timestamp,
      reference: String(details.reference || "").trim(),
      note: details.note || "COD payment collected.",
      description: "Purchase amount collected through COD.",
    };

    // COD is only allowed for purchase-only bookings.
    // If the booking has an instalment plan, allocate the
    // COD payment across its remaining instalments too.
    if (summary.purchasePaymentMode === "installments") {
      const progressMap = {};

      summary.purchaseInstallmentProgress.forEach(
        (installment) => {
          progressMap[String(installment.installmentId)] = {
            paid: installment.paid,
          };
        }
      );

      purchaseEntry.installmentAllocations =
        allocatePurchasePayment(
          purchaseRemaining,
          summary.purchaseInstallments,
          progressMap
        );
    }

    history.push(purchaseEntry);
  }

  if (shippingRemaining > 0) {
    history.push({
      id: generatePaymentId(),
      bookingId: getBookingId(booking),
      type: "shipping_payment",
      amount: shippingRemaining,
      method,
      paymentDate: paymentDate.toISOString(),
      recordedAt: timestamp,
      reference: String(details.reference || "").trim(),
      note: details.note || "COD payment collected.",
      description: "Shipping amount collected through COD.",
    });
  }

  updatedPayment.history = history;

  return { success: true };
};

// ------------------------------------------
// UPDATE COD STATUS
// ------------------------------------------

export const updateBookingCODStatus = (
  bookingId,
  newStatus,
  details = {}
) => {
  try {
    const bookings = getBookings();

    const index = bookings.findIndex(
      (booking) => getBookingId(booking) === String(bookingId)
    );

    if (index === -1) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const booking = bookings[index];

    if (booking.payment?.checkoutMethod !== "cod") {
      return {
        success: false,
        message: "This booking is not a Cash on Delivery booking.",
      };
    }

    if (!isCODAllowedForBooking(booking)) {
      return {
        success: false,
        message:
          "This booking is not eligible for Cash on Delivery. COD is unavailable for mixed bookings or purchase amounts above ₹15,000.",
      };
    }

    const allowedStatuses = [
      "pending_collection",
      "collected",
      "settled",
    ];

    if (!allowedStatuses.includes(newStatus)) {
      return {
        success: false,
        message: "Invalid COD status.",
      };
    }

    const timestamp = new Date().toISOString();
    const previousCOD = booking.payment.cod || {};
    const mode = previousCOD.mode || "courier";

    if (
      newStatus === "settled" &&
      previousCOD.status !== "collected" &&
      previousCOD.status !== "settled"
    ) {
      return {
        success: false,
        message:
          "COD must be marked as collected before it can be settled.",
      };
    }

    if (
      previousCOD.status === "settled" &&
      newStatus !== "settled"
    ) {
      return {
        success: false,
        message: "A settled COD payment cannot be moved backwards.",
      };
    }

    const updatedPayment = {
      ...(booking.payment || {}),
      cod: {
        ...previousCOD,

        enabled: true,
        status: newStatus,

        courierProvider:
          details.courierProvider ??
          previousCOD.courierProvider ??
          null,

        collectedAt:
          ["collected", "settled"].includes(newStatus)
            ? previousCOD.collectedAt || timestamp
            : null,

        settledAt:
          newStatus === "settled"
            ? previousCOD.settledAt || timestamp
            : previousCOD.settledAt || null,

        note: details.note ?? previousCOD.note ?? "",
      },
    };

    // Local COD: parents receive the cash directly.
    // Record it as received when marked collected.
    if (
      mode === "local" &&
      newStatus === "collected" &&
      previousCOD.status !== "collected" &&
      previousCOD.status !== "settled"
    ) {
      const result = addCODPaymentHistory(
        booking,
        updatedPayment,
        details,
        timestamp
      );

      if (!result.success) return result;
    }

    // Courier COD: record payment only after courier settlement.
    if (
      mode === "courier" &&
      newStatus === "settled" &&
      previousCOD.status !== "settled"
    ) {
      const result = addCODPaymentHistory(
        booking,
        updatedPayment,
        details,
        timestamp
      );

      if (!result.success) return result;
    }

    const updatedBooking = {
      ...booking,
      payment: updatedPayment,
    };

    updatedPayment.status = getBookingPaymentSummary(
      updatedBooking
    ).status;

    bookings[index] = updatedBooking;

    if (!saveBookings(bookings)) {
      return {
        success: false,
        message: "Unable to save COD status.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      summary: getBookingPaymentSummary(updatedBooking),
      message: "COD status updated successfully.",
    };
  } catch (error) {
    console.error("COD status update error:", error);

    return {
      success: false,
      message: error.message || "Unable to update COD status.",
    };
  }
};

// ------------------------------------------
// CANCEL BOOKING
// ------------------------------------------

export const cancelBooking = async (bookingId, reason) => {
  try {
    const bookings = getBookings();

    const bookingIndex = bookings.findIndex(
      (booking) => getBookingId(booking) === String(bookingId)
    );

    if (bookingIndex === -1) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const booking = bookings[bookingIndex];

    const currentStatus =
      booking.deliveryTracking?.status || "order_placed";

    const allowedStatuses = ["order_placed", "confirmed"];

    if (!allowedStatuses.includes(currentStatus)) {
      return {
        success: false,
        message:
          "Cancellation is not allowed after costume preparation starts.",
      };
    }

    if (booking.cancellation?.isCancelled) {
      return {
        success: false,
        message: "This booking is already cancelled.",
      };
    }

    const inventoryStatus = getBookingInventoryStatus(bookingId);

    if (inventoryStatus?.status === "reserved") {
      await releaseBookingReservation(booking);
    }

    const cancellationTime = new Date().toISOString();

    const updatedBooking = {
      ...booking,

      cancellation: {
        isCancelled: true,
        reason,
        cancelledAt: cancellationTime,
      },

      deliveryTracking: {
        ...booking.deliveryTracking,
        status: "cancelled",

        trackingEvents: [
          ...(booking.deliveryTracking?.trackingEvents || []),
          {
            status: "cancelled",
            title: "Booking Cancelled",
            description: `Customer cancelled the booking. Reason: ${reason}`,
            timestamp: cancellationTime,
            source: "customer",
          },
        ],
      },
    };

    bookings[bookingIndex] = updatedBooking;

    const saved = saveBookings(bookings);

    if (!saved) {
      if (inventoryStatus?.status === "reserved") {
        await reserveBookingStock(booking);
      }

      return {
        success: false,
        message: "Unable to save cancellation.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      message: "Your booking has been cancelled successfully.",
    };
  } catch (error) {
    console.error("Error cancelling booking:", error);

    return {
      success: false,
      message:
        error.message ||
        "Something went wrong while cancelling your booking.",
    };
  }
};