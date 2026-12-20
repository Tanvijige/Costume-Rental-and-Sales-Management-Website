
import React from "react";
import "./Footer.css";
import { Link } from "react-router-dom";

const Footer = () => {
  const services = [
    "Costume Rental",
    "Costume Purchase",
    "Jewellery & Accessories",
    "Custom Stitching",
    "Bulk School Orders",
    "Traditional & Cultural Costumes",
  ];

const quickLinks = [
  { name: "Home", path: "/" },
  { name: "Costumes", path: "/costumes" },
  { name: "Categories", path: "/#categories" },
  { name: "Rent / Buy", path: "/costumes" },
  { name: "About Us", path: "/#about" },
  { name: "Contact", path: "/#contact" },
];

  const phoneNumbers = [
    {
      number: "+91 7875074410",
      tel: "+917875074410",
      whatsapp: "917875074410",
    },
    {
      number: "+91 7875794212",
      tel: "+917875794212",
      whatsapp: "917875794212",
    },
  ];

  const address =
    "Kamdhenu Drama, Kalbande Complex, in front of Ashoka Family Restaurant, Ambad Chaufuli, Jalna, Maharashtra 431203";

  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <footer className="footer">
      <div className="footer-container">

        {/* BRAND INFORMATION */}
        <div className="footer-brand">
          <h2 className="footer-logo">
            Kamdhenu <span>Drama</span>
          </h2>

          <h4 className="footer-tagline">
            Bringing Every Celebration to Life.
          </h4>

          <p className="footer-description">
            Costumes for school and college functions,
            cultural programs and events. Making every
            celebration more colourful and memorable.
          </p>

          {/* SOCIAL MEDIA */}
          <div className="footer-socials">
            <a
              href="https://www.instagram.com/kamdhenudrama_ambad_rode_jalna/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
            >
              <span className="instagram-icon">🅾</span>
             
            </a>

            <a
              href="https://www.facebook.com/100094663025116/videos/kamdhenu-drama-jalna/2417987818724917/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
            >
              <span className="facebook-icon">ⓕ</span>
            </a>
          </div>
        </div>

        {/* QUICK LINKS */}
        <div className="footer-section">
          <h3>Quick Links</h3>
          <ul>
            {quickLinks.map((link) => (
              <li key={link.name}>
                <Link to={link.path}>
                  {link.name}
                  <span className="arrow-icon">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* OUR SERVICES */}
        <div className="footer-section">
          <h3>Our Services</h3>
          <ul>
            {services.map((service) => (
              <li key={service}>
                <span>{service}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* CONTACT INFORMATION */}
        <div className="footer-section footer-contact">
          <h3>Get In Touch</h3>

          {/* PHONE NUMBERS */}
          <div className="contact-item">
            <span className="contact-icon">☎</span>
            <div>
              {phoneNumbers.map((phone) => (
                <a key={phone.tel} href={`tel:${phone.tel}`}>
                  {phone.number}
                </a>
              ))}
            </div>
          </div>

          {/* WHATSAPP NUMBERS */}
          <div className="contact-item">
            <span className="contact-icon">◉</span>
            <div>
              {phoneNumbers.map((phone) => (
                <a
                  key={phone.whatsapp}
                  href={`https://wa.me/${phone.whatsapp}?text=${encodeURIComponent(
                    "Hello Kamdhenu Drama! I would like to enquire about your costumes and services."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp {phone.number}
                </a>
              ))}
            </div>
          </div>

          {/* EMAIL */}
          <div className="contact-item">
            <span className="contact-icon">✉</span>
            <a href="mailto:tanvijige1813@gmail.com">
              tanvijige1813@gmail.com
            </a>
          </div>

          {/* ADDRESS */}
          <div className="contact-item">
            <span className="contact-icon">⌖</span>
            <a
              href={mapLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              {address}
            </a>
          </div>
        </div>

      </div>

      {/* COPYRIGHT SECTION */}
      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} Kamdhenu Drama.
          All Rights Reserved.
        </p>

        <p className="footer-made">
          Bringing Every Celebration to Life.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
