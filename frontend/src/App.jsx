
import React, { useEffect } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import Home from "./components/Home/Home";
import Costumes from "./Components/Costumes/Costumes";
import Auth from "./Components/Auth/Auth";
import Profile from "./Components/Profile/Profile";
import Checkout from "./Components/Checkout/Checkout";
import Cart from "./Components/Cart/Cart";
import { CartProvider } from "./Components/Context/CartContext";

// Handles scrolling to sections when URL hash changes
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

function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <ScrollToSection />

        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/costumes" element={<Costumes />} />

          <Route path="/login" element={<Auth />} />

          <Route path="/profile" element={<Profile />} />

          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
        </Routes>

        <Footer />
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
