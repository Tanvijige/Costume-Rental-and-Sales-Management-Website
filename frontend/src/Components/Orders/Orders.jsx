
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  CalendarDays,
  MapPin,
  ShoppingBag,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

import { getBookings } from "../../services/bookingService";

import "./Orders.css";

function Orders() {
  const [bookings, setBookings] = useState([]);

  const formatPrice = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const loadBookings = () => {
    const savedBookings = getBookings();
    setBookings(savedBookings);
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusLabel = (status) => {
    const statusLabels = {
      order_placed: "Order Placed",
      confirmed: "Confirmed",
      preparing: "Preparing",
      packed: "Packed",
      dispatched: "Dispatched",
      in_transit: "In Transit",
      out_for_delivery: "Out for Delivery",
      delivered: "Delivered",
      cancelled: "Cancelled",
    };

    return statusLabels[status] || "Order Placed";
  };

  if (bookings.length === 0) {
    return (
      <div className="orders-page">
        <div className="orders-empty">
          <ShoppingBag size={60} />

          <h2>No Orders Yet</h2>

          <p>
            You haven't placed any bookings yet.
            Explore our costumes and place your first booking.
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
          <p>View your bookings and track their progress.</p>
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

        {bookings.map((booking) => (

          <div className="order-card" key={booking.bookingId}>

            <div className="order-card-header">

              <div>
                <span className="order-label">
                  Booking ID
                </span>

                <strong>{booking.bookingId}</strong>
              </div>

              <span className="order-status">
                {getStatusLabel(
                  booking.deliveryTracking?.status
                )}
              </span>

            </div>

            <div className="order-card-info">

              <div>
                <CalendarDays size={17} />

                <span>
                  Placed on {formatDate(booking.createdAt)}
                </span>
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
                  {booking.deliveryAddress?.city || "Location not available"}
                </span>
              </div>

            </div>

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
                  </div>

                </div>

              ))}

            </div>

            <div className="order-card-footer">

              <div>
                <span className="order-label">
                  Estimated Total
                </span>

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

        ))}

      </div>

    </div>
  );
}

export default Orders;
