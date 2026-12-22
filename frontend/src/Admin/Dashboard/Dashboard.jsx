
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Wallet,
  Package,
  TrendingUp,
  Clock,
  ArrowUpRight,
  AlertTriangle,
  RotateCcw,
  CheckCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getBookings } from "../../services/bookingService";
import {
  getInventorySummary,
  getLowStockItems,
} from "../../services/inventoryService";

import "./Dashboard.css";

const CURRENCY_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const formatCurrency = (value) =>
  CURRENCY_FORMATTER.format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getBookingStatus = (booking) =>
  String(booking?.deliveryTracking?.status || booking?.status || "order_placed")
    .toLowerCase()
    .replaceAll(" ", "_");

const getStatusLabel = (status) => {
  const labels = {
    order_placed: "Pending",
    confirmed: "Confirmed",
    preparing: "Preparing",
    packed: "Packed",
    ready_for_handover: "Ready",
    handed_over: "Handed Over",
    out_for_delivery: "Out for Delivery",
    in_transit: "In Transit",
    delivered: "Delivered",
    returned: "Returned",
    partially_returned: "Partially Returned",
    cancelled: "Cancelled",
  };

  return labels[status] || status.replaceAll("_", " ");
};

const getCustomerName = (booking) => {
  const customer = booking?.customer;

  if (typeof customer === "string") return customer;

  return (
    customer?.name ||
    customer?.fullName ||
    customer?.customerName ||
    "Customer"
  );
};

const getEventName = (booking) =>
  booking?.eventDetails?.eventName ||
  booking?.eventDetails?.eventType ||
  booking?.eventDetails?.functionName ||
  booking?.eventDetails?.name ||
  booking?.eventDetails?.theme ||
  "Event";

const getEventDate = (booking) =>
  booking?.eventDetails?.eventDate ||
  booking?.eventDetails?.date ||
  booking?.eventDetails?.functionDate ||
  booking?.eventDate ||
  null;

const getReturnDate = (booking) =>
  booking?.eventDetails?.returnDate ||
  booking?.returnDate ||
  null;

const getBookingAmount = (booking) => {
  const totals = booking?.totals || {};

  return Number(
    totals.grandTotal ??
      totals.totalAmount ??
      totals.finalAmount ??
      totals.total ??
      booking?.totalAmount ??
      booking?.amount ??
      0
  );
};

const getPaidAmount = (booking) =>
  Number(
    booking?.payment?.paidAmount ??
      booking?.payment?.advanceAmount ??
      0
  );

const getPendingAmount = (booking) =>
  Math.max(0, getBookingAmount(booking) - getPaidAmount(booking));

const getRentalQuantity = (booking) =>
  (booking?.items || []).reduce((total, item) => {
    const mode = String(item?.mode || item?.type || "").toLowerCase();

    if (mode !== "rent" && mode !== "rental") return total;

    return total + Number(item?.quantity || 0);
  }, 0);

const isValidDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

function Dashboard() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [inventory, setInventory] = useState({
    totalStock: 0,
    availableStock: 0,
    reservedStock: 0,
    rentedStock: 0,
    damagedStock: 0,
    missingStock: 0,
    costumeCount: 0,
  });

  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const bookingData = getBookings();

      const [inventoryData, lowStockData] = await Promise.all([
        getInventorySummary(),
        getLowStockItems(5),
      ]);

      setBookings(Array.isArray(bookingData) ? bookingData : []);

      setInventory({
        totalStock: Number(inventoryData?.totalStock || 0),
        availableStock: Number(inventoryData?.availableStock || 0),
        reservedStock: Number(inventoryData?.reservedStock || 0),
        rentedStock: Number(inventoryData?.rentedStock || 0),
        damagedStock: Number(inventoryData?.damagedStock || 0),
        missingStock: Number(inventoryData?.missingStock || 0),
        costumeCount: Number(inventoryData?.costumeCount || 0),
      });

      setLowStockItems(Array.isArray(lowStockData) ? lowStockData : []);
    } catch (err) {
      console.error("Dashboard loading error:", err);
      setError("Unable to load dashboard information. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();

    const handleFocus = () => {
      loadDashboard();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadDashboard]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dashboardData = useMemo(() => {
    const activeBookings = bookings.filter(
      (booking) => getBookingStatus(booking) !== "cancelled"
    );

    const pendingBookings = bookings.filter(
      (booking) => getBookingStatus(booking) === "order_placed"
    );

    const confirmedBookings = bookings.filter(
      (booking) => getBookingStatus(booking) === "confirmed"
    );

    const preparingBookings = bookings.filter(
      (booking) => getBookingStatus(booking) === "preparing"
    );

    const completedBookings = bookings.filter((booking) =>
      ["delivered", "returned"].includes(getBookingStatus(booking))
    );

    const upcomingEvents = activeBookings.filter((booking) => {
      const eventDate = isValidDate(getEventDate(booking));

      if (!eventDate) return false;

      eventDate.setHours(0, 0, 0, 0);

      const daysDifference =
        (eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

      return daysDifference >= 0 && daysDifference <= 30;
    });

    const totalRevenue = bookings
      .filter((booking) => getBookingStatus(booking) !== "cancelled")
      .reduce((total, booking) => total + getBookingAmount(booking), 0);

    const totalReceived = bookings
      .filter((booking) => getBookingStatus(booking) !== "cancelled")
      .reduce((total, booking) => total + getPaidAmount(booking), 0);

    const pendingPayments = bookings
      .filter((booking) => getBookingStatus(booking) !== "cancelled")
      .reduce((total, booking) => total + getPendingAmount(booking), 0);

    const activeRentals = bookings
      .filter((booking) =>
        ["handed_over", "partially_returned"].includes(
          getBookingStatus(booking)
        )
      )
      .reduce((total, booking) => {
        return total + getRentalQuantity(booking);
      }, 0);

    const recentBookings = [...bookings]
      .sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();

        return dateB - dateA;
      })
      .slice(0, 5);

    const upcomingReturns = activeBookings.filter((booking) => {
      const returnDate = isValidDate(getReturnDate(booking));

      if (!returnDate) return false;

      const status = getBookingStatus(booking);

      if (!["handed_over", "partially_returned"].includes(status)) {
        return false;
      }

      return true;
    });

    const overdueReturns = upcomingReturns.filter((booking) => {
      const returnDate = isValidDate(getReturnDate(booking));

      return returnDate && returnDate < today;
    });

    return {
      totalBookings: bookings.length,
      activeBookings: activeBookings.length,
      pendingBookings,
      confirmedBookings,
      preparingBookings,
      completedBookings,
      upcomingEvents,
      totalRevenue,
      totalReceived,
      pendingPayments,
      activeRentals,
      recentBookings,
      upcomingReturns,
      overdueReturns,
    };
  }, [bookings]);

  const stats = [
    {
      title: "Total Bookings",
      value: dashboardData.totalBookings,
      subtitle: "All bookings received",
      icon: ClipboardList,
      color: "blue",
    },
    {
      title: "Pending Confirmations",
      value: dashboardData.pendingBookings.length,
      subtitle: "Need your attention",
      icon: Clock,
      color: "orange",
    },
    {
      title: "Active Rentals",
      value: inventory.rentedStock,
      subtitle: "Costumes currently rented out",
      icon: Package,
      color: "purple",
    },
    {
      title: "Total Booking Value",
      value: formatCurrency(dashboardData.totalRevenue),
      subtitle: "Value of non-cancelled bookings",
      icon: TrendingUp,
      color: "green",
    },
    {
      title: "Pending Payments",
      value: formatCurrency(dashboardData.pendingPayments),
      subtitle: "Amount yet to be received",
      icon: Wallet,
      color: "red",
    },
    {
      title: "Upcoming Events",
      value: dashboardData.upcomingEvents.length,
      subtitle: "Events in the next 30 days",
      icon: CalendarDays,
      color: "gold",
    },
  ];

  const handleViewBookings = () => {
    navigate("/admin/bookings");
  };

  return (
    <div className="dashboard">
      <div className="dashboard-heading">
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome to Kamdhenu Drama Admin Panel.
            Here's your business overview.
          </p>
        </div>

        <div className="dashboard-date">
          <CalendarDays size={18} />
          <span>
            {today.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      {loading ? (
        <div className="dashboard-loading">
          Loading dashboard information...
        </div>
      ) : (
        <>
          {/* Statistics Cards */}

          <div className="stats-grid">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div className="stat-card" key={item.title}>
                  <div className={`stat-icon ${item.color}`}>
                    <Icon size={23} />
                  </div>

                  <div className="stat-details">
                    <p>{item.title}</p>
                    <h2>{item.value}</h2>
                    <span>{item.subtitle}</span>
                  </div>

                  <ArrowUpRight className="stat-arrow" size={18} />
                </div>
              );
            })}
          </div>

          {/* Recent Bookings */}

          <div className="recent-bookings">
            <div className="section-heading">
              <div>
                <h2>Recent Bookings</h2>
                <p>Latest customer booking requests</p>
              </div>

              <button type="button" onClick={handleViewBookings}>
                View All
              </button>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Customer</th>
                    <th>Event</th>
                    <th>Event Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {dashboardData.recentBookings.length > 0 ? (
                    dashboardData.recentBookings.map((booking, index) => {
                      const status = getBookingStatus(booking);

                      return (
                        <tr key={booking.bookingId || booking.id || index}>
                          <td className="booking-id">
                            {booking.bookingId || booking.id || "N/A"}
                          </td>

                          <td>{getCustomerName(booking)}</td>

                          <td>{getEventName(booking)}</td>

                          <td>{formatDate(getEventDate(booking))}</td>

                          <td className="booking-amount">
                            {formatCurrency(getBookingAmount(booking))}
                          </td>

                          <td>
                            <span
                              className={`booking-status ${status}`}
                            >
                              {getStatusLabel(status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="dashboard-empty">
                        No bookings available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dashboard Bottom */}

          <div className="dashboard-bottom">
            {/* Booking Overview */}

            <div className="dashboard-info-card">
              <h3>Booking Overview</h3>
              <p>Current booking distribution</p>

              <div className="overview-item">
                <span>Pending Confirmation</span>
                <strong>{dashboardData.pendingBookings.length}</strong>
              </div>

              <div className="overview-item">
                <span>Confirmed</span>
                <strong>{dashboardData.confirmedBookings.length}</strong>
              </div>

              <div className="overview-item">
                <span>Preparing</span>
                <strong>{dashboardData.preparingBookings.length}</strong>
              </div>

              <div className="overview-item">
                <span>Completed</span>
                <strong>{dashboardData.completedBookings.length}</strong>
              </div>

              <div className="overview-item">
                <span>Cancelled</span>
                <strong>
                  {
                    bookings.filter(
                      (booking) => getBookingStatus(booking) === "cancelled"
                    ).length
                  }
                </strong>
              </div>
            </div>

            {/* Inventory Overview */}

            <div className="dashboard-info-card">
              <h3>Inventory Overview</h3>
              <p>Current physical stock distribution</p>

              <div className="overview-item">
                <span>Total Physical Stock</span>
                <strong>{inventory.totalStock}</strong>
              </div>

              <div className="overview-item">
                <span>Available</span>
                <strong>{inventory.availableStock}</strong>
              </div>

              <div className="overview-item">
                <span>Reserved</span>
                <strong>{inventory.reservedStock}</strong>
              </div>

              <div className="overview-item">
                <span>Rented</span>
                <strong>{inventory.rentedStock}</strong>
              </div>

              <div className="overview-item">
                <span>Damaged / Missing</span>
                <strong>
                  {inventory.damagedStock + inventory.missingStock}
                </strong>
              </div>
            </div>
          </div>

          {/* Business Reminders */}

          <div className="dashboard-bottom dashboard-reminders">
            <div className="dashboard-info-card">
              <h3>Business Reminders</h3>
              <p>Things that need your attention</p>

              <div className="reminder-item">
                <Clock size={18} />
                <span>
                  {dashboardData.pendingBookings.length} booking(s) need
                  confirmation.
                </span>
              </div>

              <div className="reminder-item">
                <Wallet size={18} />
                <span>
                  {formatCurrency(dashboardData.pendingPayments)} payment(s)
                  are pending.
                </span>
              </div>

              <div className="reminder-item">
                <AlertTriangle size={18} />
                <span>
                  {lowStockItems.length} costume(s) have low stock.
                </span>
              </div>

              <div className="reminder-item">
                <RotateCcw size={18} />
                <span>
                  {dashboardData.upcomingReturns.length} rental(s) are awaiting
                  return.
                </span>
              </div>

              <div className="reminder-item">
                <CheckCircle size={18} />
                <span>
                  {formatCurrency(dashboardData.totalReceived)} received so far.
                </span>
              </div>
            </div>

            {/* Low Stock and Return Alerts */}

            <div className="dashboard-info-card">
              <h3>Important Alerts</h3>
              <p>Inventory and rental alerts</p>

              {lowStockItems.length > 0 ? (
                lowStockItems.slice(0, 4).map((item, index) => (
                  <div className="alert-item" key={item.id || item._id || index}>
                    <AlertTriangle size={18} />
                    <div>
                      <strong>
                        {item.name || item.costumeName || "Costume"}
                      </strong>
                      <span>
                        Available stock:{" "}
                        {item.availableStock ?? item.availableQuantity ?? 0}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="alert-empty">
                  <CheckCircle size={18} />
                  <span>No low-stock alerts.</span>
                </div>
              )}

              {dashboardData.overdueReturns.length > 0 && (
                <div className="overdue-alert">
                  <AlertTriangle size={18} />
                  <span>
                    {dashboardData.overdueReturns.length} rental return(s)
                    are overdue.
                  </span>
                </div>
              )}

              {dashboardData.upcomingReturns.length > 0 && (
                <p className="return-note">
                  Rental return dates are based on the booking's expected
                  return date. Confirm physical returns before updating stock.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
