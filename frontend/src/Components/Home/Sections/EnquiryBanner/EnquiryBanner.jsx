
import React from "react";
import "./EnquiryBanner.css";
import {
  MessageCircle,
  Phone,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

function EnquiryBanner() {
  // Replace this with your actual WhatsApp number.
  // Include country code 91 without + or spaces.
  const whatsappNumber = "917875794212";

  const message =
    "Hello Kamdhenu Drama! I would like to enquire about costumes for my event.";

  const whatsappLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;

  return (
    <section className="enquiry-banner-section" id="contact">
      <div className="enquiry-banner-container">

        <div className="enquiry-banner-decoration decoration-one">
          ✦
        </div>

        <div className="enquiry-banner-decoration decoration-two">
          ✧
        </div>

        <div className="enquiry-banner-content">
          <div className="enquiry-banner-label">
            <Sparkles size={15} />
            LET'S MAKE YOUR EVENT MEMORABLE
          </div>

          <h2>
            Your Perfect Costume
            <br />
            <span>Starts With One Enquiry!</span>
          </h2>

          <p>
            Planning a school annual day, cultural programme, dance
            performance, or special event? Tell us what you need.
            We'll help you find the right costumes for every performance.
          </p>

          <div className="enquiry-banner-buttons">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="enquiry-whatsapp-btn"
            >
              <MessageCircle size={19} />
              Enquire on WhatsApp
              <ArrowUpRight size={17} />
            </a>

            <a
              href="tel:+917875794212"
              className="enquiry-call-btn"
            >
                {/* <a
              href="tel:+917875074410"
              className="enquiry-call-btn"
            ></a> */}
              <Phone size={18} />
              Call Us
            </a>
          </div>

          <div className="enquiry-banner-note">
            <span>✓</span> Individual Orders
            <span>✓</span> School & Bulk Orders
            <span>✓</span> Rental & Purchase
          </div>
        </div>
      </div>
    </section>
  );
}

export default EnquiryBanner;
