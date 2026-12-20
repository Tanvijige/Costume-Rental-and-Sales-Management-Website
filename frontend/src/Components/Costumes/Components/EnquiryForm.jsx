
import React, { useEffect, useState } from "react";

import {
  Send,
  User,
  Phone,
  Mail,
  CalendarDays,
  Users,
  MessageSquare,
  X
} from "lucide-react";

import "./EnquiryForm.css";

const initialFormData = {
  name: "",
  phone: "",
  email: "",
  organization: "",
  eventName: "",
  eventDate: "",
  costumeName: "",
  quantity: "",
  ageGroup: "",
  requirementType: "Rent",
  message: ""
};

const EnquiryForm = ({
  costume = null,
  selectedType = "Rent",
  onSubmit,
  onClose
}) => {

  const [formData, setFormData] = useState(initialFormData);
  const [submitted, setSubmitted] = useState(false);

  // Automatically update the form when a different costume is selected.
  useEffect(() => {
    setFormData({
      ...initialFormData,
      costumeName: costume?.name || "",
      ageGroup: costume?.ageGroup || "",
      requirementType: selectedType || "Rent"
    });

    setSubmitted(false);
  }, [costume, selectedType]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (onSubmit) {
        await onSubmit(formData);
      }

      setSubmitted(true);

    } catch (error) {
      console.error("Enquiry submission failed:", error);
      alert("Unable to submit your enquiry. Please try again.");
    }
  };

  // Success Message
  if (submitted) {
    return (
      <div className="enquiry-success">

        <div className="success-icon">✓</div>

        <h2>Thank You!</h2>

        <p>
          Your enquiry has been submitted successfully.
          Our team will contact you soon.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="success-close-btn"
        >
          Close
        </button>

      </div>
    );
  }

  return (
    <div className="enquiry-form-wrapper">

      {/* Form Header */}
      <div className="enquiry-form-header">

        <div>
          <span>LET'S CONNECT</span>

          <h2>Send Your Enquiry</h2>

          <p>
            Share your costume requirements with us.
            We will help you find the perfect option.
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            className="enquiry-close-btn"
            onClick={onClose}
            aria-label="Close enquiry form"
          >
            <X size={22} />
          </button>
        )}

      </div>

      <form onSubmit={handleSubmit}>

        <div className="enquiry-form-grid">

          {/* Customer Name */}
          <div className="enquiry-field">
            <label>
              <User size={16} />
              Full Name *
            </label>

            <input
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          {/* Phone */}
          <div className="enquiry-field">
            <label>
              <Phone size={16} />
              Mobile Number *
            </label>

            <input
              type="tel"
              name="phone"
              placeholder="Enter 10-digit mobile number"
              value={formData.phone}
              onChange={handleChange}
              pattern="[6-9][0-9]{9}"
              maxLength="10"
              required
            />
          </div>

          {/* Email */}
          <div className="enquiry-field">
            <label>
              <Mail size={16} />
              Email Address
            </label>

            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          {/* Organization */}
          <div className="enquiry-field">
            <label>
              <Users size={16} />
              School / Organization
            </label>

            <input
              type="text"
              name="organization"
              placeholder="Enter organization name"
              value={formData.organization}
              onChange={handleChange}
            />
          </div>

          {/* Event Name */}
          <div className="enquiry-field">
            <label>Event / Function Name</label>

            <input
              type="text"
              name="eventName"
              placeholder="Example: Annual Day, Dandiya..."
              value={formData.eventName}
              onChange={handleChange}
            />
          </div>

          {/* Event Date */}
          <div className="enquiry-field">
            <label>
              <CalendarDays size={16} />
              Event Date
            </label>

            <input
              type="date"
              name="eventDate"
              value={formData.eventDate}
              onChange={handleChange}
              min={new Date().toISOString().split("T")[0]}
            />
          </div>

          {/* Costume Name */}
          <div className="enquiry-field">
            <label>Costume Required *</label>

            <input
              type="text"
              name="costumeName"
              placeholder="Enter costume name"
              value={formData.costumeName}
              onChange={handleChange}
              required
            />
          </div>

          {/* Quantity */}
          <div className="enquiry-field">
            <label>Required Quantity *</label>

            <input
              type="number"
              name="quantity"
              placeholder="Number of costumes"
              min="1"
              value={formData.quantity}
              onChange={handleChange}
              required
            />
          </div>

          {/* Age Group */}
          <div className="enquiry-field">
            <label>Age Group</label>

            <select
              name="ageGroup"
              value={formData.ageGroup}
              onChange={handleChange}
            >
              <option value="">Select Age Group</option>
              <option value="Below 5 Years">Below 5 Years</option>
              <option value="5-10 Years">5-10 Years</option>
              <option value="11-15 Years">11-15 Years</option>
              <option value="16-20 Years">16-20 Years</option>
              <option value="Adults">Adults</option>
              <option value="Mixed Age Groups">Mixed Age Groups</option>
            </select>
          </div>

          {/* Rent or Buy */}
          <div className="enquiry-field">
            <label>Requirement Type *</label>

            <select
              name="requirementType"
              value={formData.requirementType}
              onChange={handleChange}
              required
            >
              <option value="Rent">Rent</option>
              <option value="Buy">Buy</option>
              <option value="Both">Rent / Buy - Need Guidance</option>
            </select>
          </div>

          {/* Additional Message */}
          <div className="enquiry-field enquiry-full-width">
            <label>
              <MessageSquare size={16} />
              Additional Requirements
            </label>

            <textarea
              name="message"
              placeholder="Mention measurements, accessories, themes, songs, budget, number of boys/girls or other requirements..."
              value={formData.message}
              onChange={handleChange}
              rows="5"
            />
          </div>

        </div>

        <button
          type="submit"
          className="enquiry-submit-btn"
        >
          Submit Enquiry
          <Send size={17} />
        </button>

        <p className="enquiry-form-note">
          Our team will contact you to discuss availability,
          pricing and other details.
        </p>

      </form>

    </div>
  );
};

export default EnquiryForm;
