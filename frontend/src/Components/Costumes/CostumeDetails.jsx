
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  CalendarDays,
  ShoppingBag,
  ChevronRight,
  Check,
  Package,
  ArrowLeft,
} from "lucide-react";

import { getCostumeById } from "../../services/costumeService";
import { useCart } from "../Context/CartContext";

import "./CostumeDetails.css";

function CostumeDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [costume, setCostume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [addedMode, setAddedMode] = useState(null);

  useEffect(() => {
    let active = true;

    const loadCostume = async () => {
      try {
        setLoading(true);

        const data = await getCostumeById(id);

        if (active) {
          setCostume(data || null);
          setSelectedImage(0);
        }
      } catch (error) {
        console.error("Unable to load costume:", error);

        if (active) {
          setCostume(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadCostume();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="costume-details-message">
        Loading costume details...
      </div>
    );
  }

  if (!costume) {
    return (
      <div className="costume-details-message">
        <Package size={38} />
        <h2>Costume not found</h2>
        <p>This costume may have been removed or is unavailable.</p>
        <Link to="/costumes" className="costume-back-link">
          <ArrowLeft size={17} />
          Back to Costumes
        </Link>
      </div>
    );
  }

  // Support both old single-image records and new image galleries.
  const images =
    Array.isArray(costume.images) && costume.images.length > 0
      ? costume.images
      : costume.image
        ? [costume.image]
        : [];

  const currentImage = images[selectedImage] || images[0] || "";

  const handleAddToCart = (mode) => {
    if (Number(costume.availableQuantity || 0) < 1) {
      alert("This costume is currently unavailable.");
      return;
    }

    const product = {
      id: costume.id,
      name: costume.name,
      category: costume.category,
      image: costume.image || images[0] || "",
      images,
      rentalPrice: Number(costume.rentPrice || 0),
      sellingPrice: Number(costume.salePrice || 0),
      depositPerItem: Number(costume.rentPrice || 0),
      weightKg: 1,
      stockQuantity: Number(costume.availableQuantity || 0),
      availableForRent: costume.isRentAvailable,
      availableForBuy: costume.isSaleAvailable,
    };

    addToCart(product, mode, 1);

    setAddedMode(mode);

    setTimeout(() => {
      setAddedMode(null);
    }, 1500);
  };

  return (
    <main className="costume-details-page">

      {/* Breadcrumb */}
      <div className="costume-details-breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={15} />
        <Link to="/costumes">Costumes</Link>
        <ChevronRight size={15} />
        <span>{costume.name}</span>
      </div>

      <Link to="/costumes" className="costume-back-link">
        <ArrowLeft size={17} />
        Back to Collection
      </Link>

      <section className="costume-details-layout">

        {/* Image Gallery */}
        <div className="costume-gallery">

          <div className="costume-gallery-main">
            {currentImage ? (
              <img
                src={currentImage}
                alt={costume.name}
              />
            ) : (
              <div className="costume-gallery-placeholder">
                {costume.icon || "🎭"}
              </div>
            )}
          </div>

          {images.length > 0 && (
            <div className="costume-gallery-thumbnails">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={`${index}-${image.slice(0, 30)}`}
                  className={
                    selectedImage === index
                      ? "costume-thumbnail active"
                      : "costume-thumbnail"
                  }
                  onClick={() => setSelectedImage(index)}
                  aria-label={`View costume photo ${index + 1}`}
                >
                  <img
                    src={image}
                    alt={`${costume.name} view ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          )}

          {images.length > 1 && (
            <p className="costume-gallery-hint">
              Select a thumbnail to view another angle.
            </p>
          )}

        </div>

        {/* Costume Information */}
        <div className="costume-details-info">

          <span className="costume-details-category">
            {costume.category || "Costume"}
          </span>

          <h1>{costume.name}</h1>

          {costume.description && (
            <p className="costume-details-description">
              {costume.description}
            </p>
          )}

          <div className="costume-details-stock">
            <Package size={18} />
            <span>
              {Number(costume.availableQuantity || 0) > 0
                ? `${costume.availableQuantity} pieces available`
                : "Currently unavailable"}
            </span>
          </div>

          {costume.ageGroup && (
            <div className="costume-details-info-row">
              <strong>Age Group:</strong>
              <span>{costume.ageGroup}</span>
            </div>
          )}

          <div className="costume-details-prices">

            {costume.isRentAvailable && (
              <div className="costume-details-price-box">
                <span>Rental Price</span>
                <strong>
                  ₹{Number(costume.rentPrice || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            )}

            {costume.isSaleAvailable && (
              <div className="costume-details-price-box">
                <span>Purchase Price</span>
                <strong>
                  ₹{Number(costume.salePrice || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            )}

          </div>

          <div className="costume-details-actions">

            {costume.isRentAvailable && (
              <button
                type="button"
                className="costume-details-rent-btn"
                onClick={() => handleAddToCart("rent")}
              >
                {addedMode === "rent" ? (
                  <>
                    <Check size={18} />
                    Added to Cart
                  </>
                ) : (
                  <>
                    <CalendarDays size={18} />
                    Add to Rent Cart
                  </>
                )}
              </button>
            )}

            {costume.isSaleAvailable && (
              <button
                type="button"
                className="costume-details-buy-btn"
                onClick={() => handleAddToCart("buy")}
              >
                {addedMode === "buy" ? (
                  <>
                    <Check size={18} />
                    Added to Cart
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} />
                    Add to Buy Cart
                  </>
                )}
              </button>
            )}

          </div>

          <div className="costume-details-note">
            <Package size={18} />
            <p>
              Need costumes for a school function or group event?
              Contact us for bulk quantity and availability.
            </p>
          </div>

        </div>

      </section>

    </main>
  );
}

export default CostumeDetails;
