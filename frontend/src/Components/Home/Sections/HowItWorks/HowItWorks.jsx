
import React from "react";
import "./HowItWorks.css";
import {
  MessageCircle,
  Shirt,
  ClipboardCheck,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: MessageCircle,
    title: "Share Your Requirements",
    description:
      "Tell us about your event, theme, costume quantity, age groups, and required date. You can also share reference pictures.",
  },
  {
    number: "02",
    icon: Shirt,
    title: "Explore Costumes",
    description:
      "Browse suitable costumes and accessories. Our team will help you find available options based on your requirements.",
  },
  {
    number: "03",
    icon: ClipboardCheck,
    title: "Confirm Your Order",
    description:
      "Choose rental or purchase, discuss pricing and availability, and confirm the order with the agreed advance.",
  },
  {
    number: "04",
    icon: PackageCheck,
    title: "Collect Your Costumes",
    description:
      "Get your costumes ready for the performance. Confirm collection or delivery arrangements with our team.",
  },
];

const options = [
  {
    icon: RotateCcw,
    title: "Rent a Costume",
    description:
      "A convenient option for school functions, annual days, dance performances, and short-term events.",
    points: [
      "Suitable for individual and group requirements",
      "Refundable deposit may apply",
      "Return costumes as per the agreed date",
    ],
  },
  {
    icon: ShoppingBag,
    title: "Buy a Costume",
    description:
      "Choose costumes for personal use, repeated performances, or occasions where you want to keep the outfit.",
    points: [
      "Explore available costumes",
      "Discuss custom stitching if required",
      "Confirm pricing and order details",
    ],
  },
];

function HowItWorks() {
  return (
    <section className="how-section" id="how-it-works">
      <div className="how-container">

        <div className="how-heading">
          <span className="how-label">SIMPLE & CONVENIENT</span>
          <h2>
            How It <span>Works</span>
          </h2>
          <p>
            From your first enquiry to the final performance, we make
            arranging costumes simple and convenient.
          </p>
        </div>

        <div className="how-steps">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <div className="how-step" key={step.number}>
                <div className="how-step-top">
                  <span className="how-number">{step.number}</span>
                  <div className="how-step-icon">
                    <Icon size={25} strokeWidth={1.7} />
                  </div>
                </div>

                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            );
          })}
        </div>

        <div className="how-options-heading">
          <span className="how-label">FLEXIBLE OPTIONS</span>
          <h2>
            Rent or <span>Buy</span>
          </h2>
          <p>
            Choose the option that works best for your event and requirements.
          </p>
        </div>

        <div className="how-options">
          {options.map((option, index) => {
            const Icon = option.icon;

            return (
              <div className="how-option-card" key={option.title}>
                <div className="how-option-icon">
                  <Icon size={27} strokeWidth={1.7} />
                </div>

                <h3>{option.title}</h3>
                <p>{option.description}</p>

                <ul>
                  {option.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>

                <a href="#contact">
                  Enquire Now <span>↗</span>
                </a>
              </div>
            );
          })}
        </div>

        <p className="how-note">
          Rental charges, refundable deposits, availability, and return dates
          are confirmed with our team before an order is finalized.
        </p>

      </div>
    </section>
  );
}

export default HowItWorks;
