
const Homepage = require("../models/Homepage");

const getHomepage = async (req, res) => {
  try {
    const homepage = await Homepage.findOne({
      pageKey: "home",
    });

    if (!homepage) {
      return res.status(404).json({
        success: false,
        message: "Homepage not found",
      });
    }

    res.status(200).json({
      success: true,
      data: homepage,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = { getHomepage };
