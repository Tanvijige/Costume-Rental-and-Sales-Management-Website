
import dummyCostumes from "../data/dummyCostumes";

// Fetch all costumes
export const getCostumes = async () => {
  try {
    // Currently using dummy data
    return dummyCostumes;
  } catch (error) {
    console.error("Error fetching costumes:", error);
    throw error;
  }
};

// Fetch a single costume using its ID
export const getCostumeById = async (id) => {
  try {
    const costume = dummyCostumes.find(
      (item) => item.id === Number(id)
    );

    return costume || null;
  } catch (error) {
    console.error("Error fetching costume:", error);
    throw error;
  }
};

// Fetch costumes available for rent
export const getRentCostumes = async () => {
  const costumes = await getCostumes();

  return costumes.filter(
    (item) => item.availableForRent
  );
};

// Fetch costumes available for purchase
export const getBuyCostumes = async () => {
  const costumes = await getCostumes();

  return costumes.filter(
    (item) => item.availableForBuy
  );
};
