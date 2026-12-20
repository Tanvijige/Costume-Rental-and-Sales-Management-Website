
import React from "react";
import {
  Search,
  SlidersHorizontal,
  X
} from "lucide-react";

import "./FilterBar.css";

const FilterBar = ({
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
  selectedType,
  setSelectedType,
  categories = []
}) => {

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCategory("All");
    setSelectedType("All");
  };

  return (
    <section className="costume-filter-section">

      {/* Filter Heading */}
      <div className="filter-heading">

        <div className="filter-heading-title">
          <SlidersHorizontal size={20} />
          <h3>Find Your Costume</h3>
        </div>

        <button
          type="button"
          className="clear-filter-btn"
          onClick={clearFilters}
        >
          <X size={15} />
          Clear Filters
        </button>

      </div>

      <div className="costume-filter-controls">

        {/* Search */}
        <div className="costume-search-box">

          <Search size={19} />

          <input
            type="text"
            placeholder="Search costume by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

        </div>

        {/* Category Filter */}
        <div className="filter-select-group">

          <label htmlFor="costume-category">
            Category
          </label>

          <select
            id="costume-category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="All">All Categories</option>

            {categories
              .filter((category) => category !== "All")
              .map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}

          </select>

        </div>

        {/* Rent / Buy Filter */}
        <div className="filter-select-group">

          <label htmlFor="costume-type">
            Availability
          </label>

          <select
            id="costume-type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="All">Rent & Buy</option>
            <option value="Rent">Available for Rent</option>
            <option value="Buy">Available for Buy</option>
            <option value="Both">Available for Both</option>
          </select>

        </div>

      </div>
    </section>
  );
};

export default FilterBar;
