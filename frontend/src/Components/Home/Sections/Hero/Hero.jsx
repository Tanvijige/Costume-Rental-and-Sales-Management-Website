
import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Star,
  CheckCircle2,
} from "lucide-react";

import "./Hero.css";

import heroImage from "../../../../assets/HomePageImages/Four Golden Purple Dance Mannequins.png";

const Hero = () => {
  return (
    <section className="hero-section" id="home">
      <div className="hero-container">

        {/* LEFT CONTENT */}
        <div className="hero-content">

          <div className="hero-eyebrow">
            <Sparkles size={16} />
            <span>CELEBRATE EVERY STORY WITH US</span>
          </div>

          <h1 className="hero-title">
            Every Occasion
            <br />
            Deserves a
            <br />
            <span>Beautiful Story.</span>
          </h1>

          <p className="hero-description">
            From cultural celebrations to school performances,
            discover beautiful traditional, historical and
            character costumes that bring every imagination
            to life.
          </p>

          {/* BUTTONS */}
          <div className="hero-buttons">

            <Link to="/costumes" className="hero-btn primary-btn">
              Explore Collections
              <ArrowRight size={18} />
            </Link>
            <a href="#contact" className="hero-btn secondary-btn">
              Enquire Now
            </a>

          </div>

          {/* TRUST HIGHLIGHTS */}
          <div className="hero-highlights">

            <div className="hero-highlight-item">
              <span className="highlight-icon">
                <ShoppingBag size={20} />
              </span>
              <div>
                <h4>Wide Collection</h4>
                <p>Costumes for everyone</p>
              </div>
            </div>

            <div className="hero-highlight-item">
              <span className="highlight-icon">
                <Star size={20} />
              </span>
              <div>
                <h4>Every Occasion</h4>
                <p>Celebrate in style</p>
              </div>
            </div>

          </div>

        </div>

        {/* RIGHT IMAGE */}
        <div className="hero-visual">

          <div className="hero-image-frame">
            <img
              src={heroImage}
              alt="Traditional dance costumes from Kamdhenu Drama"
              className="hero-image"
            />
          </div>

          {/* FLOATING LABEL */}
          <div className="hero-floating-card">
            <span className="floating-icon">
              <CheckCircle2 size={21} />
            </span>
            <div>
              <h4>Make Every Moment Special</h4>
              <p>Tradition meets celebration.</p>
            </div>
          </div>

          {/* DECORATIVE ELEMENTS */}
          <div className="hero-decoration hero-decoration-one"></div>
          <div className="hero-decoration hero-decoration-two"></div>

        </div>

      </div>
    </section>
  );
};

export default Hero;
