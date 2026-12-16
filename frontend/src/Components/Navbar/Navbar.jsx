
import React, { useState } from "react";

import {
  Menu,
  X,
  ShoppingBag,
  UserRound,
  ChevronDown
} from "lucide-react";

import "./Navbar.css";
import logo from "../../assets/kamdhenu-logo.png";
function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (

    
    <nav className="navbar">

      {/* Logo */}
      <div className="navbar-logo">
     <img src={logo} alt="Kamdhenu Drama Logo" />

      <p>Costumes • Culture • Celebration</p>
    </div>

      {/* Navigation Links */}
      <div className={`nav-links ${menuOpen ? "active" : ""}`}>

        <a href="#home" onClick={closeMenu}>Home</a>

        <a href="#costumes" onClick={closeMenu}>
          Costumes
        </a>

        <div className="dropdown">
          <a href="#categories" onClick={closeMenu}>
            Categories <ChevronDown size={15} />
          </a>
        </div>

        <a href="#rent-buy" onClick={closeMenu}>Rent & Buy</a>

        <a href="#about" onClick={closeMenu}>About Us</a>

        <a href="#contact" onClick={closeMenu}>Contact</a>

      </div>

      {/* Right Side Buttons */}
      <div className="nav-actions">

        <button className="cart-btn" aria-label="Shopping bag">
          <ShoppingBag size={20} />
        </button>

        <button className="login-btn">
          <UserRound size={17} />
          Login
        </button>

      </div>

      {/* Mobile Menu Button */}
      <button
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X size={26} /> : <Menu size={26} />}
      </button>

    </nav>
  );
}

export default Navbar;
