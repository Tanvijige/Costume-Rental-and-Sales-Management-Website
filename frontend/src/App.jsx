
import React, { useEffect } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";

// Customer Components
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import Home from "./components/Home/Home";
import Costumes from "./Components/Costumes/Costumes";
import CostumeDetails from "./Components/Costumes/CostumeDetails";
import Accessories from "./Components/Accessories/Accessories";
import AccessoryDetails from "./Components/Accessories/AccessoryDetails";
import Auth from "./Components/Auth/Auth";
import Profile from "./Components/Profile/Profile";
import Checkout from "./Components/Checkout/Checkout";
import Cart from "./Components/Cart/Cart";
import OrderDetails from "./Components/Orders/OrderDetails";

import { CartProvider } from "./Components/Context/CartContext";

// Admin Components
import AdminLayout from "./Admin/Layout/AdminLayout";
import Dashboard from "./Admin/Dashboard/Dashboard";
import Bookings from "./Admin/Bookings/Bookings";
import AdminCostumes from "./Admin/Costumes/Costumes";
import Categories from "./Admin/Categories/Categories";
import Inventory from "./Admin/Inventory/Inventory";
import PaymentDashboard from "./Admin/Payments/PaymentDashboard";
// import Deliveries from "./Admin/Deliveries/Deliveries";
// Handles scrolling when the URL changes.
function ScrollToSection() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const sectionId = location.hash.substring(1);

      const timer = setTimeout(() => {
        const section = document.getElementById(sectionId);

        if (section) {
          section.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 150);

      return () => clearTimeout(timer);
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, [location.pathname, location.hash]);

  return null;
}

// Customer Website Layout
function CustomerLayout() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

        {/* Costumes */}
        <Route path="/costumes" element={<Costumes />} />
        <Route
          path="/costumes/:id"
          element={<CostumeDetails />}
        />

        {/* Accessories */}
        <Route path="/accessories" element={<Accessories />} />
        <Route
          path="/accessories/:id"
          element={<AccessoryDetails />}
        />

        {/* Customer Account */}
        <Route path="/login" element={<Auth />} />
        <Route path="/profile" element={<Profile />} />

        {/* Individual Order Details */}
        <Route
          path="/orders/:bookingId"
          element={<OrderDetails />}
        />

        {/* Cart and Checkout */}
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Footer />
    </>
  );
}

// Main Application
function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <ScrollToSection />

        <Routes>
          {/* Customer Website */}
          <Route path="/*" element={<CustomerLayout />} />

          {/* Admin Panel */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route path="dashboard" element={<Dashboard />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="costumes" element={<AdminCostumes />} />
            <Route path="categories" element={<Categories />} />
            <Route path="inventory" element={<Inventory />} />

            {/* Payment Management */}
            <Route path="payments" element={<PaymentDashboard />} />
            {/* <Route path="deliveries" element={<Deliveries />} /> */}
          </Route>
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
