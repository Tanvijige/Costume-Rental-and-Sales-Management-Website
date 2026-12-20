
import React from "react";
import {
  CalendarDays,
  ClipboardList,
  Wallet,
  Package,
  TrendingUp,
  Clock,
  ArrowUpRight,
} from "lucide-react";

import "./Dashboard.css";

const stats = [
  {
    title: "Total Bookings",
    value: "128",
    subtitle: "All bookings received",
    icon: ClipboardList,
    color: "blue",
  },
  {
    title: "Pending Confirmations",
    value: "12",
    subtitle: "Need your attention",
    icon: Clock,
    color: "orange",
  },
  {
    title: "Active Rentals",
    value: "35",
    subtitle: "Currently rented costumes",
    icon: Package,
    color: "purple",
  },
  {
    title: "Total Revenue",
    value: "₹1,25,000",
    subtitle: "Demo revenue",
    icon: TrendingUp,
    color: "green",
  },
  {
    title: "Pending Payments",
    value: "₹18,500",
    subtitle: "Awaiting customer payment",
    icon: Wallet,
    color: "red",
  },
  {
    title: "Upcoming Events",
    value: "8",
    subtitle: "Events in the coming days",
    icon: CalendarDays,
    color: "gold",
  },
];

const recentBookings = [
  {
    id: "KD001",
    customer: "Rahul Patil",
    event: "Annual Function",
    date: "22 Dec 2026",
    amount: "₹8,500",
    status: "Confirmed",
  },
  {
    id: "KD002",
    customer: "Sneha Sharma",
    event: "Dance Competition",
    date: "24 Dec 2026",
    amount: "₹5,200",
    status: "Pending",
  },
  {
    id: "KD003",
    customer: "ABC School",
    event: "Traditional Day",
    date: "26 Dec 2026",
    amount: "₹15,000",
    status: "Preparing",
  },
  {
    id: "KD004",
    customer: "Priya Deshmukh",
    event: "Cultural Event",
    date: "28 Dec 2026",
    amount: "₹3,800",
    status: "Confirmed",
  },
];

function Dashboard() {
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
          <span>20 December 2026</span>
        </div>
      </div>

      {/* Statistics Cards */}

      <div className="stats-grid">
        {stats.map((item, index) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={index}>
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

          <button type="button">View All</button>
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
              {recentBookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="booking-id">{booking.id}</td>
                  <td>{booking.customer}</td>
                  <td>{booking.event}</td>
                  <td>{booking.date}</td>
                  <td className="booking-amount">
                    {booking.amount}
                  </td>
                  <td>
                    <span
                      className={`booking-status ${booking.status.toLowerCase()}`}
                    >
                      {booking.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* Quick Business Summary */}

      <div className="dashboard-bottom">

        <div className="dashboard-info-card">
          <h3>Booking Overview</h3>
          <p>Demo booking distribution</p>

          <div className="overview-item">
            <span>Confirmed</span>
            <strong>65</strong>
          </div>

          <div className="overview-item">
            <span>Pending</span>
            <strong>12</strong>
          </div>

          <div className="overview-item">
            <span>Preparing</span>
            <strong>18</strong>
          </div>

          <div className="overview-item">
            <span>Completed</span>
            <strong>33</strong>
          </div>
        </div>

        <div className="dashboard-info-card">
          <h3>Business Reminders</h3>
          <p>Things that need attention</p>

          <div className="reminder-item">
            <Clock size={18} />
            <span>12 bookings need confirmation.</span>
          </div>

          <div className="reminder-item">
            <Wallet size={18} />
            <span>Some customer payments are pending.</span>
          </div>

          <div className="reminder-item">
            <Package size={18} />
            <span>Check inventory before confirming rentals.</span>
          </div>
        </div>

      </div>

    </div>
  );
}

export default Dashboard;
