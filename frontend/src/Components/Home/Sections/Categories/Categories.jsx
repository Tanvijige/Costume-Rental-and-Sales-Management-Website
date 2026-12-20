
import React from "react";
import "./Categories.css";
import { ArrowUpRight } from "lucide-react";

import danceImage from "../../../../assets/HomePageImages/Categories/dance.jpg";
import traditionalImage from "../../../../assets/HomePageImages/Categories/traditional.jpg";
import mythologicalImage from "../../../../assets/HomePageImages/Categories/mythological.jpg";
import historicalImage from "../../../../assets/HomePageImages/Categories/historical.jpg";
import fancyDressImage from "../../../../assets/HomePageImages/Categories/fancy-dress.jpg";
import accessoriesImage from "../../../../assets/HomePageImages/Categories/accessories.jpg";

const categories = [
  {
    id: 1,
    title: "Dance Costumes",
    description: "Graceful outfits for classical, folk and Bollywood performances.",
    image: danceImage,
  },
  {
    id: 2,
    title: "Traditional Wear",
    description: "Celebrate Indian culture with beautiful traditional outfits.",
    image: traditionalImage,
  },
  {
    id: 3,
    title: "Mythological Costumes",
    description: "Bring divine and legendary characters to life.",
    image: mythologicalImage,
  },
  {
    id: 4,
    title: "Historical Costumes",
    description: "Explore the royal looks of India's glorious history.",
    image: historicalImage,
  },
  {
    id: 5,
    title: "Fancy Dress",
    description: "Creative costumes for school events and competitions.",
    image: fancyDressImage,
  },
  {
    id: 6,
    title: "Accessories & Props",
    description: "Complete every look with jewellery, crowns and props.",
    image: accessoriesImage,
  },
];

const Categories = () => {
  return (
    <section className="categories-section" id="categories">
      <div className="categories-container">

        <div className="categories-heading">
          <span className="categories-label">OUR COLLECTIONS</span>

          <h2>
            Explore Our <span>Categories</span>
          </h2>

          <p>
            From traditional celebrations to spectacular stage performances,
            discover the perfect costume for every occasion.
          </p>
        </div>

        <div className="categories-grid">
          {categories.map((category) => (
            <div className="category-card" key={category.id}>

              <img
                src={category.image}
                alt={category.title}
                loading="lazy"
              />

              <div className="category-content">
                <h3>{category.title}</h3>

                <p>{category.description}</p>

                <button className="category-link">
                  Explore Collection
                  <ArrowUpRight size={18} />
                </button>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default Categories;
