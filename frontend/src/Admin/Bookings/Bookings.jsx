
import React, { useMemo, useState } from "react";
import { Search, Eye, X, CalendarDays, Package, ClipboardList } from "lucide-react";
import { getBookings } from "../../services/bookingService";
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
  dispatched: "Dispatched",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function Bookings() {
  const [bookings] = useState(() => getBookings());
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedBooking, setSelectedBooking] = useState(null);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const bookingId = String(booking.bookingId || booking.id || "");
      const customerName = getCustomerName(booking);

      const matchesSearch =
        bookingId.toLowerCase().includes(search.toLowerCase()) ||
        customerName.toLowerCase().includes(search.toLowerCase());

      const mode = getBookingMode(booking);
      const matchesType =
        typeFilter === "All" ||
        (typeFilter === "Rent" && (mode === "Rent" || mode === "Mixed")) ||
        (typeFilter === "Buy" && (mode === "Buy" || mode === "Mixed"));

      const status = getStatus(booking);
      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [bookings, search, typeFilter, statusFilter]);

  const pendingCount = bookings.filter(
    (booking) => getStatus(booking) === "order_placed"
  ).length;

  const getAmount = (booking) =>
    booking.totals?.grandTotal ??
    booking.totals?.total ??
    booking.totalAmount ??
    0;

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
            <Package size={23} />
          </div>
          <div>
            <p>Filtered Results</p>
            <h2>{filteredBookings.length}</h2>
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
          <option value="order_placed">New Request</option>
          <option value="confirmed">Confirmed</option>
          <option value="preparing">Preparing</option>
          <option value="packed">Packed</option>
          <option value="dispatched">Dispatched</option>
          <option value="in_transit">In Transit</option>
          <option value="out_for_delivery">Out for Delivery</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>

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
                    <tr key={booking.bookingId || booking.id || index}>
                      <td className="admin-booking-id">
                        {booking.bookingId || booking.id || "N/A"}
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
                          onClick={() => setSelectedBooking(booking)}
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
                <p>
                  {selectedBooking.bookingId ||
                    selectedBooking.id ||
                    "Booking"}
                </p>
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
              <p><strong>Name:</strong> {getCustomerName(selectedBooking)}</p>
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

              <h3>Payment Summary</h3>
              <p>
                <strong>Total Amount:</strong>{" "}
                ₹{Number(getAmount(selectedBooking)).toLocaleString("en-IN")}
              </p>
              <p>
                <strong>Payment Status:</strong>{" "}
                {selectedBooking.payment?.status || "Not available"}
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

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Bookings;
