
import React from "react";

import {
  ArrowRight,
  Sparkles,
  Shirt,
  Gem,
  Users,
  CheckCircle2,
} from "lucide-react";

import "./About.css";
import aboutImage from "../../../../assets/HomePageImages/About/Kamdhenu Drama Costume Boutique.png";
const About = () => {
  return (
    <section className="about-section" id="about">

      <div className="about-container">

        {/* LEFT IMAGE */}
        <div className="about-visual">

          <div className="about-image-frame">
            <img
            src={aboutImage}
            alt="Traditional costumes and accessories at Kamdhenu Drama"
            className="about-image"
            loading="lazy"
            />

          </div>

          {/* FLOATING EXPERIENCE CARD */}
          <div className="about-floating-card">

            <span className="about-floating-icon">
              <Sparkles size={22} />
            </span>

            <div>
              <h4>Every Story Matters</h4>
              <p>Every costume has a character.</p>
            </div>

          </div>

          {/* DECORATIVE ELEMENT */}
          <div className="about-image-decoration"></div>

        </div>

        {/* RIGHT CONTENT */}
        <div className="about-content">

          <div className="about-eyebrow">
            <span className="about-eyebrow-line"></span>
            <span>OUR STORY</span>
          </div>

          <h2 className="about-title">
            Bringing Every
            <br />
            Character to
            <span> Life.</span>
          </h2>

          <p className="about-description">
            Kamdhenu Drama brings together a beautiful
            collection of traditional, cultural and character
            costumes for every special occasion.
          </p>

          <p className="about-description about-description-secondary">
            From school annual functions and college
            performances to cultural celebrations, we help
            turn creative ideas into memorable experiences.
            Whether you need costume rentals, purchases,
            accessories or special costume arrangements,
            we make it easier to find the right look for
            your event.
          </p>

          {/* SERVICE HIGHLIGHTS */}
          <div className="about-features">

            <div className="about-feature">

              <span className="about-feature-icon">
                <Shirt size={21} />
              </span>

              <div>
                <h4>Costume Collection</h4>
                <p>Traditional & character costumes</p>
              </div>

            </div>

            <div className="about-feature">

              <span className="about-feature-icon">
                <Gem size={21} />
              </span>

              <div>
                <h4>Accessories & Props</h4>
                <p>Complete your character's look</p>
              </div>

            </div>

            <div className="about-feature">

              <span className="about-feature-icon">
                <Users size={21} />
              </span>

              <div>
                <h4>Every Occasion</h4>
                <p>School, college & cultural events</p>
              </div>

            </div>

          </div>

          {/* BUTTON */}
          <a href="#categories" className="about-btn">
            Explore Our Collection
            <ArrowRight size={19} />
          </a>

          {/* BOTTOM NOTE */}
          <div className="about-note">
            <CheckCircle2 size={17} />
            <span>Making every performance more memorable.</span>
          </div>

        </div>

      </div>

    </section>
  );
};

export default About;
