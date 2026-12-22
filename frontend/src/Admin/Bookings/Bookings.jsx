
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

import "./Bookings.css";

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

const getBookingMode = (booking) => {
  const items = booking.items || [];

  const modes = items.map((item) =>
    String(item.mode || item.bookingType || "").toLowerCase()
  );

  if (modes.includes("rent") && modes.includes("buy")) return "Mixed";
  if (modes.includes("rent")) return "Rent";
  if (modes.includes("buy")) return "Buy";

  return "Other";
};

const getStatus = (booking) =>
  booking.deliveryTracking?.status || booking.status || "order_placed";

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

  const refreshBookings = (bookingId = null) => {
    const latestBookings = getBookings();

    setBookings(latestBookings);

    if (bookingId) {
      const updatedBooking = latestBookings.find(
        (booking) => getBookingId(booking) === String(bookingId)
      );

      setSelectedBooking(updatedBooking || null);
    }

    return latestBookings;
  };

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

  const handleStatusUpdate = async (booking, newStatus, description) => {
    const bookingId = getBookingId(booking);

    setErrorMessage("");
    setSuccessMessage("");
    setLoadingAction(true);

    try {
      await updateBookingStatus(bookingId, newStatus, description);

      refreshBookings(bookingId);

      setSuccessMessage(
        `Booking status updated to ${statusLabels[newStatus] || newStatus}.`
      );
    } catch (error) {
      setErrorMessage(error.message || "Unable to update booking status.");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleHandover = async (booking) => {
    const bookingId = getBookingId(booking);

    setErrorMessage("");
    setSuccessMessage("");
    setLoadingAction(true);

    try {
      await handoverBookingInventory(bookingId);

      await updateBookingStatus(
        bookingId,
        "handed_over",
        "Costumes handed over to the customer."
      );

      refreshBookings(bookingId);

      setSuccessMessage(
        "Handover completed. Inventory quantities have been updated."
      );
    } catch (error) {
      setErrorMessage(error.message || "Unable to complete handover.");
      refreshBookings(bookingId);
    } finally {
      setLoadingAction(false);
    }
  };

  const getInventoryTransaction = (booking) => {
    return getBookingInventoryStatus(getBookingId(booking));
  };

  const getRentalLines = (booking) => {
    const transaction = getInventoryTransaction(booking);

    return (transaction?.lines || []).filter(
      (line) => line.mode === "rent"
    );
  };

  const getOutstandingRentalLines = (booking) => {
    return getRentalLines(booking).filter(
      (line) =>
        line.handedOverQuantity > line.returnedQuantity
    );
  };

  const openReturnForm = (booking) => {
    const transaction = getInventoryTransaction(booking);

    const initialValues = {};

    (transaction?.lines || [])
      .filter((line) => line.mode === "rent")
      .forEach((line) => {
        const outstanding =
          line.handedOverQuantity - line.returnedQuantity;

        initialValues[line.costumeId] = {
          returnedQuantity: outstanding,
          damagedQuantity: 0,
          missingQuantity: 0,
        };
      });

    setReturnQuantities(initialValues);
  };

  const updateReturnQuantity = (costumeId, field, value) => {
    setReturnQuantities((previous) => ({
      ...previous,
      [costumeId]: {
        ...previous[costumeId],
        [field]: value,
      },
    }));
  };

  const handleRentalReturn = async (booking) => {
    const bookingId = getBookingId(booking);

    setErrorMessage("");
    setSuccessMessage("");

    const returnItems = Object.entries(returnQuantities)
      .map(([costumeId, values]) => ({
        costumeId,
        returnedQuantity: Number(values.returnedQuantity || 0),
        damagedQuantity: Number(values.damagedQuantity || 0),
        missingQuantity: Number(values.missingQuantity || 0),
      }))
      .filter((item) => item.returnedQuantity > 0);

    if (returnItems.length === 0) {
      setErrorMessage("Enter at least one returned quantity.");
      return;
    }

    for (const item of returnItems) {
      if (
        item.damagedQuantity + item.missingQuantity >
        item.returnedQuantity
      ) {
        setErrorMessage(
          "Damaged and missing quantities cannot exceed the returned quantity."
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

      if (result.allRentalsReturned) {
        await updateBookingStatus(
          bookingId,
          "returned",
          "All rental costumes have been returned and recorded."
        );
      }

      refreshBookings(bookingId);

      setSuccessMessage(
        result.allRentalsReturned
          ? "All rental items have been returned successfully."
          : "Partial rental return recorded successfully."
      );

      openReturnForm({
        ...booking,
        bookingId,
      });
    } catch (error) {
      setErrorMessage(error.message || "Unable to record rental return.");
      refreshBookings(bookingId);
    } finally {
      setLoadingAction(false);
    }
  };

  const renderBookingActions = (booking) => {
    const status = getStatus(booking);
    const hasRentalItems = (booking.items || []).some(
      (item) =>
        String(item.mode || item.bookingType || "").toLowerCase() ===
        "rent"
    );

    const outstandingRentals = getOutstandingRentalLines(booking);

    return (
      <div className="booking-actions">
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

        {status === "preparing" && (
          <button
            type="button"
            className="booking-action-btn ready"
            disabled={loadingAction}
            onClick={() =>
              handleStatusUpdate(
                booking,
                "ready_for_handover",
                "Costumes are ready for customer handover."
              )
            }
          >
            <CheckCircle size={16} />
            Mark Ready
          </button>
        )}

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

  const inventoryTransaction = selectedBooking
    ? getInventoryTransaction(selectedBooking)
    : null;

  const selectedRentalLines = selectedBooking
    ? getRentalLines(selectedBooking)
    : [];

  const selectedOutstandingLines = selectedBooking
    ? getOutstandingRentalLines(selectedBooking)
    : [];

  return (
    <div className="bookings-page">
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

      {/* Notifications */}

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

      {/* Summary Cards */}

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

      {/* Search and Filters */}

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
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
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

      {/* Bookings Table */}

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
                    <tr key={getBookingId(booking) || index}>
                      <td className="admin-booking-id">
                        {getBookingId(booking) || "N/A"}
                      </td>

                      <td>
                        <strong>{getCustomerName(booking)}</strong>
                        <small>
                          {booking.customer?.phone ||
                            booking.customer?.mobile ||
                            booking.phone ||
                            "No phone"}
                        </small>
                      </td>

                      <td>
                        <span className={`booking-type ${mode.toLowerCase()}`}>
                          {mode}
                        </span>
                      </td>

                      <td>
                        {formatDate(booking.eventDetails?.eventDate)}
                      </td>

                      <td className="admin-booking-amount">
                        ₹{Number(getAmount(booking)).toLocaleString("en-IN")}
                      </td>

                      <td>
                        <span className={`admin-booking-status ${status}`}>
                          {statusLabels[status] || status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="view-booking-btn"
                          onClick={() => {
                            setSelectedBooking(booking);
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
                  <td colSpan="7" className="empty-bookings">
                    No bookings found. Try changing your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Details Modal */}

      {selectedBooking && (
        <div
          className="booking-modal-overlay"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="booking-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="booking-modal-header">
              <div>
                <h2>Booking Details</h2>
                <p>{getBookingId(selectedBooking) || "Booking"}</p>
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
              <h3>Customer Information</h3>

              <p>
                <strong>Name:</strong> {getCustomerName(selectedBooking)}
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
                {selectedBooking.customer?.email || "Not available"}
              </p>

              <hr />

              <h3>Event Information</h3>

              <p>
                <strong>Event:</strong>{" "}
                {selectedBooking.eventDetails?.eventType || "Not specified"}
              </p>

              <p>
                <strong>Event Date:</strong>{" "}
                {formatDate(selectedBooking.eventDetails?.eventDate)}
              </p>

              <p>
                <strong>Delivery Date:</strong>{" "}
                {formatDate(selectedBooking.eventDetails?.deliveryDate)}
              </p>

              <p>
                <strong>Return Date:</strong>{" "}
                {formatDate(selectedBooking.eventDetails?.returnDate)}
              </p>

              <hr />

              <h3>Costumes Ordered</h3>

              {(selectedBooking.items || []).length > 0 ? (
                selectedBooking.items.map((item, index) => (
                  <div className="booking-item-row" key={index}>
                    <div>
                      <strong>{item.name || item.title || "Costume"}</strong>
                      <p>
                        {item.mode || item.bookingType || "Booking"} ·
                        Quantity: {item.quantity || 1}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p>No costume details available.</p>
              )}

              <hr />

              <h3>Inventory Reservation</h3>

              {inventoryTransaction ? (
                <>
                  <p>
                    <strong>Inventory Status:</strong>{" "}
                    {inventoryTransaction.status}
                  </p>

                  {inventoryTransaction.lines.map((line, index) => (
                    <div className="booking-item-row" key={index}>
                      <strong>{line.costumeId}</strong>
                      <p>
                        {line.mode === "rent" ? "Rental" : "Purchase"} ·
                        Reserved: {line.quantity}
                      </p>
                      {line.mode === "rent" && (
                        <p>
                          Handed over: {line.handedOverQuantity} · Returned:{" "}
                          {line.returnedQuantity}
                        </p>
                      )}
                    </div>
                  ))}
                </>
              ) : (
                <p>
                  No inventory reservation recorded yet. Stock is reserved
                  after booking confirmation.
                </p>
              )}

              <hr />

              <h3>Booking Management</h3>

              <p>
                <strong>Current Status:</strong>{" "}
                {statusLabels[getStatus(selectedBooking)] ||
                  getStatus(selectedBooking)}
              </p>

              {renderBookingActions(selectedBooking)}

              {/* Rental Return Form */}

              {getStatus(selectedBooking) === "handed_over" &&
                selectedRentalLines.length > 0 &&
                selectedOutstandingLines.length > 0 && (
                  <div className="rental-return-panel">
                    <h3>
                      <RotateCcw size={18} />
                      Record Rental Return
                    </h3>

                    <p className="rental-return-help">
                      Enter the quantities physically received. Good pieces
                      will become available stock; damaged and missing pieces
                      will be recorded separately.
                    </p>

                    {selectedOutstandingLines.map((line) => {
                      const outstanding =
                        line.handedOverQuantity - line.returnedQuantity;

                      const values = returnQuantities[line.costumeId] || {
                        returnedQuantity: outstanding,
                        damagedQuantity: 0,
                        missingQuantity: 0,
                      };

                      return (
                        <div
                          className="rental-return-item"
                          key={line.costumeId}
                        >
                          <strong>Costume ID: {line.costumeId}</strong>

                          <p>Outstanding quantity: {outstanding}</p>

                          <div className="rental-return-fields">
                            <label>
                              Returned
                              <input
                                type="number"
                                min="0"
                                max={outstanding}
                                value={values.returnedQuantity}
                                onChange={(e) =>
                                  updateReturnQuantity(
                                    line.costumeId,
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
                                value={values.damagedQuantity}
                                onChange={(e) =>
                                  updateReturnQuantity(
                                    line.costumeId,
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
                                value={values.missingQuantity}
                                onChange={(e) =>
                                  updateReturnQuantity(
                                    line.costumeId,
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
                      onClick={() => handleRentalReturn(selectedBooking)}
                    >
                      <RotateCcw size={16} />
                      {loadingAction ? "Saving..." : "Save Return Details"}
                    </button>
                  </div>
                )}

              <hr />

              <h3>Payment Summary</h3>

              <p>
                <strong>Total Amount:</strong>{" "}
                ₹{Number(getAmount(selectedBooking)).toLocaleString("en-IN")}
              </p>

              <p>
                <strong>Payment Status:</strong>{" "}
                {selectedBooking.payment?.status || "Not available"}
              </p>

              <p>
                <strong>Advance Amount:</strong>{" "}
                ₹
                {Number(
                  selectedBooking.payment?.advanceAmount || 0
                ).toLocaleString("en-IN")}
              </p>

              <p>
                <strong>Paid Amount:</strong>{" "}
                ₹
                {Number(
                  selectedBooking.payment?.paidAmount || 0
                ).toLocaleString("en-IN")}
              </p>

              <hr />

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

              {/* Cancellation Information */}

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
                      {getCancellationDetails(selectedBooking).reason}
                    </p>

                    <p>
                      <strong>Cancelled On:</strong>{" "}
                      {formatDateTime(
                        getCancellationDetails(selectedBooking).cancelledAt
                      )}
                    </p>

                    <p className="booking-cancellation-note">
                      This booking was cancelled. Review its payment and
                      refundable deposit separately.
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
