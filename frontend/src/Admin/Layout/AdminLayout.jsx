
import React, { useState } from "react";

import {
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  ClipboardList,
  Shirt,
  Warehouse,
  Wallet,
  Truck,
  Users,
  ChartNoAxesCombined,
  Menu,
  X,
  Bell,
  UserRound,
  LogOut,
  ChevronRight,
  Tags,
} from "lucide-react";

import "./AdminLayout.css";

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = useNavigate();

  // Admin Sidebar Navigation
  const menuItems = [
    {
      title: "Dashboard",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Bookings",
      path: "/admin/bookings",
      icon: ClipboardList,
    },
    {
      title: "Costumes",
      path: "/admin/costumes",
      icon: Shirt,
    },
    {
      title: "Categories",
      path: "/admin/categories",
      icon: Tags,
    },
    {
      title: "Inventory",
      path: "/admin/inventory",
      icon: Warehouse,
    },
    {
      title: "Payments",
      path: "/admin/payments",
      icon: Wallet,
    },
    {
      title: "Deliveries",
      path: "/admin/deliveries",
      icon: Truck,
    },
    {
      title: "Customers",
      path: "/admin/customers",
      icon: Users,
    },
    {
      title: "Reports",
      path: "/admin/reports",
      icon: ChartNoAxesCombined,
    },
  ];

  // Logout / Back to Website
  const handleLogout = () => {
    const confirmLogout = window.confirm(
      "Are you sure you want to leave the Admin Panel?"
    );

    if (confirmLogout) {
      navigate("/");
    }
  };

  return (
    <div className="admin-layout">

      {/* Mobile Overlay */}

      {sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* =========================
          SIDEBAR
      ========================= */}

      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >

        {/* Logo */}

        <div className="admin-logo">

          <div className="admin-logo-icon">
            <Shirt size={27} />
          </div>

          <div className="admin-logo-text">
            <h2>Kamdhenu</h2>
            <span>DRAMA ADMIN</span>
          </div>

          <button
            className="admin-close-sidebar"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>

        </div>

        {/* Navigation */}

        <div className="admin-navigation">

          <p className="admin-menu-heading">
            MAIN MENU
          </p>

          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `admin-nav-link ${
                    isActive ? "active" : ""
                  }`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={19} />

                <span>{item.title}</span>

                <ChevronRight
                  size={15}
                  className="admin-nav-arrow"
                />
              </NavLink>
            );
          })}

        </div>

        {/* Sidebar Bottom */}

        <div className="admin-sidebar-bottom">

          <div className="admin-support-box">
            <div>
              <strong>Kamdhenu Drama</strong>
              <p>Business Management</p>
            </div>
          </div>

          <button
            className="admin-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Back to Website</span>
          </button>

        </div>

      </aside>

      {/* =========================
          MAIN AREA
      ========================= */}

      <div className="admin-main">

        {/* HEADER */}

        <header className="admin-header">

          <div className="admin-header-left">

            <button
              className="admin-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={23} />
            </button>

            <div>
              <h3>Admin Panel</h3>
              <p>Manage your business operations</p>
            </div>

          </div>

          <div className="admin-header-right">

            <button
              className="admin-notification-button"
              title="Notifications"
            >
              <Bell size={20} />
            </button>

            <div className="admin-header-profile">

              <div className="admin-profile-avatar">
                <UserRound size={20} />
              </div>

              <div className="admin-profile-info">
                <strong>Administrator</strong>
                <span>Business Admin</span>
              </div>

            </div>

          </div>

        </header>

        {/* PAGE CONTENT */}

        <main className="admin-page-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default AdminLayout;
