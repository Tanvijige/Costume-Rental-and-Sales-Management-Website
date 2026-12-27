
import React, { useState } from "react";

import {
  Menu,
  X,
  ShoppingBag,
  UserRound,
} from "lucide-react";

import { Link, NavLink } from "react-router-dom";

import "./Navbar.css";
import logo from "../../assets/kamdhenu-logo.png";

import { useCart } from "../../Components/Context/CartContext";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const { cartCount } = useCart();

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <nav className="navbar">

      {/* Logo */}
      <Link
        to="/"
        className="navbar-logo"
        onClick={closeMenu}
      >
        <img src={logo} alt="Kamdhenu Drama Logo" />
        <p>Costumes • Culture • Celebration</p>
      </Link>

      {/* Navigation Links */}
      <div className={`nav-links ${menuOpen ? "active" : ""}`}>

        <NavLink
          to="/"
          end
          onClick={closeMenu}
          className={({ isActive }) =>
            isActive ? "nav-link active-link" : "nav-link"
          }
        >
          Home
        </NavLink>

        <NavLink
          to="/costumes"
          onClick={closeMenu}
          className={({ isActive }) =>
            isActive ? "nav-link active-link" : "nav-link"
          }
        >
          Costumes
        </NavLink>

        <NavLink
          to="/accessories"
          onClick={closeMenu}
          className={({ isActive }) =>
            isActive ? "nav-link active-link" : "nav-link"
          }
        >
          Accessories
        </NavLink>

        <Link
          to="/#categories"
          className="nav-link"
          onClick={closeMenu}
        >
          Categories
        </Link>

        <Link
          to="/#about"
          className="nav-link"
          onClick={closeMenu}
        >
          About Us
        </Link>

        <Link
          to="/#contact"
          className="nav-link"
          onClick={closeMenu}
        >
          Contact
        </Link>

      </div>

      {/* Right Side Buttons */}
      <div className="nav-actions">

        {/* Shopping Cart */}
        <Link
          to="/cart"
          className="cart-btn"
          onClick={closeMenu}
          aria-label={`Shopping cart, ${cartCount} items`}
          title="Shopping Cart"
        >
          <ShoppingBag size={20} />

          {cartCount > 0 && (
            <span className="cart-count">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          )}
        </Link>

        {/* Login */}
        <Link
          to="/login"
          className="login-btn"
          onClick={closeMenu}
        >
          <UserRound size={17} />
          Login
        </Link>

        {/* My Profile */}
        <Link
          to="/profile"
          className="profile-btn"
          onClick={closeMenu}
        >
          My Profile
        </Link>

      </div>

      {/* Mobile Menu Button */}
      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
      >
        {menuOpen ? <X size={26} /> : <Menu size={26} />}
      </button>

    </nav>
  );
}

export default Navbar;
