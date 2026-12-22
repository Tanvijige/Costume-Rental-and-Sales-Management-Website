
import React from "react";
import { useNavigate } from "react-router-dom";
import { Eye, MessageCircle } from "lucide-react";

import "./HomeCostumeCard.css";

const HomeCostumeCard = ({ costume, onEnquire }) => {
  const navigate = useNavigate();

  if (!costume) return null;

  const image =
    costume.image ||
    costume.images?.[0] ||
    "";

  const handleViewDetails = () => {
    navigate(`/costumes/${costume.id}`);
  };

  return (
    <article className="home-costume-card">
      <div
        className="home-costume-card-image"
        onClick={handleViewDetails}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter") handleViewDetails();
        }}
      >
        {image ? (
          <img
            src={image}
            alt={costume.name}
            loading="lazy"
          />
        ) : (
          <div className="home-costume-image-placeholder">
            {costume.icon || "🎭"}
          </div>
        )}

        {costume.category && (
          <span className="home-costume-category">
            {costume.category}
          </span>
        )}

        {costume.images?.length > 1 && (
          <span className="home-costume-photo-count">
            {costume.images.length} Photos
          </span>
        )}
      </div>

      <div className="home-costume-card-content">
        <h3>{costume.name}</h3>

        {costume.description && (
          <p className="home-costume-description">
            {costume.description}
          </p>
        )}

        <div className="home-costume-info">
          {costume.ageGroup && (
            <span>Age: {costume.ageGroup}</span>
          )}

          {costume.availableQuantity != null && (
            <span>
              Available: {costume.availableQuantity}
            </span>
          )}
        </div>

        <div className="home-costume-prices">
          {costume.isRentAvailable && (
            <div>
              <small>Rent</small>
              <strong>₹{costume.rentPrice}</strong>
            </div>
          )}

          {costume.isSaleAvailable && (
            <div>
              <small>Buy</small>
              <strong>₹{costume.salePrice}</strong>
            </div>
          )}
        </div>

        <div className="home-costume-actions">
          <button
            type="button"
            className="home-costume-view-btn"
            onClick={handleViewDetails}
          >
            <Eye size={16} />
            View Details
          </button>

          <button
            type="button"
            className="home-costume-enquire-btn"
            onClick={() => onEnquire?.(costume, "Enquiry")}
          >
            <MessageCircle size={16} />
            Enquire
          </button>
        </div>
      </div>
    </article>
  );
};

export default HomeCostumeCard;
