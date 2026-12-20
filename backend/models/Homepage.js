
const mongoose = require("mongoose");

const homepageSchema = new mongoose.Schema(
  {
    pageKey: {
      type: String,
      required: true,
      unique: true,
    },

    hero: mongoose.Schema.Types.Mixed,
    about: mongoose.Schema.Types.Mixed,
    categories: mongoose.Schema.Types.Mixed,
    featuredCostumes: mongoose.Schema.Types.Mixed,
    whyChooseUs: mongoose.Schema.Types.Mixed,
    howItWorks: mongoose.Schema.Types.Mixed,
    enquiryBanner: mongoose.Schema.Types.Mixed,
  },
  {
    timestamps: true,
    strict: false,
  }
);

module.exports = mongoose.model(
  "Homepage",
  homepageSchema,
  "homepages"
);
