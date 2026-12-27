
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  CalendarDays,
  ShoppingBag,
  ChevronRight,
  Check,
  Package,
  ArrowLeft,
  Layers,
} from "lucide-react";

import { getCostumeById } from "../../services/costumeService";
import { getAccessories } from "../../services/accessoryService";
import { useCart } from "../Context/CartContext";

import "./CostumeDetails.css";

function CostumeDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [costume, setCostume] = useState(null);
  const [accessories, setAccessories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedComboId, setSelectedComboId] = useState(null);
  const [addedMode, setAddedMode] = useState(null);

  useEffect(() => {
    let active = true;

    const loadCostume = async () => {
      try {
        setLoading(true);

        const data = await getCostumeById(id);

        let accessoryData = [];

        try {
          accessoryData = getAccessories();
        } catch (accessoryError) {
          console.error("Unable to load accessories:", accessoryError);
        }

        if (active) {
          setCostume(data || null);
          setAccessories(accessoryData);
          setSelectedImage(0);
          setSelectedComboId(null);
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

  // Support old single-image records and new image galleries.
  const images =
    Array.isArray(costume.images) && costume.images.length > 0
      ? costume.images
      : costume.image
        ? [costume.image]
        : [];

  const currentImage = images[selectedImage] || images[0] || "";

  const availableCostumeStock = Number(
    costume.availableStock ??
    costume.availableQuantity ??
    costume.stockQuantity ??
    0
  );

  // Find the actual accessory records saved in each combo.
  const comboOptions = (Array.isArray(costume.combos) ? costume.combos : [])
    .map((combo) => {
      const accessoryIds = Array.isArray(combo.accessoryIds)
        ? combo.accessoryIds.map(String)
        : [];

      const includedAccessories = accessoryIds
        .map((accessoryId) =>
          accessories.find(
            (accessory) => String(accessory.id) === accessoryId
          )
        )
        .filter(Boolean);

      const missingAccessories =
        includedAccessories.length !== accessoryIds.length;

      const accessoryStockValues = includedAccessories.map(
        (accessory) =>
          Number(
            accessory.availableStock ??
            accessory.availableQuantity ??
            accessory.stockQuantity ??
            0
          )
      );

      const comboStock =
        accessoryStockValues.length > 0
          ? Math.min(availableCostumeStock, ...accessoryStockValues)
          : 0;

      const accessoriesAvailable = includedAccessories.every(
        (accessory) =>
          accessory.isRentAvailable !== false &&
          Number(
            accessory.availableStock ??
            accessory.availableQuantity ??
            accessory.stockQuantity ??
            0
          ) > 0
      );

      const isAvailable =
        accessoryIds.length > 0 &&
        !missingAccessories &&
        accessoriesAvailable &&
        availableCostumeStock > 0 &&
        comboStock > 0 &&
        Number(combo.rentalPrice) > 0;

      return {
        ...combo,
        accessoryIds,
        includedAccessories,
        stockQuantity: comboStock,
        isAvailable,
      };
    });

  const selectedCombo =
    comboOptions.find(
      (combo) => String(combo.id) === String(selectedComboId)
    ) || null;

  const selectedRentalPrice = selectedCombo
    ? Number(selectedCombo.rentalPrice || 0)
    : Number(costume.rentPrice || 0);

  const selectedStock = selectedCombo
    ? selectedCombo.stockQuantity
    : availableCostumeStock;

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const handleAddToCart = (mode) => {
    if (mode === "rent") {
      if (selectedCombo && !selectedCombo.isAvailable) {
        alert("One or more accessories in this combo are currently unavailable.");
        return;
      }

      if (selectedStock < 1) {
        alert("The selected costume or combo is currently unavailable.");
        return;
      }
    } else if (availableCostumeStock < 1) {
      alert("This costume is currently unavailable.");
      return;
    }

    // Combos apply to rentals. Buying always adds the costume alone.
    const combo = mode === "rent" ? selectedCombo : null;

    const rentalPrice = combo
      ? Number(combo.rentalPrice || 0)
      : Number(costume.rentPrice || 0);

    const product = {
      id: costume.id,
      itemType: "costume",
      name: costume.name,
      category: costume.category || "",
      image: costume.image || images[0] || "",
      images,

      rentalPrice,
      sellingPrice: Number(costume.salePrice || 0),

      // Deposit equals the selected rental price.
      depositPerItem: rentalPrice,

      weightKg: 1,

      stockQuantity: combo
        ? combo.stockQuantity
        : availableCostumeStock,

      availableForRent: costume.isRentAvailable,
      availableForBuy: costume.isSaleAvailable,

      // Combo information for the cart.
      comboId: combo ? combo.id : null,
      comboName: combo ? combo.name : "",
      comboAccessoryIds: combo ? combo.accessoryIds : [],
      includedAccessories: combo
        ? combo.includedAccessories.map((accessory) => accessory.name)
        : [],
      isCombo: Boolean(combo),
    };

    const result = addToCart(product, mode, 1);

    if (!result?.success) {
      alert(result?.message || "Unable to add this item to cart.");
      return;
    }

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
              <img src={currentImage} alt={costume.name} />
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
              {availableCostumeStock > 0
                ? `${availableCostumeStock} pieces available`
                : "Currently unavailable"}
            </span>
          </div>

          {costume.ageGroup && (
            <div className="costume-details-info-row">
              <strong>Age Group:</strong>
              <span>{costume.ageGroup}</span>
            </div>
          )}

          {/* Rental Combo Selection */}
          {costume.isRentAvailable && comboOptions.length > 0 && (
            <section className="costume-combo-section">
              <div className="costume-combo-heading">
                <Layers size={20} />
                <div>
                  <h2>Choose Your Rental Option</h2>
                  <p>
                    Select the costume alone or choose a combo with included
                    accessories.
                  </p>
                </div>
              </div>

              {/* Costume Only */}
              <button
                type="button"
                className={
                  selectedComboId === null
                    ? "costume-combo-option selected"
                    : "costume-combo-option"
                }
                onClick={() => setSelectedComboId(null)}
              >
                <div className="costume-combo-option-header">
                  <div>
                    <strong>Costume Only</strong>
                    <span>No additional accessories</span>
                  </div>

                  <strong className="costume-combo-option-price">
                    {formatPrice(costume.rentPrice)}
                  </strong>
                </div>

                <div className="costume-combo-radio">
                  <span />
                </div>
              </button>

              {/* Admin-configured Combos */}
              {comboOptions.map((combo) => (
                <button
                  type="button"
                  key={combo.id}
                  disabled={!combo.isAvailable}
                  className={[
                    "costume-combo-option",
                    String(selectedComboId) === String(combo.id)
                      ? "selected"
                      : "",
                    !combo.isAvailable ? "unavailable" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => setSelectedComboId(combo.id)}
                >
                  <div className="costume-combo-option-header">
                    <div>
                      <strong>{combo.name}</strong>
                      <span>
                        {combo.includedAccessories.length} included
                        accessory/accessories
                      </span>
                    </div>

                    <strong className="costume-combo-option-price">
                      {formatPrice(combo.rentalPrice)}
                    </strong>
                  </div>

                  <div className="costume-combo-accessories">
                    {combo.includedAccessories.map((accessory) => {
                      const accessoryImage =
                        accessory.images?.[0] || accessory.image || "";

                      return (
                        <div
                          className="costume-combo-accessory"
                          key={accessory.id}
                        >
                          <div className="costume-combo-accessory-image">
                            {accessoryImage ? (
                              <img
                                src={accessoryImage}
                                alt={accessory.name}
                              />
                            ) : (
                              <span>💍</span>
                            )}
                          </div>

                          <span>{accessory.name}</span>
                        </div>
                      );
                    })}
                  </div>

                  {!combo.isAvailable && (
                    <span className="costume-combo-unavailable-text">
                      Currently unavailable
                    </span>
                  )}

                  <div className="costume-combo-radio">
                    <span />
                  </div>
                </button>
              ))}
            </section>
          )}

          {/* Prices */}
          <div className="costume-details-prices">
            {costume.isRentAvailable && (
              <div className="costume-details-price-box">
                <span>
                  {selectedCombo
                    ? `${selectedCombo.name} Rental Price`
                    : "Rental Price"}
                </span>
                <strong>{formatPrice(selectedRentalPrice)}</strong>
              </div>
            )}

            {costume.isRentAvailable && (
              <div className="costume-details-price-box">
                <span>Refundable Deposit</span>
                <strong>{formatPrice(selectedRentalPrice)}</strong>
              </div>
            )}

            {costume.isSaleAvailable && (
              <div className="costume-details-price-box">
                <span>Purchase Price</span>
                <strong>{formatPrice(costume.salePrice)}</strong>
              </div>
            )}
          </div>

          {selectedCombo && (
            <p className="costume-combo-deposit-note">
              Your selected combo includes the costume and the accessories
              shown above. The refundable deposit is equal to the combo
              rental price.
            </p>
          )}

          {/* Action Buttons */}
          <div className="costume-details-actions">
            {costume.isRentAvailable && (
              <button
                type="button"
                className="costume-details-rent-btn"
                onClick={() => handleAddToCart("rent")}
                disabled={
                  selectedCombo
                    ? !selectedCombo.isAvailable
                    : availableCostumeStock < 1
                }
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

           {costume.isSaleAvailable && !selectedCombo &&  (
              <button
                type="button"
                className="costume-details-buy-btn"
                onClick={() => handleAddToCart("buy")}
                disabled={availableCostumeStock < 1}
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
