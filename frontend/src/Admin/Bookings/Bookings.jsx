
import React, { useMemo, useState } from "react";
import {
  Search,
  Eye,
  X,
  CalendarDays,
  Package,
  ClipboardList,
  Ban,
  CheckCircle,
  Clock,
  Truck,
  RotateCcw,
  RefreshCw,
} from "lucide-react";

import {
  getBookings,
  updateBookingStatus,
  handoverBookingInventory,
  recordBookingRentalReturn,
} from "../../services/bookingService";

import { getBookingInventoryStatus } from "../../services/inventoryService";
import PaymentManagement from "./PaymentManagement";
import "./Bookings.css";

/* --------------------------------
   GENERAL HELPERS
--------------------------------- */

const formatDate = (date) => {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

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

const getBookingId = (booking) =>
  String(booking.bookingId || booking.id || "");

const getCustomerName = (booking) =>
  booking.customer?.fullName ||
  booking.customer?.name ||
  booking.customerName ||
  "Customer";

const getItemType = (item) => item?.itemType || "costume";

const getLineId = (line) => {
  const itemType = line.itemType || "costume";

  return String(
    itemType === "accessory"
      ? line.accessoryId ?? line.id
      : line.costumeId ?? line.id
  );
};

const getLineKey = (line) =>
  `${line.itemType || "costume"}:${getLineId(line)}`;

const getBookingMode = (booking) => {
  const items = booking.items || [];

  const modes = items.map((item) =>
    String(item.mode || item.bookingType || "").toLowerCase()
  );

  if (modes.includes("rent") && modes.includes("buy")) {
    return "Mixed";
  }

  if (modes.includes("rent")) return "Rent";
  if (modes.includes("buy")) return "Buy";

  return "Other";
};

const getStatus = (booking) =>
  booking.deliveryTracking?.status ||
  booking.status ||
  "order_placed";

const statusLabels = {
  order_placed: "New Request",
  confirmed: "Confirmed",
  preparing: "Preparing",
  packed: "Packed",
  ready_for_handover: "Ready for Handover",
  handed_over: "Handed Over",
  returned: "Returned",
  partially_returned: "Partially Returned",
  dispatched: "Dispatched",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const getCancellationDetails = (booking) => ({
  reason:
    booking.cancellation?.reason ||
    booking.cancellationReason ||
    "No reason provided",

  cancelledAt:
    booking.cancellation?.cancelledAt ||
    booking.cancelledAt ||
    null,
});

const getAmount = (booking) =>
  booking.totals?.grandTotal ??
  booking.totals?.total ??
  booking.totalAmount ??
  0;

const getItemMode = (item) =>
  String(item.mode || item.bookingType || "rent").toLowerCase();

const getItemName = (item) =>
  item.name || item.title || "Item";

const getIncludedAccessoryNames = (item) => {
  const accessories = item.includedAccessories || [];

  return accessories.map((accessory) => {
    if (typeof accessory === "string") return accessory;

    return accessory.name || accessory.title || "Accessory";
  });
};

const getQuantity = (value) => {
  const quantity = Number(value ?? 0);

  return Number.isFinite(quantity) ? quantity : 0;
};

/* --------------------------------
   BOOKINGS COMPONENT
--------------------------------- */

function Bookings() {
  const [bookings, setBookings] = useState(() => getBookings());

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedBooking, setSelectedBooking] = useState(null);

  const [loadingAction, setLoadingAction] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [returnQuantities, setReturnQuantities] = useState({});

  /* --------------------------------
     REFRESH BOOKINGS
  --------------------------------- */

  const refreshBookings = (bookingId = null) => {
    const latestBookings = getBookings();

    setBookings(latestBookings);

    if (bookingId) {
      const updatedBooking = latestBookings.find(
        (booking) =>
          getBookingId(booking) === String(bookingId)
      );

      setSelectedBooking(updatedBooking || null);
    }

    return latestBookings;
  };

  /* --------------------------------
     FILTER BOOKINGS
  --------------------------------- */

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const bookingId = getBookingId(booking);
      const customerName = getCustomerName(booking);

      const matchesSearch =
        bookingId.toLowerCase().includes(search.toLowerCase()) ||
        customerName.toLowerCase().includes(search.toLowerCase());

      const mode = getBookingMode(booking);

      const matchesType =
        typeFilter === "All" ||
        (typeFilter === "Rent" &&
          (mode === "Rent" || mode === "Mixed")) ||
        (typeFilter === "Buy" &&
          (mode === "Buy" || mode === "Mixed"));

      const status = getStatus(booking);

      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [bookings, search, typeFilter, statusFilter]);

  const pendingCount = bookings.filter(
    (booking) => getStatus(booking) === "order_placed"
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => getStatus(booking) === "cancelled"
  ).length;

  const confirmedCount = bookings.filter(
    (booking) => getStatus(booking) === "confirmed"
  ).length;

  /* --------------------------------
     UPDATE BOOKING STATUS
  --------------------------------- */

  const handleStatusUpdate = async (
    booking,
    newStatus,
    description
  ) => {
    const bookingId = getBookingId(booking);

    setErrorMessage("");
    setSuccessMessage("");
    setLoadingAction(true);

    try {
      const result = await updateBookingStatus(
        bookingId,
        newStatus,
        description
      );

      if (!result?.success) {
        throw new Error(
          result?.message ||
            "Unable to update booking status."
        );
      }

      refreshBookings(bookingId);

      setSuccessMessage(
        `Booking status updated to ${
          statusLabels[newStatus] || newStatus
        }.`
      );
    } catch (error) {
      setErrorMessage(
        error.message || "Unable to update booking status."
      );
    } finally {
      setLoadingAction(false);
    }
  };

  /* --------------------------------
     HANDOVER
  --------------------------------- */

  const handleHandover = async (booking) => {
    const bookingId = getBookingId(booking);

    setErrorMessage("");
    setSuccessMessage("");
    setLoadingAction(true);

    try {
      const handoverResult =
        await handoverBookingInventory(bookingId);

      if (!handoverResult?.success) {
        throw new Error(
          handoverResult?.message ||
            "Unable to complete handover."
        );
      }

      const statusResult = await updateBookingStatus(
        bookingId,
        "handed_over",
        "Costumes and accessories handed over to the customer."
      );

      if (!statusResult?.success) {
        throw new Error(
          statusResult?.message ||
            "Unable to update handover status."
        );
      }

      refreshBookings(bookingId);

      setSuccessMessage(
        "Handover completed. Costume and accessory inventory quantities have been updated."
      );
    } catch (error) {
      setErrorMessage(
        error.message || "Unable to complete handover."
      );

      refreshBookings(bookingId);
    } finally {
      setLoadingAction(false);
    }
  };

  /* --------------------------------
     INVENTORY TRANSACTION HELPERS
  --------------------------------- */

  const getInventoryTransaction = (booking) =>
    getBookingInventoryStatus(getBookingId(booking));

  const getRentalLines = (booking) => {
    const transaction = getInventoryTransaction(booking);

    return (transaction?.lines || [])
      .map((line) => ({
        ...line,
        itemType: line.itemType || "costume",
      }))
      .filter((line) => line.mode === "rent");
  };

  const getOutstandingRentalLines = (booking) => {
    return getRentalLines(booking).filter(
      (line) =>
        getQuantity(line.handedOverQuantity) >
        getQuantity(line.returnedQuantity)
    );
  };

  /* --------------------------------
     RETURN FORM
  --------------------------------- */

  const openReturnForm = (booking) => {
    const transaction = getInventoryTransaction(booking);
    const initialValues = {};

    (transaction?.lines || [])
      .map((line) => ({
        ...line,
        itemType: line.itemType || "costume",
      }))
      .filter((line) => line.mode === "rent")
      .forEach((line) => {
        const outstanding =
          getQuantity(line.handedOverQuantity) -
          getQuantity(line.returnedQuantity);

        const key = getLineKey(line);

        initialValues[key] = {
          itemType: line.itemType,
          id: getLineId(line),
          returnedQuantity: Math.max(0, outstanding),
          damagedQuantity: 0,
          missingQuantity: 0,
        };
      });

    setReturnQuantities(initialValues);
  };

  const updateReturnQuantity = (key, field, value) => {
    setReturnQuantities((previous) => ({
      ...previous,
      [key]: {
        itemType: previous[key]?.itemType || "costume",
        id: previous[key]?.id || "",
        returnedQuantity:
          previous[key]?.returnedQuantity ?? 0,
        damagedQuantity:
          previous[key]?.damagedQuantity ?? 0,
        missingQuantity:
          previous[key]?.missingQuantity ?? 0,
        ...previous[key],
        [field]: value,
      },
    }));
  };

  /* --------------------------------
     GET RETURN ITEM NAME
  --------------------------------- */

  const getReturnItemLabel = (line) => {
    const itemType = line.itemType || "costume";
    const id = getLineId(line);

    const bookingItems = selectedBooking?.items || [];

    const directItem = bookingItems.find(
      (item) =>
        getItemType(item) === itemType &&
        String(
          item.id ?? item.costumeId ?? item.accessoryId
        ) === id
    );

    if (directItem) {
      return {
        name: getItemName(directItem),
        type:
          itemType === "accessory"
            ? "Accessory"
            : "Costume",
        id,
      };
    }

    if (itemType === "accessory") {
      for (const bookingItem of bookingItems) {
        const includedAccessories =
          bookingItem.includedAccessories || [];

        const matchingAccessory = includedAccessories.find(
          (accessory) =>
            typeof accessory !== "string" &&
            String(
              accessory.id ??
                accessory.accessoryId ??
                accessory._id ??
                ""
            ) === id
        );

        if (matchingAccessory) {
          return {
            name:
              matchingAccessory.name ||
              matchingAccessory.title ||
              "Accessory",
            type: "Accessory",
            id,
          };
        }
      }
    }

    return {
      name:
        itemType === "accessory" ? "Accessory" : "Costume",
      type:
        itemType === "accessory" ? "Accessory" : "Costume",
      id,
    };
  };

  /* --------------------------------
     SAVE RENTAL RETURN
  --------------------------------- */

  const handleRentalReturn = async (booking) => {
    const bookingId = getBookingId(booking);

    setErrorMessage("");
    setSuccessMessage("");

    const returnItems = Object.values(returnQuantities)
      .map((values) => ({
        itemType: values.itemType || "costume",

        ...(values.itemType === "accessory"
          ? { accessoryId: values.id }
          : { costumeId: values.id }),

        returnedQuantity: Number(
          values.returnedQuantity || 0
        ),

        damagedQuantity: Number(
          values.damagedQuantity || 0
        ),

        missingQuantity: Number(
          values.missingQuantity || 0
        ),
      }))
      .filter((item) => item.returnedQuantity > 0);

    if (returnItems.length === 0) {
      setErrorMessage(
        "Enter at least one accounted-for quantity before saving."
      );
      return;
    }

    for (const item of returnItems) {
      if (
        !Number.isInteger(item.returnedQuantity) ||
        !Number.isInteger(item.damagedQuantity) ||
        !Number.isInteger(item.missingQuantity) ||
        item.returnedQuantity < 0 ||
        item.damagedQuantity < 0 ||
        item.missingQuantity < 0 ||
        item.damagedQuantity + item.missingQuantity >
          item.returnedQuantity
      ) {
        setErrorMessage(
          "Enter valid whole numbers. Damaged and missing quantities cannot exceed the accounted-for quantity."
        );
        return;
      }
    }

    setLoadingAction(true);

    try {
      const result = await recordBookingRentalReturn(
        bookingId,
        returnItems
      );

      if (!result?.success) {
        throw new Error(
          result?.message ||
            "Unable to save rental return details."
        );
      }

      const updatedTransaction =
        getBookingInventoryStatus(bookingId);

      if (!updatedTransaction) {
        throw new Error(
          "Return was submitted, but the updated inventory transaction could not be found."
        );
      }

      const rentalStatus = updatedTransaction.status;

      if (rentalStatus === "returned") {
        const statusResult = await updateBookingStatus(
          bookingId,
          "returned",
          "All rental costumes and accessories have been returned and recorded."
        );

        if (!statusResult?.success) {
          throw new Error(
            statusResult?.message ||
              "Return was saved, but booking status could not be updated."
          );
        }
      }

      const latestBookings = refreshBookings(bookingId);

      const latestBooking = latestBookings.find(
        (item) => getBookingId(item) === bookingId
      );

      if (latestBooking && rentalStatus !== "returned") {
        openReturnForm(latestBooking);
      }

      setSuccessMessage(
        rentalStatus === "returned"
          ? "All rental items have been accounted for successfully. Inventory has been updated."
          : "Partial rental return recorded successfully. Inventory has been updated."
      );
    } catch (error) {
      console.error("Rental return error:", error);

      setErrorMessage(
        error.message || "Unable to record rental return."
      );

      refreshBookings(bookingId);
    } finally {
      setLoadingAction(false);
    }
  };

  /* --------------------------------
     BOOKING ACTIONS
  --------------------------------- */

  const renderBookingActions = (booking) => {
    const status = getStatus(booking);

    const hasRentalItems = (booking.items || []).some(
      (item) => getItemMode(item) === "rent"
    );

    const outstandingRentals =
      getOutstandingRentalLines(booking);

    return (
      <div className="booking-actions">

        {/* NEW REQUEST → CONFIRMED */}

        {status === "order_placed" && (
          <button
            type="button"
            className="booking-action-btn confirm"
            disabled={loadingAction}
            onClick={() =>
              handleStatusUpdate(
                booking,
                "confirmed",
                "Booking confirmed. Inventory stock reserved."
              )
            }
          >
            <CheckCircle size={16} />
            Confirm Booking
          </button>
        )}

        {/* CONFIRMED → PREPARING */}

        {status === "confirmed" && (
          <button
            type="button"
            className="booking-action-btn prepare"
            disabled={loadingAction}
            onClick={() =>
              handleStatusUpdate(
                booking,
                "preparing",
                "Preparation of costumes started."
              )
            }
          >
            <Package size={16} />
            Start Preparation
          </button>
        )}

        {/* PREPARING → PACKED */}

        {status === "preparing" && (
          <button
            type="button"
            className="booking-action-btn prepare"
            disabled={loadingAction}
            onClick={() =>
              handleStatusUpdate(
                booking,
                "packed",
                "Costumes and accessories have been packed."
              )
            }
          >
            <Package size={16} />
            Mark Packed
          </button>
        )}

        {/* PACKED → READY FOR HANDOVER */}

        {status === "packed" && (
          <button
            type="button"
            className="booking-action-btn ready"
            disabled={loadingAction}
            onClick={() =>
              handleStatusUpdate(
                booking,
                "ready_for_handover",
                "Booking is ready for customer handover."
              )
            }
          >
            <CheckCircle size={16} />
            Mark Ready for Handover
          </button>
        )}

        {/* READY → HANDED OVER */}

        {status === "ready_for_handover" && (
          <button
            type="button"
            className="booking-action-btn handover"
            disabled={loadingAction}
            onClick={() => handleHandover(booking)}
          >
            <Truck size={16} />
            Record Handover
          </button>
        )}

        {/* HANDED OVER → RETURN */}

        {status === "handed_over" && hasRentalItems && (
          <>
            {outstandingRentals.length > 0 ? (
              <button
                type="button"
                className="booking-action-btn return"
                disabled={loadingAction}
                onClick={() => {
                  openReturnForm(booking);
                  setSelectedBooking(booking);
                  setSuccessMessage("");
                  setErrorMessage("");
                }}
              >
                <RotateCcw size={16} />
                Record Return
              </button>
            ) : (
              <span className="booking-action-complete">
                All rental items returned
              </span>
            )}
          </>
        )}

        {status === "returned" && (
          <span className="booking-action-complete">
            <CheckCircle size={15} />
            Return Completed
          </span>
        )}

        {status === "cancelled" && (
          <span className="booking-action-cancelled">
            <Ban size={15} />
            Booking Cancelled
          </span>
        )}
      </div>
    );
  };

  /* --------------------------------
     SELECTED BOOKING DATA
  --------------------------------- */

  const inventoryTransaction = selectedBooking
    ? getInventoryTransaction(selectedBooking)
    : null;

  const selectedRentalLines = selectedBooking
    ? getRentalLines(selectedBooking)
    : [];

  const selectedOutstandingLines = selectedBooking
    ? getOutstandingRentalLines(selectedBooking)
    : [];

  /* --------------------------------
     UI
  --------------------------------- */

  return (
    <div className="bookings-page">

      {/* PAGE HEADING */}

      <div className="bookings-heading">
        <div>
          <h1>Bookings Management</h1>
          <p>View and manage all customer bookings.</p>
        </div>

        <div className="booking-date-label">
          <CalendarDays size={18} />
          <span>{formatDate(new Date())}</span>
        </div>
      </div>

      {/* NOTIFICATIONS */}

      {errorMessage && (
        <div className="booking-notification error">
          <Ban size={17} />
          {errorMessage}

          <button
            type="button"
            onClick={() => setErrorMessage("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="booking-notification success">
          <CheckCircle size={17} />
          {successMessage}

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="booking-summary-grid">

        <div className="booking-summary-card">
          <div className="booking-summary-icon total">
            <ClipboardList size={23} />
          </div>

          <div>
            <p>Total Bookings</p>
            <h2>{bookings.length}</h2>
          </div>
        </div>

        <div className="booking-summary-card">
          <div className="booking-summary-icon pending">
            <CalendarDays size={23} />
          </div>

          <div>
            <p>New Requests</p>
            <h2>{pendingCount}</h2>
          </div>
        </div>

        <div className="booking-summary-card">
          <div className="booking-summary-icon items">
            <Clock size={23} />
          </div>

          <div>
            <p>Confirmed Bookings</p>
            <h2>{confirmedCount}</h2>
          </div>
        </div>

        <div className="booking-summary-card">
          <div className="booking-summary-icon cancelled">
            <Ban size={23} />
          </div>

          <div>
            <p>Cancelled Bookings</p>
            <h2>{cancelledCount}</h2>
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTERS */}

      <div className="bookings-toolbar">

        <div className="booking-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search booking ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="All">All Types</option>
          <option value="Rent">Rent</option>
          <option value="Buy">Buy</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>

          {Object.entries(statusLabels).map(
            ([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            )
          )}
        </select>

        <button
          type="button"
          className="booking-refresh-btn"
          onClick={() => refreshBookings()}
          title="Refresh bookings"
        >
          <RefreshCw size={17} />
        </button>

      </div>

      {/* BOOKINGS TABLE */}

      <div className="bookings-table-card">

        <div className="bookings-table-heading">
          <div>
            <h2>All Bookings</h2>
            <p>Customer booking records</p>
          </div>
        </div>

        <div className="bookings-table-scroll">
          <table className="bookings-table">

            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Booking Type</th>
                <th>Event Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.length > 0 ? (
                filteredBookings.map((booking, index) => {
                  const status = getStatus(booking);
                  const mode = getBookingMode(booking);

                  return (
                    <tr
                      key={getBookingId(booking) || index}
                    >
                      <td className="admin-booking-id">
                        {getBookingId(booking) || "N/A"}
                      </td>

                      <td>
                        <strong>
                          {getCustomerName(booking)}
                        </strong>

                        <small>
                          {booking.customer?.phone ||
                            booking.customer?.mobile ||
                            booking.phone ||
                            "No phone"}
                        </small>
                      </td>

                      <td>
                        <span
                          className={`booking-type ${mode.toLowerCase()}`}
                        >
                          {mode}
                        </span>
                      </td>

                      <td>
                        {formatDate(
                          booking.eventDetails?.eventDate
                        )}
                      </td>

                      <td className="admin-booking-amount">
                        ₹
                        {Number(getAmount(booking)).toLocaleString(
                          "en-IN"
                        )}
                      </td>

                      <td>
                        <span
                          className={`admin-booking-status ${status}`}
                        >
                          {statusLabels[status] || status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="view-booking-btn"
                          onClick={() => {
                            setSelectedBooking(booking);
                            setReturnQuantities({});
                            setErrorMessage("");
                            setSuccessMessage("");
                          }}
                          type="button"
                        >
                          <Eye size={16} />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan="7"
                    className="empty-bookings"
                  >
                    No bookings found. Try changing your
                    search or filters.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>
      </div>

      {/* BOOKING DETAILS MODAL */}

      {selectedBooking && (
        <div
          className="booking-modal-overlay"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="booking-details-modal"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="booking-modal-header">
              <div>
                <h2>Booking Details</h2>
                <p>{getBookingId(selectedBooking)}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
              >
                <X size={22} />
              </button>
            </div>

            <div className="booking-modal-content">

              {/* CUSTOMER */}

              <h3>Customer Information</h3>

              <p>
                <strong>Name:</strong>{" "}
                {getCustomerName(selectedBooking)}
              </p>

              <p>
                <strong>Phone:</strong>{" "}
                {selectedBooking.customer?.phone ||
                  selectedBooking.customer?.mobile ||
                  selectedBooking.phone ||
                  "Not available"}
              </p>

              <p>
                <strong>Email:</strong>{" "}
                {selectedBooking.customer?.email ||
                  "Not available"}
              </p>

              <hr />

              {/* EVENT */}

              <h3>Event Information</h3>

              <p>
                <strong>Event:</strong>{" "}
                {selectedBooking.eventDetails?.eventType ||
                  "Not specified"}
              </p>

              <p>
                <strong>Event Date:</strong>{" "}
                {formatDate(
                  selectedBooking.eventDetails?.eventDate
                )}
              </p>

              <p>
                <strong>Delivery Date:</strong>{" "}
                {formatDate(
                  selectedBooking.eventDetails?.deliveryDate
                )}
              </p>

              <p>
                <strong>Return Date:</strong>{" "}
                {formatDate(
                  selectedBooking.eventDetails?.returnDate
                )}
              </p>

              <hr />

              {/* ORDER ITEMS */}

              <h3>Items Ordered</h3>

              {(selectedBooking.items || []).length > 0 ? (
                selectedBooking.items.map((item, index) => {
                  const itemType = getItemType(item);

                  const comboAccessories =
                    getIncludedAccessoryNames(item);

                  return (
                    <div
                      className="booking-item-row"
                      key={index}
                    >
                      <div>
                        <strong>{getItemName(item)}</strong>

                        <p>
                          {itemType === "accessory"
                            ? "Accessory"
                            : "Costume"}{" "}
                          · {getItemMode(item)} · Quantity:{" "}
                          {item.quantity || 1}
                        </p>

                        {item.isCombo && (
                          <p>
                            <strong>Combo:</strong>{" "}
                            {item.comboName ||
                              "Selected Combo"}
                          </p>
                        )}

                        {comboAccessories.length > 0 && (
                          <p>
                            <strong>
                              Included accessories:
                            </strong>{" "}
                            {comboAccessories.join(", ")}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p>No item details available.</p>
              )}

              <hr />

              {/* INVENTORY RESERVATION AND RETURN */}

              <h3>
                Inventory Reservation & Return Details
              </h3>

              {inventoryTransaction ? (
                <>
                  <p>
                    <strong>Inventory Status:</strong>{" "}
                    {inventoryTransaction.status}
                  </p>

                  {(inventoryTransaction.lines || []).map(
                    (line, index) => {
                      const itemType =
                        line.itemType || "costume";

                      const id = getLineId(line);

                      const handedOver = getQuantity(
                        line.handedOverQuantity
                      );

                      const accountedFor = getQuantity(
                        line.returnedQuantity
                      );

                      const damaged = getQuantity(
                        line.damagedReturnQuantity
                      );

                      const missing = getQuantity(
                        line.missingReturnQuantity
                      );

                      const good = Math.max(
                        0,
                        accountedFor - damaged - missing
                      );

                      return (
                        <div
                          className="booking-item-row"
                          key={index}
                        >
                          <strong>
                            {itemType === "accessory"
                              ? "Accessory"
                              : "Costume"}{" "}
                            ID: {id}
                          </strong>

                          <p>
                            {line.mode === "rent"
                              ? "Rental"
                              : "Purchase"}{" "}
                            · Quantity: {line.quantity}
                          </p>

                          {line.mode === "rent" && (
                            <>
                              <p>
                                <strong>Handed over:</strong>{" "}
                                {handedOver}
                              </p>

                              <p>
                                <strong>Accounted for:</strong>{" "}
                                {accountedFor}
                              </p>

                              <p>
                                <strong>Good condition:</strong>{" "}
                                {good}
                              </p>

                              <p>
                                <strong>Damaged:</strong>{" "}
                                {damaged}
                              </p>

                              <p>
                                <strong>Missing:</strong>{" "}
                                {missing}
                              </p>

                              <p>
                                <strong>Outstanding:</strong>{" "}
                                {Math.max(
                                  0,
                                  handedOver - accountedFor
                                )}
                              </p>
                            </>
                          )}
                        </div>
                      );
                    }
                  )}
                </>
              ) : (
                <p>
                  No inventory reservation recorded yet.
                  Stock is reserved after booking confirmation.
                </p>
              )}

              <hr />

              {/* BOOKING MANAGEMENT */}

              <h3>Booking Management</h3>

              <p>
                <strong>Current Status:</strong>{" "}
                {statusLabels[getStatus(selectedBooking)] ||
                  getStatus(selectedBooking)}
              </p>

              <p className="payment-section-help">
                Payment is not required to start preparation
                or packing. The full outstanding order amount
                and refundable deposit must be collected before
                dispatch or physical handover, except for an
                eligible purchase-only COD booking.
              </p>

              {renderBookingActions(selectedBooking)}

              {/* RENTAL RETURN FORM */}

              {getStatus(selectedBooking) === "handed_over" &&
                selectedRentalLines.length > 0 &&
                selectedOutstandingLines.length > 0 && (
                  <div className="rental-return-panel">

                    <h3>
                      <RotateCcw size={18} />
                      Record Rental Return
                    </h3>

                    <p className="rental-return-help">
                      Enter the quantity being accounted for.
                      Classify damaged and missing pieces
                      separately. Good returned pieces will
                      become available stock.
                    </p>

                    {selectedOutstandingLines.map((line) => {
                      const outstanding =
                        getQuantity(line.handedOverQuantity) -
                        getQuantity(line.returnedQuantity);

                      const key = getLineKey(line);

                      const label =
                        getReturnItemLabel(line);

                      const values = returnQuantities[key] || {
                        itemType: line.itemType || "costume",
                        id: getLineId(line),
                        returnedQuantity: outstanding,
                        damagedQuantity: 0,
                        missingQuantity: 0,
                      };

                      return (
                        <div
                          className="rental-return-item"
                          key={key}
                        >
                          <strong>
                            {label.type}: {label.name}
                          </strong>

                          <p>ID: {label.id}</p>

                          <p>
                            Outstanding quantity: {outstanding}
                          </p>

                          <div className="rental-return-fields">

                            <label>
                              Accounted For

                              <input
                                type="number"
                                min="0"
                                max={outstanding}
                                step="1"
                                value={
                                  values.returnedQuantity ?? 0
                                }
                                onChange={(e) =>
                                  updateReturnQuantity(
                                    key,
                                    "returnedQuantity",
                                    e.target.value
                                  )
                                }
                              />
                            </label>

                            <label>
                              Damaged

                              <input
                                type="number"
                                min="0"
                                max={outstanding}
                                step="1"
                                value={
                                  values.damagedQuantity ?? 0
                                }
                                onChange={(e) =>
                                  updateReturnQuantity(
                                    key,
                                    "damagedQuantity",
                                    e.target.value
                                  )
                                }
                              />
                            </label>

                            <label>
                              Missing

                              <input
                                type="number"
                                min="0"
                                max={outstanding}
                                step="1"
                                value={
                                  values.missingQuantity ?? 0
                                }
                                onChange={(e) =>
                                  updateReturnQuantity(
                                    key,
                                    "missingQuantity",
                                    e.target.value
                                  )
                                }
                              />
                            </label>

                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      className="booking-action-btn return submit-return-btn"
                      disabled={loadingAction}
                      onClick={() =>
                        handleRentalReturn(selectedBooking)
                      }
                    >
                      <RotateCcw size={16} />

                      {loadingAction
                        ? "Saving..."
                        : "Save Return Details"}
                    </button>

                  </div>
                )}

              <hr />

              {/* PAYMENT MANAGEMENT */}

              <h3>Payment & Balance Management</h3>

              <PaymentManagement
                booking={selectedBooking}
                onUpdated={(bookingId) =>
                  refreshBookings(bookingId)
                }
              />

              <hr />

              {/* DELIVERY ADDRESS */}

              <h3>Delivery Address</h3>

              <p>
                {[
                  selectedBooking.deliveryAddress?.address,
                  selectedBooking.deliveryAddress?.landmark,
                  selectedBooking.deliveryAddress?.city,
                  selectedBooking.deliveryAddress?.state,
                  selectedBooking.deliveryAddress?.pincode,
                ]
                  .filter(Boolean)
                  .join(", ") || "Address not available"}
              </p>

              {/* CANCELLATION */}

              {getStatus(selectedBooking) === "cancelled" && (
                <>
                  <hr />

                  <div className="booking-cancellation-details">

                    <h3>
                      <Ban size={18} />
                      Cancellation Information
                    </h3>

                    <p>
                      <strong>Status:</strong>{" "}
                      <span className="admin-booking-status cancelled">
                        Cancelled
                      </span>
                    </p>

                    <p>
                      <strong>Cancellation Reason:</strong>{" "}
                      {getCancellationDetails(
                        selectedBooking
                      ).reason}
                    </p>

                    <p>
                      <strong>Cancelled On:</strong>{" "}
                      {formatDateTime(
                        getCancellationDetails(
                          selectedBooking
                        ).cancelledAt
                      )}
                    </p>

                    <p className="booking-cancellation-note">
                      This booking was cancelled. Review its
                      payment and refundable deposit separately.
                    </p>

                  </div>
                </>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Bookings;
