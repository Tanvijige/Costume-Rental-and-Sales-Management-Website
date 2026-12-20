
import React from "react";
import "./FeaturedCostumes.css";
import { ArrowUpRight, MessageCircle } from "lucide-react";

import shivajiImage from "../../../../assets/HomePageImages/featured/shivaji.jpg";
import krishnaImage from "../../../../assets/HomePageImages/featured/krishna.jpg";
import bharatanatyamImage from "../../../../assets/HomePageImages/featured/bharatanatyam.jpg";
import garbaImage from "../../../../assets/HomePageImages/featured/garba.jpg";

const costumes = [
  {
    id: 1,
    name: "Shivaji Maharaj Costume",
    category: "Historical Costume",
    image: shivajiImage,
  },
  {
    id: 2,
    name: "Lord Krishna Costume",
    category: "Mythological Costume",
    image: krishnaImage,
  },
  {
    id: 3,
    name: "Bharatanatyam Costume",
    category: "Dance Costume",
    image: bharatanatyamImage,
  },
  {
    id: 4,
    name: "Garba / Dandiya Costume",
    category: "Traditional Costume",
    image: garbaImage,
  },
];

const FeaturedCostumes = () => {
  return (
    <section className="featured-section" id="featured">
      <div className="featured-container">

        <div className="featured-heading">
          <span>OUR SPECIAL COLLECTION</span>
          <h2>
            Featured <span>Costumes</span>
          </h2>
          <p>
            Discover our popular costume collections,
            perfect for every performance and celebration.
          </p>
        </div>

        <div className="featured-grid">
          {costumes.map((costume) => (
            <div className="featured-card" key={costume.id}>

              <div className="featured-image">
                <img
                  src={costume.image}
                  alt={costume.name}
                  loading="lazy"
                />

                <span className="featured-tag">
                  Featured
                </span>
              </div>

              <div className="featured-details">
                <span className="featured-category">
                  {costume.category}
                </span>

                <h3>{costume.name}</h3>

                <div className="featured-actions">
                  <button className="view-details">
                    View Details
                    <ArrowUpRight size={17} />
                  </button>

                  <button className="enquire-button">
                    <MessageCircle size={17} />
                    Enquire
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>

        <div className="featured-bottom">
          <p>Looking for something special?</p>

          <button>
            Explore All Costumes
            <ArrowUpRight size={18} />
          </button>
        </div>

      </div>
    </section>
  );
};

export default FeaturedCostumes;