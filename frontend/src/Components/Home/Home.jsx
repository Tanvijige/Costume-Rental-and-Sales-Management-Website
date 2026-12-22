import React from "react";

import Hero from "./Sections/Hero/Hero";
import About from "./Sections/About/About";
import Categories from "./Sections/Categories/Categories";
// import FeaturedCostumes from "./Sections/FeaturedCostumes/FeaturedCostumes";
import WhyChooseUs from "./Sections/WhyChooseUs/WhyChooseUs";
import HowItWorks from "./Sections/HowItWorks/HowItWorks";
import EnquiryBanner from "./Sections/EnquiryBanner/EnquiryBanner";
// import RentBuy from "../../Components/RentBuy/RentBuy";
const Home = () => {
  return (
    <main className="home-page">

      {/* SECTION 1: HERO */}
      <Hero />
      <About />
      <Categories />
      {/* <FeaturedCostumes /> */}
      <WhyChooseUs />
      <HowItWorks />
      <EnquiryBanner />

    </main>
  );
};

export default Home;
