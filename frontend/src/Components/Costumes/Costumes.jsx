
import React, { useMemo, useState } from "react";
import "./Costumes.css";

import CostumeCard from "./Components/CostumeCard";
import FilterBar from "./Components/FilterBar";
import EnquiryForm from "./Components/EnquiryForm";

// Sample costume data.
// Later, this data will come from the Admin Panel and database.

const costumeList = [
  {
    id: 1,
    name: "Shivaji Maharaj",
    category: "Historical",
    rentPrice: 400,
    salePrice: 1200,
    availableQuantity: 120,
    ageGroup: "5–12 years",
    icon: "👑",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
  {
    id: 2,
    name: "Lord Krishna",
    category: "Mythological",
    rentPrice: 350,
    salePrice: 950,
    availableQuantity: 80,
    ageGroup: "4–12 years",
    icon: "🦚",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
  {
    id: 3,
    name: "Bharatanatyam",
    category: "Dance",
    rentPrice: 500,
    salePrice: 1500,
    availableQuantity: 45,
    ageGroup: "6–15 years",
    icon: "💃",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
  {
    id: 4,
    name: "Garba / Dandiya",
    category: "Traditional",
    rentPrice: 450,
    salePrice: 1100,
    availableQuantity: 65,
    ageGroup: "5–15 years",
    icon: "✨",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
  {
    id: 5,
    name: "Maharani",
    category: "Historical",
    rentPrice: 400,
    salePrice: 1300,
    availableQuantity: 30,
    ageGroup: "5–12 years",
    icon: "👸",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
  {
    id: 6,
    name: "Radha",
    category: "Mythological",
    rentPrice: 350,
    salePrice: 1000,
    availableQuantity: 55,
    ageGroup: "4–12 years",
    icon: "🌸",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
  {
    id: 7,
    name: "Freedom Fighter",
    category: "Historical",
    rentPrice: 300,
    salePrice: 900,
    availableQuantity: 40,
    ageGroup: "5–14 years",
    icon: "🇮🇳",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
  {
    id: 8,
    name: "Fancy Dress",
    category: "Fancy Dress",
    rentPrice: 250,
    salePrice: 700,
    availableQuantity: 35,
    ageGroup: "3–10 years",
    icon: "🎭",
    isRentAvailable: true,
    isSaleAvailable: true,
  },
];

const categories = [
  "All",
  "Historical",
  "Mythological",
  "Traditional",
  "Dance",
  "Fancy Dress",
];

function Costumes() {
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedType, setSelectedType] = useState("All");

  // Enquiry modal state
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);

  // Filter costumes
  const filteredCostumes = useMemo(() => {
    return costumeList.filter((costume) => {
      const matchesSearch =
        costume.name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" ||
        costume.category === selectedCategory;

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
  }, [searchTerm, selectedCategory, selectedType]);

  // Open enquiry form
  const handleEnquiry = (costume, type) => {
    setSelectedEnquiry({
      costume,
      selectedType: type,
    });
  };

  // Close enquiry form
  const handleCloseEnquiry = () => {
    setSelectedEnquiry(null);
  };

  // Submit enquiry to WhatsApp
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

    // Replace with your actual WhatsApp business number.
    // Include country code, without + or spaces.
    const whatsappNumber = "91XXXXXXXXXX";

    const whatsappURL = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      enquiryMessage
    )}`;

    window.open(whatsappURL, "_blank");
  };

  return (
    <div className="costumes-page">

      {/* ================= HERO SECTION ================= */}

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

      {/* ================= COSTUME COLLECTION ================= */}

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

        {/* Search and Filters */}

        <FilterBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedType={selectedType}
          setSelectedType={setSelectedType}
          categories={categories}
        />

        {/* Costume Cards */}

        <div className="costume-grid">

          {filteredCostumes.map((costume) => (
            <CostumeCard
              key={costume.id}
              costume={costume}
              onEnquire={handleEnquiry}
            />
          ))}

        </div>

        {/* No Results */}

        {filteredCostumes.length === 0 && (
          <p className="no-costumes">
            No costumes found. Try another search or category.
          </p>
        )}

      </section>

      {/* ================= ENQUIRY FORM MODAL ================= */}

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
