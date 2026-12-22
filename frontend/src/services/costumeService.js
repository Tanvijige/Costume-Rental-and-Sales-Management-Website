
import dummyCostumes from "../data/dummyCostumes";

const COSTUMES_STORAGE_KEY = "kamdhenu-costumes";

const INVENTORY_MIGRATION_KEY = "kamdhenu-inventory-migration-v1";

export const COSTUMES_UPDATED_EVENT = "kamdhenu-costumes-updated";

// Keep old and new property names compatible.
const normalizeCostume = (costume) => {
  const rentPrice = Number(
    costume.rentPrice ?? costume.rentalPrice ?? 0
  );

  const salePrice = Number(
    costume.salePrice ?? costume.sellingPrice ?? 0
  );

  // Existing inventory fields must always be preserved.
  // For a newly added costume, use its initial quantity.
  const initialStock = Number(
    costume.availableQuantity ?? costume.stockQuantity ?? 0
  );

  const totalStock = Number(
    costume.totalStock ?? initialStock
  );

  const availableStock = Number(
    costume.availableStock ?? initialStock
  );

  const reservedStock = Number(costume.reservedStock ?? 0);
  const rentedStock = Number(costume.rentedStock ?? 0);
  const damagedStock = Number(costume.damagedStock ?? 0);
  const missingStock = Number(costume.missingStock ?? 0);

  const isRentAvailable =
    costume.isRentAvailable ?? costume.availableForRent ?? true;

  const isSaleAvailable =
    costume.isSaleAvailable ?? costume.availableForBuy ?? true;

  return {
    ...costume,

    id: Number(costume.id),

    rentPrice,
    salePrice,

    // Inventory quantities.
    totalStock,
    availableStock,
    reservedStock,
    rentedStock,
    damagedStock,
    missingStock,

    // Compatibility with existing customer pages and cart.
    // These now represent currently available stock.
    availableQuantity: availableStock,
    stockQuantity: availableStock,

    isRentAvailable,
    isSaleAvailable,

    // Compatibility with existing property names.
    rentalPrice: rentPrice,
    sellingPrice: salePrice,
    availableForRent: isRentAvailable,
    availableForBuy: isSaleAvailable,

    category: costume.category || "Other",
    ageGroup: costume.ageGroup || "All Ages",
    icon: costume.icon || "🎭",
  };
};

// One-time migration of existing costume quantities.
// Existing stockQuantity / availableQuantity is interpreted as
// total physical stock owned.
const migrateInventory = (costumes) => {
  return costumes.map((costume) => {
    const existingStock = Number(
      costume.availableQuantity ??
      costume.stockQuantity ??
      0
    );

    return normalizeCostume({
      ...costume,

      totalStock: existingStock,
      availableStock: existingStock,

      reservedStock: 0,
      rentedStock: 0,
      damagedStock: 0,
      missingStock: 0,
    });
  });
};

// Seed localStorage and migrate inventory only once.
const initializeCostumes = () => {
  const savedCostumes = localStorage.getItem(COSTUMES_STORAGE_KEY);

  const migrationCompleted =
    localStorage.getItem(INVENTORY_MIGRATION_KEY) === "true";

  try {
    let costumes;

    if (savedCostumes === null) {
      // First-time installation: initialize from dummy data.
      costumes = (dummyCostumes || []).map((costume) => ({
        ...costume,
        id: Number(costume.id),
      }));
    } else {
      const parsedCostumes = JSON.parse(savedCostumes);

      costumes = Array.isArray(parsedCostumes)
        ? parsedCostumes
        : [];
    }

    if (!migrationCompleted) {
      // Run the migration exactly once.
      costumes = migrateInventory(costumes);

      localStorage.setItem(
        COSTUMES_STORAGE_KEY,
        JSON.stringify(costumes)
      );

      // Mark complete only after the costume data is saved.
      localStorage.setItem(INVENTORY_MIGRATION_KEY, "true");

      return costumes;
    }

    // Normal reads preserve all existing inventory quantities.
    return costumes.map(normalizeCostume);
  } catch (error) {
    console.error("Error initializing costumes:", error);
    throw error;
  }
};

// Save costumes.
export const saveCostumes = (costumes) => {
  try {
    localStorage.setItem(
      COSTUMES_STORAGE_KEY,
      JSON.stringify(costumes)
    );

    // Notify other components in this browser tab.
    window.dispatchEvent(new Event(COSTUMES_UPDATED_EVENT));

    return true;
  } catch (error) {
    console.error("Error saving costumes:", error);
    return false;
  }
};

// Fetch all costumes.
export const getCostumes = async () => {
  try {
    return initializeCostumes();
  } catch (error) {
    console.error("Error fetching costumes:", error);
    throw error;
  }
};

// Fetch one costume by ID.
export const getCostumeById = async (id) => {
  const costumes = await getCostumes();

  return (
    costumes.find(
      (item) => item.id === Number(id)
    ) || null
  );
};

// Add a new costume.
export const addCostume = async (costumeData) => {
  try {
    const costumes = await getCostumes();

    const nextId = costumes.length
      ? Math.max(
          ...costumes.map((item) => Number(item.id) || 0)
        ) + 1
      : 1;

    const initialStock = Number(
      costumeData.availableQuantity ??
      costumeData.stockQuantity ??
      0
    );

    if (
      !Number.isInteger(initialStock) ||
      initialStock < 0
    ) {
      return {
        success: false,
        message: "Please enter a valid initial stock quantity.",
      };
    }

    const newCostume = normalizeCostume({
      ...costumeData,
      id: nextId,

      totalStock: initialStock,
      availableStock: initialStock,

      reservedStock: 0,
      rentedStock: 0,
      damagedStock: 0,
      missingStock: 0,
    });

    const updatedCostumes = [
      newCostume,
      ...costumes,
    ];

    if (!saveCostumes(updatedCostumes)) {
      return {
        success: false,
        message: "Unable to save the costume.",
      };
    }

    return {
      success: true,
      costume: newCostume,
      message: "Costume added successfully.",
    };
  } catch (error) {
    console.error("Error adding costume:", error);

    return {
      success: false,
      message: "Something went wrong while adding the costume.",
    };
  }
};

// Update an existing costume.
// Inventory quantities are preserved even when costume details are edited.
export const updateCostume = async (id, updatedData) => {
  try {
    const costumes = await getCostumes();

    const existingCostume = costumes.find(
      (item) => item.id === Number(id)
    );

    if (!existingCostume) {
      return {
        success: false,
        message: "Costume not found.",
      };
    }

    const updatedCostume = normalizeCostume({
      ...existingCostume,
      ...updatedData,

      id: Number(id),

      // Protect inventory from accidental edits.
      totalStock: existingCostume.totalStock,
      availableStock: existingCostume.availableStock,
      reservedStock: existingCostume.reservedStock,
      rentedStock: existingCostume.rentedStock,
      damagedStock: existingCostume.damagedStock,
      missingStock: existingCostume.missingStock,
    });

    const updatedCostumes = costumes.map((item) =>
      item.id === Number(id)
        ? updatedCostume
        : item
    );

    if (!saveCostumes(updatedCostumes)) {
      return {
        success: false,
        message: "Unable to update the costume.",
      };
    }

    return {
      success: true,
      costume: updatedCostume,
      message: "Costume updated successfully.",
    };
  } catch (error) {
    console.error("Error updating costume:", error);

    return {
      success: false,
      message: "Something went wrong while updating the costume.",
    };
  }
};

// Delete a costume.
export const deleteCostume = async (id) => {
  try {
    const costumes = await getCostumes();

    const existingCostume = costumes.find(
      (item) => item.id === Number(id)
    );

    if (!existingCostume) {
      return {
        success: false,
        message: "Costume not found.",
      };
    }

    // Do not delete inventory that is currently in use or unavailable.
    const hasInventoryActivity =
      Number(existingCostume.reservedStock || 0) > 0 ||
      Number(existingCostume.rentedStock || 0) > 0 ||
      Number(existingCostume.damagedStock || 0) > 0 ||
      Number(existingCostume.missingStock || 0) > 0;

    if (hasInventoryActivity) {
      return {
        success: false,
        message:
          "This costume has reserved, rented, damaged or missing stock. Resolve its inventory before deleting it.",
      };
    }

    if (Number(existingCostume.totalStock || 0) > 0) {
      return {
        success: false,
        message:
          "This costume still has physical stock. Remove or adjust its inventory before deleting it.",
      };
    }

    const updatedCostumes = costumes.filter(
      (item) => item.id !== Number(id)
    );

    if (!saveCostumes(updatedCostumes)) {
      return {
        success: false,
        message: "Unable to delete the costume.",
      };
    }

    return {
      success: true,
      message: "Costume deleted successfully.",
    };
  } catch (error) {
    console.error("Error deleting costume:", error);

    return {
      success: false,
      message: "Something went wrong while deleting the costume.",
    };
  }
};

// Fetch costumes available for rent.
export const getRentCostumes = async () => {
  const costumes = await getCostumes();

  return costumes.filter(
    (item) => item.isRentAvailable
  );
};

// Fetch costumes available for purchase.
export const getBuyCostumes = async () => {
  const costumes = await getCostumes();

  return costumes.filter(
    (item) => item.isSaleAvailable
  );
};

// Event name used by customer and admin pages to refresh collections.
export const COSTUMES_UPDATED = COSTUMES_UPDATED_EVENT;
