
import React, { useEffect, useState } from "react";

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
  ChevronDown,
  ChevronUp,
  Ban,
} from "lucide-react";

import {
  getBookings,
  cancelBooking,
} from "../../services/bookingService";

import { getTrackingTimeline } from "../Orders/orderUtils";

import "./Profile.css";

// Initial profile data
const initialProfile = {
  name: "Customer Name",
  email: "customer@example.com",
  phone: "",
  joined: "December 2026",
};

// Order status labels
const statusLabels = {
  order_placed: "Order Placed",
  confirmed: "Booking Confirmed",
  preparing: "Preparing",
  packed: "Packed",
  dispatched: "Dispatched",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// Customer cancellation allowed statuses
const CANCELLATION_ALLOWED_STATUSES = [
  "order_placed",
  "confirmed",
];

function Profile() {
  const [activeTab, setActiveTab] = useState("profile");

  const [profile, setProfile] = useState(initialProfile);

  const [editing, setEditing] = useState(false);

  const [bookings, setBookings] = useState([]);

  const [expandedBooking, setExpandedBooking] = useState(null);

  // Load bookings when My Orders is opened
  useEffect(() => {
    if (activeTab === "orders") {
      loadBookings();
    }
  }, [activeTab]);

  // Load bookings from localStorage
  const loadBookings = () => {
    const savedBookings = getBookings();
    setBookings(savedBookings);
  };

  // Handle profile input changes
  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  // Save profile
  const handleSave = () => {
    if (!profile.name.trim() || !profile.email.trim()) {
      alert("Name and email are required.");
      return;
    }

    setEditing(false);

    alert("Profile updated in this demo!");
  };

  // Format price
  const formatPrice = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Get order status label
  const getStatusLabel = (status) => {
    return statusLabels[status] || "Order Placed";
  };

  // Expand or collapse tracking
  const toggleTracking = (bookingId) => {
    setExpandedBooking((previous) =>
      previous === bookingId ? null : bookingId
    );
  };

  // Handle customer booking cancellation
  const handleCancelBooking = (booking) => {
    const currentStatus =
      booking.deliveryTracking?.status || "order_placed";

    // Check cancellation eligibility
    if (
      !CANCELLATION_ALLOWED_STATUSES.includes(currentStatus)
    ) {
      alert(
        "Cancellation is not allowed after costume preparation starts."
      );
      return;
    }

    // Confirm cancellation
    const confirmed = window.confirm(
      `Are you sure you want to cancel booking ${booking.bookingId}?`
    );

    if (!confirmed) return;

    // Get cancellation reason
    const reason = window.prompt(
      "Please enter your cancellation reason:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
      alert("Please enter a cancellation reason.");
      return;
    }

    // Update booking through booking service
    const result = cancelBooking(
      booking.bookingId,
      reason.trim()
    );

    if (result.success) {
      // Refresh bookings
      loadBookings();

      // Collapse tracking if this booking was expanded
      setExpandedBooking((previous) =>
        previous === booking.bookingId ? null : previous
      );

      alert("Your booking has been cancelled successfully.");
    } else {
      alert(result.message);
    }
  };

  // Profile sidebar menu
  const menuItems = [
    {
      id: "profile",
      label: "My Profile",
      icon: UserRound,
    },
    {
      id: "addresses",
      label: "My Addresses",
      icon: MapPin,
    },
    {
      id: "orders",
      label: "My Orders",
      icon: ShoppingBag,
    },
    {
      id: "settings",
      label: "Account Settings",
      icon: Settings,
    },
  ];

  return (
    <div className="profile-page">

      {/* PAGE HEADING */}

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
                alert("Logout will be connected to backend later.")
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

                {/* FULL NAME */}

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

                {/* EMAIL */}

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

                {/* PHONE */}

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

                {/* MEMBER SINCE */}

                <div className="profile-field">

                  <label>Member Since</label>

                  <div className="field-input">

                    <CalendarDays size={18} />

                    <input
                      value={profile.joined}
                      disabled
                    />

                  </div>

                </div>

              </div>

              {editing && (

                <button
                  className="save-button"
                  onClick={handleSave}
                >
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
                You haven't added any addresses yet.
                Address management will be implemented here.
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
                    View your bookings and track your costumes.
                  </p>
                </div>

                <button
                  className="orders-refresh-btn"
                  onClick={loadBookings}
                >
                  Refresh
                </button>

              </div>

              {/* NO ORDERS */}

              {bookings.length === 0 ? (

                <div className="orders-empty">

                  <ShoppingBag size={50} />

                  <h3>No Orders Yet</h3>

                  <p>
                    Your rental and purchase bookings will
                    appear here after checkout.
                  </p>

                </div>

              ) : (

                <div className="profile-orders-list">

                  {bookings.map((booking) => {

                    // Current delivery status
                    const currentStatus =
                      booking.deliveryTracking?.status ||
                      "order_placed";

                    // Generate tracking stages
                    const trackingTimeline =
                      getTrackingTimeline(booking);

                    // Check expanded tracking
                    const isExpanded =
                      expandedBooking === booking.bookingId;

                    // Check cancellation eligibility
                    const canCancel =
                      CANCELLATION_ALLOWED_STATUSES.includes(
                        currentStatus
                      );

                    return (

                      <div
                        className="profile-order-card"
                        key={booking.bookingId}
                      >

                        {/* BOOKING HEADER */}

                        <div className="profile-order-header">

                          <div>
                            <span>Booking ID</span>
                            <strong>{booking.bookingId}</strong>
                          </div>

                          <span className="profile-order-status">
                            {getStatusLabel(currentStatus)}
                          </span>

                        </div>

                        {/* BOOKING INFORMATION */}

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
                              {booking.totals?.totalQuantity || 0} item(s)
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

                        {/* ORDERED COSTUMES */}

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
                                  {" "} × {item.quantity}
                                </span>

                              </div>

                            </div>

                          ))}

                        </div>

                        {/* BOOKING FOOTER */}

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
                            onClick={() =>
                              toggleTracking(booking.bookingId)
                            }
                          >

                            <Truck size={17} />

                            {isExpanded
                              ? "Hide Tracking"
                              : "Track Order"}

                            {isExpanded
                              ? <ChevronUp size={17} />
                              : <ChevronDown size={17} />}

                          </button>

                          {/* CANCEL BOOKING BUTTON */}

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

                        {/* ORDER TRACKING */}

                        {isExpanded && (

                          <div className="profile-tracking-section">

                            <h3>Order Tracking</h3>

                            {currentStatus === "cancelled" ? (

                              <p className="tracking-cancelled">
                                This booking has been cancelled.
                              </p>

                            ) : (

                              <div className="profile-tracking-timeline">

                                {trackingTimeline.map((event) => (

                                  <div
                                    className={`profile-tracking-event ${event.progress}`}
                                    key={event.status}
                                  >

                                    <div className="tracking-event-marker">
                                      <span></span>
                                    </div>

                                    <div className="tracking-event-details">

                                      <div className="tracking-event-heading">

                                        <h4>{event.title}</h4>

                                        <span
                                          className={`tracking-status ${event.progress}`}
                                        >
                                          {event.progress === "completed"
                                            ? "Completed"
                                            : event.progress === "current"
                                            ? "In Progress"
                                            : "Upcoming"}
                                        </span>

                                      </div>

                                      <p>{event.eventDescription}</p>

                                      {event.timestamp && (

                                        <small>
                                          {new Date(
                                            event.timestamp
                                          ).toLocaleString("en-IN", {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                          })}
                                        </small>

                                      )}

                                    </div>

                                  </div>

                                ))}

                              </div>

                            )}

                            {/* COURIER DETAILS */}

                            {booking.deliveryTracking?.courier && (

                              <div className="profile-courier-details">

                                <strong>Courier Details</strong>

                                <p>
                                  Courier:{" "}
                                  {booking.deliveryTracking.courier.name ||
                                    "Not available"}
                                </p>

                                {booking.deliveryTracking.courier.trackingNumber && (

                                  <p>
                                    Tracking ID:{" "}
                                    {booking.deliveryTracking.courier.trackingNumber}
                                  </p>

                                )}

                                {booking.deliveryTracking.estimatedDelivery && (

                                  <p>
                                    Expected Delivery:{" "}
                                    {formatDate(
                                      booking.deliveryTracking.estimatedDelivery
                                    )}
                                  </p>

                                )}

                                {booking.deliveryTracking.courier.trackingUrl && (

                                  <a
                                    href={
                                      booking.deliveryTracking.courier.trackingUrl
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    View Courier Tracking
                                  </a>

                                )}

                              </div>

                            )}

                          </div>

                        )}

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
                Password and account preferences will be available here
                after backend integration.
              </p>

            </section>

          )}

        </main>

      </div>

    </div>
  );
}

export default Profile;
