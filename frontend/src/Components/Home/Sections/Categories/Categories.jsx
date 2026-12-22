
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import "./Categories.css";

import HomeCostumeCard from "./HomeCostumeCard";
import EnquiryForm from "../../../Costumes/Components/EnquiryForm";

import {
  getCostumes,
  COSTUMES_UPDATED,
} from "../../../../services/costumeService";

import {
  getCategories,
  CATEGORIES_UPDATED_EVENT,
} from "../../../../services/categoryService";

function Categories() {
  const [costumes, setCostumes] = useState([]);
  const [adminCategories, setAdminCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const [costumeData, categoryData] = await Promise.all([
          getCostumes(),
          getCategories(),
        ]);

        if (isMounted) {
          setCostumes(costumeData || []);
          setAdminCategories(categoryData || []);
        }
      } catch (error) {
        console.error("Unable to load Home Page collections:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    window.addEventListener(COSTUMES_UPDATED, loadData);
    window.addEventListener(CATEGORIES_UPDATED_EVENT, loadData);
    window.addEventListener("storage", loadData);

    return () => {
      isMounted = false;

      window.removeEventListener(COSTUMES_UPDATED, loadData);
      window.removeEventListener(CATEGORIES_UPDATED_EVENT, loadData);
      window.removeEventListener("storage", loadData);
    };
  }, []);

  // Combine admin categories and categories used by costumes.
  const categories = useMemo(() => {
    const categoryNames = [
      ...adminCategories,
      ...costumes.map((costume) => costume.category),
    ].filter(
      (category) =>
        typeof category === "string" && category.trim() !== ""
    );

    const uniqueCategories = new Map();

    categoryNames.forEach((category) => {
      const normalized = category.trim().toLowerCase();

      if (!uniqueCategories.has(normalized)) {
        uniqueCategories.set(normalized, category.trim());
      }
    });

    return Array.from(uniqueCategories.values());
  }, [adminCategories, costumes]);

  // Group costumes by category and show only four per category.
  const groupedCategories = useMemo(() => {
    return categories
      .map((category) => {
        const categoryCostumes = costumes.filter(
          (costume) =>
            costume.category?.trim().toLowerCase() ===
            category.trim().toLowerCase()
        );

        return {
          name: category,
          totalCount: categoryCostumes.length,
          costumes: categoryCostumes.slice(0, 4),
        };
      })
      .filter((category) => category.costumes.length > 0);
  }, [categories, costumes]);

  const handleEnquiry = (costume, type) => {
    setSelectedEnquiry({
      costume,
      selectedType: type,
    });
  };

  const handleCloseEnquiry = () => {
    setSelectedEnquiry(null);
  };

  const handleSubmit = (formData) => {
    const costume = selectedEnquiry?.costume;

    const enquiryMessage = `
Hello Kamdhenu Drama,

I am interested in the following costume:

Costume: ${costume?.name || ""}
Category: ${costume?.category || ""}
Enquiry Type: ${selectedEnquiry?.selectedType || "Enquiry"}

Name: ${formData?.name || ""}
Phone: ${formData?.phone || ""}
Message: ${formData?.message || ""}

Please share more details.
    `.trim();

    const whatsappNumber = "91XXXXXXXXXX";

    const whatsappURL = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      enquiryMessage
    )}`;

    window.open(whatsappURL, "_blank");
  };

  return (
    <section className="categories-section" id="categories">
      <div className="categories-container">

        <div className="categories-heading">
          <span className="categories-label">
            OUR COLLECTIONS
          </span>

          <h2>
            Explore Our <span>Costume Collections</span>
          </h2>

          <p>
            Discover beautiful costumes for school functions,
            cultural events, dance performances and special occasions.
          </p>
        </div>

        {loading ? (
          <div className="home-categories-message">
            Loading costume collections...
          </div>
        ) : groupedCategories.length === 0 ? (
          <div className="home-categories-message">
            No costumes are available at the moment.
            Please check back soon!
          </div>
        ) : (
          <div className="home-categories-list">
            {groupedCategories.map((category) => (
              <div
                className="home-category-group"
                key={category.name.toLowerCase()}
              >
                <div className="home-category-heading">
                  <div>
                    <span className="home-category-label">
                      DISCOVER COLLECTION
                    </span>

                    <h3>{category.name}</h3>

                    <p>
                      {category.totalCount}{" "}
                      {category.totalCount === 1
                        ? "costume"
                        : "costumes"}{" "}
                      available in this collection
                    </p>
                  </div>

                  <Link
                    to={`/costumes?category=${encodeURIComponent(
                      category.name
                    )}`}
                    className="home-explore-category-btn"
                  >
                    Explore Collection
                    <span>↗</span>
                  </Link>
                </div>

                <div className="home-category-costume-grid">
                  {category.costumes.map((costume) => (
                    <HomeCostumeCard
                      key={costume.id}
                      costume={costume}
                      onEnquire={handleEnquiry}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {selectedEnquiry && (
        <div
          className="home-category-modal-overlay"
          onClick={handleCloseEnquiry}
        >
          <div
            className="home-category-enquiry-modal"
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
    </section>
  );
}

export default Categories;
