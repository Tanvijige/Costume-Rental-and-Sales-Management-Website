
import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import "./Costumes.css";

import CostumeCard from "./Components/CostumeCard";
import FilterBar from "./Components/FilterBar";
import EnquiryForm from "./Components/EnquiryForm";

import {
  getCostumes,
  COSTUMES_UPDATED,
} from "../../services/costumeService";

import {
  getCategories,
  CATEGORIES_UPDATED_EVENT,
} from "../../services/categoryService";

function Costumes() {
  // Read category from URL.
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryFromUrl = searchParams.get("category");

  const [costumeList, setCostumeList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dynamic categories from Admin.
  const [adminCategories, setAdminCategories] = useState([]);

  // Search and filter states.
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedCategory, setSelectedCategory] = useState(
    categoryFromUrl || "All"
  );

  const [selectedType, setSelectedType] = useState("All");

  // Enquiry modal state.
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);

  // Sync selected category whenever URL changes.
  useEffect(() => {
    setSelectedCategory(categoryFromUrl || "All");
  }, [categoryFromUrl]);

  // Load costumes from shared service.
  useEffect(() => {
    const loadCostumes = async () => {
      try {
        const costumes = await getCostumes();
        setCostumeList(costumes);
      } catch (error) {
        console.error("Unable to load costumes:", error);
        setCostumeList([]);
      } finally {
        setLoading(false);
      }
    };

    loadCostumes();

    // Refresh if Admin changes costumes in the same tab.
    window.addEventListener(COSTUMES_UPDATED, loadCostumes);

    // Refresh if localStorage changes in another browser tab.
    window.addEventListener("storage", loadCostumes);

    return () => {
      window.removeEventListener(COSTUMES_UPDATED, loadCostumes);
      window.removeEventListener("storage", loadCostumes);
    };
  }, []);

  // Load categories created in Admin.
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await getCategories();
        setAdminCategories(data);
      } catch (error) {
        console.error("Unable to load categories:", error);
        setAdminCategories([]);
      }
    };

    loadCategories();

    // Refresh when Admin adds, edits, or deletes a category.
    window.addEventListener(
      CATEGORIES_UPDATED_EVENT,
      loadCategories
    );

    window.addEventListener("storage", loadCategories);

    return () => {
      window.removeEventListener(
        CATEGORIES_UPDATED_EVENT,
        loadCategories
      );

      window.removeEventListener("storage", loadCategories);
    };
  }, []);

  // Combine Admin categories with categories already used by costumes.
  const categories = useMemo(() => {
    const availableCategories = costumeList
      .map((costume) => costume.category)
      .filter(Boolean);

    const allCategories = [
      ...adminCategories,
      ...availableCategories,
    ];

    // Remove duplicate category names.
    const uniqueCategories = [
      ...new Map(
        allCategories.map((category) => [
          category.toLowerCase(),
          category,
        ])
      ).values(),
    ];

    return ["All", ...uniqueCategories];
  }, [adminCategories, costumeList]);

  // Filter costumes.
  const filteredCostumes = useMemo(() => {
    return costumeList.filter((costume) => {
      const matchesSearch = costume.name
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" ||
        costume.category?.toLowerCase() ===
          selectedCategory.toLowerCase();

      let matchesType = true;

      if (selectedType === "Rent") {
        matchesType = costume.isRentAvailable;
      } else if (selectedType === "Buy") {
        matchesType = costume.isSaleAvailable;
      } else if (selectedType === "Both") {
        matchesType =
          costume.isRentAvailable && costume.isSaleAvailable;
      }

      return matchesSearch && matchesCategory && matchesType;
    });
  }, [costumeList, searchTerm, selectedCategory, selectedType]);

  // Update category filter and URL.
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);

    const newParams = new URLSearchParams(searchParams);

    if (category === "All") {
      newParams.delete("category");
    } else {
      newParams.set("category", category);
    }

    setSearchParams(newParams);
  };

  // Open enquiry form.
  const handleEnquiry = (costume, type) => {
    setSelectedEnquiry({
      costume,
      selectedType: type,
    });
  };

  // Close enquiry form.
  const handleCloseEnquiry = () => {
    setSelectedEnquiry(null);
  };

  // Submit enquiry to WhatsApp.
  const handleSubmit = (formData) => {
    const enquiryMessage = `
Hello Kamdhenu Drama!

I want to enquire about a costume.

Customer Details:
Name: ${formData.name}
Phone: ${formData.phone}
Email: ${formData.email || "Not provided"}
Organization: ${formData.organization || "Not provided"}

Event Details:
Event: ${formData.eventName || "Not provided"}
Event Date: ${formData.eventDate || "Not provided"}

Costume Details:
Costume: ${formData.costumeName}
Requirement: ${formData.requirementType}
Quantity: ${formData.quantity}
Age Group: ${formData.ageGroup || "Not provided"}

Additional Message:
${formData.message || "No additional message"}
`;

    // Replace this with your actual WhatsApp business number.
    const whatsappNumber = "91XXXXXXXXXX";

    const whatsappURL = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      enquiryMessage
    )}`;

    window.open(whatsappURL, "_blank");
  };

  return (
    <div className="costumes-page">

      {/* HERO SECTION */}

      <section className="costumes-hero">
        <div className="costumes-hero-content">

          <span className="costumes-tag">
            KAMDHENU DRAMA
          </span>

          <h1>Explore Our Costume Collection</h1>

          <p>
            Discover beautiful costumes for school functions,
            annual days, festivals, dance performances and special events.
          </p>

          <a
            href="#costume-collection"
            className="costumes-hero-btn"
          >
            Explore Costumes
          </a>

        </div>
      </section>

      {/* COSTUME COLLECTION */}

      <section
        className="costume-collection"
        id="costume-collection"
      >

        <div className="costume-section-heading">

          <span>OUR COLLECTION</span>

          <h2>Find Your Perfect Costume</h2>

          <p>
            Explore our collection and choose whether you want to rent or buy.
          </p>

        </div>

        {/* SEARCH AND FILTERS */}

        <FilterBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedCategory={selectedCategory}
          setSelectedCategory={handleCategoryChange}
          selectedType={selectedType}
          setSelectedType={setSelectedType}
          categories={categories}
        />

        {/* LOADING STATE */}

        {loading ? (
          <p className="no-costumes">
            Loading costumes...
          </p>
        ) : (
          <>
            {/* COSTUME CARDS */}

            <div className="costume-grid">

              {filteredCostumes.map((costume) => (
                <CostumeCard
                  key={costume.id}
                  costume={costume}
                  onEnquire={handleEnquiry}
                />
              ))}

            </div>

            {/* NO RESULTS */}

            {filteredCostumes.length === 0 && (
              <p className="no-costumes">
                No costumes found. Try another search or category.
              </p>
            )}
          </>
        )}

      </section>

      {/* ENQUIRY FORM MODAL */}

      {selectedEnquiry && (
        <div
          className="costume-modal-overlay"
          onClick={handleCloseEnquiry}
        >

          <div
            className="costume-enquiry-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <EnquiryForm
              costume={selectedEnquiry.costume}
              selectedType={selectedEnquiry.selectedType}
              onSubmit={handleSubmit}
              onClose={handleCloseEnquiry}
            />

          </div>

        </div>
      )}

    </div>
  );
}

export default Costumes;
