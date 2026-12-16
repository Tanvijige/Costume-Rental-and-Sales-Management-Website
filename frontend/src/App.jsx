
import React from "react";
import Navbar from "./components/Navbar/Navbar";

function App() {
  return (
    <>
      <Navbar />

      <main>
        <section id="home">
          <h1>Welcome to Kamdhenu Drama</h1>
          <p>Your destination for costumes, rentals and celebrations.</p>
        </section>

        <section id="costumes">
          <h2>Explore Costumes</h2>
        </section>

        <section id="categories">
          <h2>Our Categories</h2>
        </section>

        <section id="rent-buy">
          <h2>Rent or Buy Costumes</h2>
        </section>

        <section id="about">
          <h2>About Us</h2>
        </section>

        <section id="contact">
          <h2>Contact Us</h2>
        </section>
      </main>
    </>
  );
}

export default App;
