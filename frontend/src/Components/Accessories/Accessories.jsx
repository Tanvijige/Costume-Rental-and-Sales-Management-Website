
import React, { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, Package, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getAccessories } from "../../services/accessoryService";

import "./Accessories.css";

function Accessories() {
  const navigate = useNavigate();

  const [accessories, setAccessories] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedMode, setSelectedMode] = useState("All");
  const [loading, setLoading] = useState(true);

  const loadAccessories = async () => {
    try {
      setLoading(true);
      const data = await getAccessories();
      setAccessories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading accessories:", error);
      setAccessories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccessories();

    const handleUpdate = () => loadAccessories();

    window.addEventListener("kamdhenu-accessories-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener(
        "kamdhenu-accessories-updated",
        handleUpdate
      );
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  // Get categories dynamically from accessories.
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(
        accessories
          .map((item) => item.category?.trim())
          .filter(Boolean)
      ),
    ];

    return ["All", ...uniqueCategories.sort()];
  }, [accessories]);

  // Search and filter accessories.
  const filteredAccessories = useMemo(() => {
    return accessories.filter((item) => {
      const matchesSearch =
        item.name?.toLowerCase().includes(search.toLowerCase()) ||
        item.category?.toLowerCase().includes(search.toLowerCase()) ||
        item.description?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" ||
        item.category === selectedCategory;

      const matchesMode =
        selectedMode === "All" ||
        (selectedMode === "Rent" && item.isRentAvailable) ||
        (selectedMode === "Buy" && item.isBuyAvailable);

      return matchesSearch && matchesCategory && matchesMode;
    });
  }, [accessories, search, selectedCategory, selectedMode]);

  const getImage = (item) => {
    if (item.images?.length > 0) {
      return item.images[0];
    }

    return item.image || "";
  };

  return (
    <div className="accessories-page">

      {/* Hero Section */}
      <section className="accessories-hero">
        <div className="accessories-hero-content">
          <span className="accessories-eyebrow">
            COMPLETE YOUR LOOK
          </span>

          <h1>
            Accessories Collection
          </h1>

          <p>
            Discover beautiful jewellery, crowns, props and more
            to make every performance special.
          </p>

          <button
            type="button"
            onClick={() =>
              document
                .getElementById("accessories-collection")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Explore Collection
          </button>
        </div>
      </section>

      {/* Collection */}
      <section
        className="accessories-collection"
        id="accessories-collection"
      >
        <div className="accessories-heading">
          <div>
            <span className="accessories-eyebrow">
              EXPLORE OUR COLLECTION
            </span>

            <h2>Find Your Perfect Accessories</h2>

            <p>
              Choose accessories for your costumes, celebrations
              and performances.
            </p>
          </div>

          <span className="accessories-count">
            {filteredAccessories.length} Items
          </span>
        </div>

        {/* Search */}
        <div className="accessories-toolbar">

          <div className="accessories-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search accessories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="accessories-mode-filter">
            <SlidersHorizontal size={18} />

            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
            >
              <option value="All">Rent & Buy</option>
              <option value="Rent">Rent Only</option>
              <option value="Buy">Buy Only</option>
            </select>
          </div>
        </div>

        {/* Categories */}
        <div className="accessories-categories">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              className={
                selectedCategory === category
                  ? "accessory-category active"
                  : "accessory-category"
              }
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="accessories-message">
            <RefreshCw size={28} className="loading-icon" />
            <p>Loading accessories...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredAccessories.length === 0 && (
          <div className="accessories-message">
            <Package size={42} />

            <h3>No Accessories Found</h3>

            <p>
              {accessories.length === 0
                ? "Our accessories collection is being updated. Please check again soon."
                : "Try changing your search or filters."}
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("All");
                setSelectedMode("All");
              }}
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Accessories Grid */}
        {!loading && filteredAccessories.length > 0 && (
          <div className="accessories-grid">
            {filteredAccessories.map((item) => (
              <article
                className="accessory-card"
                key={item.id}
                onClick={() =>
                  navigate(`/accessories/${item.id}`)
                }
              >
                <div className="accessory-card-image">
                  {getImage(item) ? (
                    <img
                      src={getImage(item)}
                      alt={item.name}
                      loading="lazy"
                    />
                  ) : (
                    <div className="accessory-no-image">
                      <Package size={42} />
                      <span>No Image</span>
                    </div>
                  )}

                  <span className="accessory-card-category">
                    {item.category}
                  </span>
                </div>

                <div className="accessory-card-content">
                  <h3>{item.name}</h3>

                  <p className="accessory-description">
                    {item.description || "Explore this accessory."}
                  </p>

                  <div className="accessory-prices">
                    {item.isRentAvailable && (
                      <div>
                        <span>Rent</span>
                        <strong>
                          {item.rentalPrice != null
                            ? `₹${item.rentalPrice}`
                            : "Price on request"}
                        </strong>
                      </div>
                    )}

                    {item.isBuyAvailable && (
                      <div>
                        <span>Buy</span>
                        <strong>
                          {item.sellingPrice != null
                            ? `₹${item.sellingPrice}`
                            : "Price on request"}
                        </strong>
                      </div>
                    )}
                  </div>

                  <div className="accessory-card-footer">
                    <span className="accessory-stock">
                      {item.availableStock > 0
                        ? `${item.availableStock} Available`
                        : "Currently Unavailable"}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/accessories/${item.id}`);
                      }}
                    >
                      View Details →
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Accessories;
