
import React from "react";
import "./WhyChooseUs.css";

import {
  Shirt,
  Wallet,
  Users,
  HeartHandshake,
  ArrowUpRight,
} from "lucide-react";

const benefits = [
  {
    id: 1,
    icon: Shirt,
    title: "Wide Costume Collection",
    description:
      "Explore a variety of traditional, historical, mythological and dance costumes for every occasion.",
  },
  {
    id: 2,
    icon: Wallet,
    title: "Rent & Purchase Options",
    description:
      "Choose flexible rental or purchase options according to your event and requirements.",
  },
  {
    id: 3,
    icon: Users,
    title: "Bulk & Group Orders",
    description:
      "We cater to school annual functions, college events and large group performances.",
  },
  {
    id: 4,
    icon: HeartHandshake,
    title: "Personalized Assistance",
    description:
      "Get help selecting costumes, accessories and alternatives based on your theme.",
  },
];

const WhyChooseUs = () => {
  return (
    <section className="why-section" id="why-us">
      <div className="why-container">

        <div className="why-left">
          <span className="why-label">
            THE KAMDHENU ADVANTAGE
          </span>

          <h2>
            Why Choose <span>Kamdhenu Drama?</span>
          </h2>

          <p className="why-intro">
            Every performance deserves something special.
            We bring together beautiful costumes, flexible
            options and personalized assistance to make
            every occasion memorable.
          </p>

          <a href="#contact" className="why-cta">
            Get in Touch
            <ArrowUpRight size={18} />
          </a>
        </div>

        <div className="why-grid">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <div className="why-card" key={benefit.id}>
                <div className="why-icon">
                  <Icon size={27} strokeWidth={1.7} />
                </div>

                <h3>{benefit.title}</h3>

                <p>{benefit.description}</p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default WhyChooseUs;
