
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ShoppingBag,
  Package,
  Minus,
  Plus,
  CheckCircle,
} from "lucide-react";

import { getAccessories } from "../../services/accessoryService";
import { useCart } from "../Context/CartContext";

import "./AccessoryDetails.css";

function AccessoryDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [accessory, setAccessory] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [selectedMode, setSelectedMode] = useState("rent");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadAccessory = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAccessories();
        const found = data.find((item) => String(item.id) === String(id));

        if (!isMounted) return;

        if (!found) {
          setAccessory(null);
          setError("This accessory could not be found.");
          return;
        }

        setAccessory(found);

        const images =
          Array.isArray(found.images) && found.images.length > 0
            ? found.images
            : found.image
              ? [found.image]
              : [];

        setSelectedImage(images[0] || "");

        if (found.isRentAvailable) {
          setSelectedMode("rent");
        } else if (found.isBuyAvailable) {
          setSelectedMode("buy");
        }
      } catch (err) {
        console.error("Error loading accessory:", err);

        if (isMounted) {
          setError("Unable to load this accessory. Please try again.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadAccessory();

    const handleUpdate = () => loadAccessory();

    window.addEventListener("kamdhenu-accessories-updated", handleUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener(
        "kamdhenu-accessories-updated",
        handleUpdate
      );
    };
  }, [id]);

  const images = useMemo(() => {
    if (!accessory) return [];

    if (Array.isArray(accessory.images) && accessory.images.length > 0) {
      return accessory.images;
    }

    return accessory.image ? [accessory.image] : [];
  }, [accessory]);

  const availableStock = Math.max(
    0,
    Number(accessory?.availableStock ?? accessory?.availableQuantity ?? 0)
  );

  const isRentAvailable = Boolean(accessory?.isRentAvailable);
  const isBuyAvailable = Boolean(accessory?.isBuyAvailable);
  const isAvailable = availableStock > 0;

  const unitPrice =
    selectedMode === "rent"
      ? Number(accessory?.rentalPrice || 0)
      : Number(accessory?.sellingPrice || 0);

  const canAddToCart =
    isAvailable &&
    ((selectedMode === "rent" && isRentAvailable) ||
      (selectedMode === "buy" && isBuyAvailable)) &&
    unitPrice > 0;

  const handleAddToCart = () => {
    if (!accessory || !canAddToCart) return;

    try {
      const product = {
        id: accessory.id,
        itemType: "accessory",
        name: accessory.name,
        category: accessory.category,
        image: images[0] || "",
        images,
        mode: selectedMode,
        rentalPrice: Number(accessory.rentalPrice || 0),
        sellingPrice: Number(accessory.sellingPrice || 0),
        depositPerItem:
          selectedMode === "rent"
            ? Number(accessory.rentalPrice || 0)
            : 0,
        weightKg: 0,
        stockQuantity: availableStock,
        availableForRent: isRentAvailable,
        availableForBuy: isBuyAvailable,
      };

      addToCart(product, selectedMode, quantity);

      setSuccessMessage("Accessory added to your cart!");
      window.scrollTo({ top: 0, behavior: "smooth" });

      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err.message || "Unable to add this accessory to your cart.");
    }
  };

  if (loading) {
    return (
      <div className="accessory-details-message">
        <Package size={35} />
        <p>Loading accessory details...</p>
      </div>
    );
  }

  if (!accessory) {
    return (
      <div className="accessory-details-message">
        <Package size={45} />
        <h2>Accessory Not Found</h2>
        <p>{error || "This accessory may have been removed."}</p>

        <button type="button" onClick={() => navigate("/accessories")}>
          <ArrowLeft size={17} />
          Back to Accessories
        </button>
      </div>
    );
  }

  return (
    <main className="accessory-details-page">
      <div className="accessory-details-container">

        <button
          type="button"
          className="accessory-back-button"
          onClick={() => navigate("/accessories")}
        >
          <ArrowLeft size={18} />
          Back to Accessories
        </button>

        {successMessage && (
          <div className="accessory-success-message">
            <CheckCircle size={19} />
            {successMessage}
            <button
              type="button"
              onClick={() => navigate("/cart")}
            >
              View Cart
            </button>
          </div>
        )}

        <div className="accessory-details-layout">

          {/* Image Gallery */}
          <section className="accessory-gallery">
            <div className="accessory-main-image">
              {selectedImage ? (
                <img src={selectedImage} alt={accessory.name} />
              ) : (
                <div className="accessory-gallery-placeholder">
                  <Package size={60} />
                  <span>No Image Available</span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="accessory-thumbnail-list">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={`${image}-${index}`}
                    className={
                      selectedImage === image
                        ? "accessory-thumbnail active"
                        : "accessory-thumbnail"
                    }
                    onClick={() => setSelectedImage(image)}
                    aria-label={`View image ${index + 1}`}
                  >
                    <img src={image} alt={`${accessory.name} ${index + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Accessory Information */}
          <section className="accessory-details-info">
            <span className="accessory-details-category">
              {accessory.category}
            </span>

            <h1>{accessory.name}</h1>

            <p className="accessory-details-description">
              {accessory.description || "A beautiful accessory for your special occasion."}
            </p>

            <div className="accessory-stock-info">
              <Package size={18} />
              {isAvailable
                ? `${availableStock} pieces currently available`
                : "Currently out of stock"}
            </div>

            <div className="accessory-details-divider" />

            <h3>Choose Your Option</h3>

            <div className="accessory-mode-options">
              {isRentAvailable && (
                <button
                  type="button"
                  className={
                    selectedMode === "rent"
                      ? "accessory-mode-option active"
                      : "accessory-mode-option"
                  }
                  onClick={() => setSelectedMode("rent")}
                >
                  <span>Rent</span>
                  <strong>
                    {accessory.rentalPrice != null
                      ? `₹${accessory.rentalPrice}`
                      : "Price on request"}
                  </strong>
                </button>
              )}

              {isBuyAvailable && (
                <button
                  type="button"
                  className={
                    selectedMode === "buy"
                      ? "accessory-mode-option active"
                      : "accessory-mode-option"
                  }
                  onClick={() => setSelectedMode("buy")}
                >
                  <span>Buy</span>
                  <strong>
                    {accessory.sellingPrice != null
                      ? `₹${accessory.sellingPrice}`
                      : "Price on request"}
                  </strong>
                </button>
              )}
            </div>

            {selectedMode === "rent" && isRentAvailable && (
              <p className="accessory-price-note">
                Rental deposit is calculated using the rental price.
              </p>
            )}

            <div className="accessory-details-divider" />

            <div className="accessory-quantity-row">
              <span>Quantity</span>

              <div className="accessory-quantity-control">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>

                <span>{quantity}</span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((prev) => Math.min(availableStock, prev + 1))
                  }
                  disabled={quantity >= availableStock}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="accessory-price-total">
              <span>
                {selectedMode === "rent" ? "Rental Total" : "Purchase Total"}
              </span>
              <strong>
                ₹{(unitPrice * quantity).toLocaleString("en-IN")}
              </strong>
            </div>

            {error && (
              <p className="accessory-details-error">{error}</p>
            )}

            <button
              type="button"
              className="accessory-add-cart-button"
              onClick={handleAddToCart}
              disabled={!canAddToCart || quantity > availableStock}
            >
              <ShoppingBag size={19} />
              {!isAvailable
                ? "Currently Unavailable"
                : unitPrice <= 0
                  ? "Price on Request"
                  : "Add to Cart"}
            </button>

            <p className="accessory-details-note">
              Final availability will be checked when your booking is confirmed.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

export default AccessoryDetails;
