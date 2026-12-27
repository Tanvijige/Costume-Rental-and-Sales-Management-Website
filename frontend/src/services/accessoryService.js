
const ACCESSORIES_STORAGE_KEY = "kamdhenu-accessories";
export const ACCESSORIES_UPDATED_EVENT = "kamdhenu-accessories-updated";

const STOCK_FIELDS = [
  "availableStock",
  "reservedStock",
  "rentedStock",
  "damagedStock",
  "missingStock",
];

const createId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `accessory-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

/* --------------------------------
   STORAGE HELPERS
--------------------------------- */

const readStorage = () => {
  try {
    const stored = localStorage.getItem(ACCESSORIES_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error("Error reading accessories:", error);
    return [];
  }
};

const dispatchAccessoriesUpdated = () => {
  window.dispatchEvent(new Event(ACCESSORIES_UPDATED_EVENT));
};

const saveAccessories = (accessories) => {
  try {
    localStorage.setItem(
      ACCESSORIES_STORAGE_KEY,
      JSON.stringify(accessories)
    );

    dispatchAccessoriesUpdated();
    return true;
  } catch (error) {
    console.error("Error saving accessories:", error);
    throw new Error("Unable to save accessories. Please try again.");
  }
};

/* --------------------------------
   STOCK HELPERS
--------------------------------- */

const getStockValues = (accessory) => {
  const availableStock = Number(
    accessory.availableStock ??
      accessory.availableQuantity ??
      accessory.stockQuantity ??
      0
  );

  const reservedStock = Number(accessory.reservedStock ?? 0);
  const rentedStock = Number(accessory.rentedStock ?? 0);
  const damagedStock = Number(accessory.damagedStock ?? 0);
  const missingStock = Number(accessory.missingStock ?? 0);

  const totalStock = Number(
    accessory.totalStock ??
      (
        availableStock +
        reservedStock +
        rentedStock +
        damagedStock +
        missingStock
      )
  );

  return {
    totalStock,
    availableStock,
    reservedStock,
    rentedStock,
    damagedStock,
    missingStock,
  };
};

const normalizeAccessory = (accessory) => {
  const stock = getStockValues(accessory);

  const images = Array.isArray(accessory.images)
    ? accessory.images.filter(Boolean)
    : accessory.image
      ? [accessory.image]
      : [];

  return {
    ...accessory,
    id: accessory.id || createId(),
    name: accessory.name || "",
    category: accessory.category || "Other",
    description: accessory.description || "",
    images,
    image: accessory.image || images[0] || "",

    sellingPrice:
      accessory.sellingPrice === "" ||
      accessory.sellingPrice === undefined ||
      accessory.sellingPrice === null
        ? null
        : Number(accessory.sellingPrice),

    isRentAvailable: accessory.isRentAvailable ?? true,
    isBuyAvailable: accessory.isBuyAvailable ?? true,
    lowStockThreshold: Number(accessory.lowStockThreshold ?? 5),

    ...stock,

    // Backward-compatible stock fields.
    availableQuantity: stock.availableStock,
    stockQuantity: stock.availableStock,
  };
};

const validateStock = (stock) => {
  const values = [
    stock.totalStock,
    ...STOCK_FIELDS.map((field) => stock[field]),
  ];

  if (
    values.some(
      (value) => !Number.isInteger(value) || value < 0
    )
  ) {
    throw new Error(
      "Inventory quantities must be non-negative whole numbers."
    );
  }

  const calculatedTotal = STOCK_FIELDS.reduce(
    (sum, field) => sum + stock[field],
    0
  );

  if (stock.totalStock !== calculatedTotal) {
    throw new Error(
      "Total stock must equal the sum of all stock quantities."
    );
  }
};

const applyStock = (accessory, stockChanges) => {
  const currentStock = getStockValues(accessory);

  const updatedStock = {
    ...currentStock,
    ...stockChanges,
  };

  validateStock(updatedStock);

  return {
    ...accessory,
    ...updatedStock,

    // Backward-compatible stock fields.
    availableQuantity: updatedStock.availableStock,
    stockQuantity: updatedStock.availableStock,

    updatedAt: new Date().toISOString(),
  };
};

/* --------------------------------
   GET ACCESSORIES
--------------------------------- */

// Get all accessories.
export const getAccessories = () => {
  return readStorage().map(normalizeAccessory);
};

// Get one accessory by ID.
export const getAccessoryById = (accessoryId) => {
  return (
    getAccessories().find(
      (accessory) =>
        String(accessory.id) === String(accessoryId)
    ) || null
  );
};

/* --------------------------------
   ADD ACCESSORY
--------------------------------- */

export const addAccessory = (accessoryData) => {
  if (!accessoryData.name?.trim()) {
    throw new Error("Accessory name is required.");
  }

  if (!accessoryData.category?.trim()) {
    throw new Error("Please select an accessory category.");
  }

  const accessories = getAccessories();

  const duplicate = accessories.some(
    (accessory) =>
      accessory.name.trim().toLowerCase() ===
      accessoryData.name.trim().toLowerCase()
  );

  if (duplicate) {
    throw new Error(
      "An accessory with this name already exists."
    );
  }

  const initialStock = Number(
    accessoryData.totalStock ??
      accessoryData.initialStock ??
      0
  );

  if (
    !Number.isInteger(initialStock) ||
    initialStock < 0
  ) {
    throw new Error(
      "Initial stock must be a non-negative whole number."
    );
  }

  const images = Array.isArray(accessoryData.images)
    ? accessoryData.images.filter(Boolean)
    : accessoryData.image
      ? [accessoryData.image]
      : [];

  const now = new Date().toISOString();

  const newAccessory = normalizeAccessory({
    ...accessoryData,
    id: createId(),
    images,
    image: images[0] || "",

    totalStock: initialStock,
    availableStock: initialStock,
    reservedStock: 0,
    rentedStock: 0,
    damagedStock: 0,
    missingStock: 0,

    createdAt: now,
    updatedAt: now,
  });

  accessories.unshift(newAccessory);
  saveAccessories(accessories);

  return newAccessory;
};

/* --------------------------------
   UPDATE ACCESSORY DETAILS
   Stock cannot be changed here.
--------------------------------- */

export const updateAccessory = (accessoryId, updatedData) => {
  const accessories = getAccessories();

  const accessoryIndex = accessories.findIndex(
    (accessory) =>
      String(accessory.id) === String(accessoryId)
  );

  if (accessoryIndex === -1) {
    throw new Error("Accessory not found.");
  }

  if (
    updatedData.name !== undefined &&
    !updatedData.name.trim()
  ) {
    throw new Error("Accessory name is required.");
  }

  if (
    updatedData.category !== undefined &&
    !updatedData.category.trim()
  ) {
    throw new Error(
      "Please select an accessory category."
    );
  }

  const duplicate = accessories.some(
    (accessory, index) =>
      index !== accessoryIndex &&
      accessory.name.trim().toLowerCase() ===
        (updatedData.name ??
          accessories[accessoryIndex].name)
          .trim()
          .toLowerCase()
  );

  if (duplicate) {
    throw new Error(
      "An accessory with this name already exists."
    );
  }

  const existingAccessory = accessories[accessoryIndex];

  const images = Array.isArray(updatedData.images)
    ? updatedData.images.filter(Boolean)
    : updatedData.image !== undefined
      ? updatedData.image
        ? [updatedData.image]
        : []
      : existingAccessory.images;

  const updatedAccessory = normalizeAccessory({
    ...existingAccessory,
    ...updatedData,

    // Preserve existing inventory.
    totalStock: existingAccessory.totalStock,
    availableStock: existingAccessory.availableStock,
    reservedStock: existingAccessory.reservedStock,
    rentedStock: existingAccessory.rentedStock,
    damagedStock: existingAccessory.damagedStock,
    missingStock: existingAccessory.missingStock,

    images,
    image: images[0] || "",

    id: existingAccessory.id,
    createdAt: existingAccessory.createdAt,
    updatedAt: new Date().toISOString(),
  });

  accessories[accessoryIndex] = updatedAccessory;

  saveAccessories(accessories);

  return updatedAccessory;
};

/* --------------------------------
   DELETE ACCESSORY
--------------------------------- */

export const deleteAccessory = (accessoryId) => {
  const accessories = getAccessories();

  const accessory = accessories.find(
    (item) =>
      String(item.id) === String(accessoryId)
  );

  if (!accessory) {
    throw new Error("Accessory not found.");
  }

  if (accessory.totalStock > 0) {
    throw new Error(
      "This accessory cannot be deleted while stock exists. Remove or account for all stock first."
    );
  }

  const remainingAccessories = accessories.filter(
    (item) =>
      String(item.id) !== String(accessoryId)
  );

  saveAccessories(remainingAccessories);

  return true;
};

/* --------------------------------
   MANUAL STOCK ADJUSTMENT
--------------------------------- */

export const adjustAccessoryStock = (
  accessoryId,
  { type, quantity }
) => {
  const amount = Number(quantity);

  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(
      "Quantity must be a positive whole number."
    );
  }

  const accessories = getAccessories();

  const accessoryIndex = accessories.findIndex(
    (item) =>
      String(item.id) === String(accessoryId)
  );

  if (accessoryIndex === -1) {
    throw new Error("Accessory not found.");
  }

  const accessory = accessories[accessoryIndex];
  const stock = getStockValues(accessory);

  let changes = {};

  switch (type) {
    case "add":
      changes = {
        availableStock: stock.availableStock + amount,
      };
      break;

    case "remove":
      if (stock.availableStock < amount) {
        throw new Error(
          "Not enough available stock to remove."
        );
      }

      changes = {
        availableStock: stock.availableStock - amount,
      };
      break;

    case "damage":
      if (stock.availableStock < amount) {
        throw new Error(
          "Not enough available stock to mark as damaged."
        );
      }

      changes = {
        availableStock: stock.availableStock - amount,
        damagedStock: stock.damagedStock + amount,
      };
      break;

    case "mark_missing":
      if (stock.availableStock < amount) {
        throw new Error(
          "Not enough available stock to mark as missing."
        );
      }

      changes = {
        availableStock: stock.availableStock - amount,
        missingStock: stock.missingStock + amount,
      };
      break;

    case "restore_damaged":
      if (stock.damagedStock < amount) {
        throw new Error(
          "Not enough damaged stock to restore."
        );
      }

      changes = {
        damagedStock: stock.damagedStock - amount,
        availableStock: stock.availableStock + amount,
      };
      break;

    case "restore_missing":
      if (stock.missingStock < amount) {
        throw new Error(
          "Not enough missing stock to restore."
        );
      }

      changes = {
        missingStock: stock.missingStock - amount,
        availableStock: stock.availableStock + amount,
      };
      break;

    default:
      throw new Error(
        "Invalid stock adjustment type."
      );
  }

  accessories[accessoryIndex] = applyStock(
    accessory,
    changes
  );

  saveAccessories(accessories);

  return accessories[accessoryIndex];
};

/* --------------------------------
   BOOKING INVENTORY UPDATE
   Used by inventoryService.js.

   Example:
   saveAccessoryInventoryChanges([
     {
       accessoryId: "crown-123",
       changes: {
         availableStock: 3,
         reservedStock: 2,
       },
     },
   ]);
--------------------------------- */

export const saveAccessoryInventoryChanges = (
  changesList
) => {
  if (!Array.isArray(changesList)) {
    throw new Error(
      "Accessory inventory changes must be an array."
    );
  }

  const accessories = getAccessories();
  const updatedAccessories = [...accessories];
  const processedIds = new Set();

  // Validate all changes before saving anything.
  changesList.forEach((entry) => {
    const accessoryId = String(entry?.accessoryId ?? "");
    const changes = entry?.changes;

    if (!accessoryId || !changes || typeof changes !== "object") {
      throw new Error(
        "Invalid accessory inventory change."
      );
    }

    if (processedIds.has(accessoryId)) {
      throw new Error(
        `Duplicate inventory update for accessory ${accessoryId}.`
      );
    }

    processedIds.add(accessoryId);

    const index = updatedAccessories.findIndex(
      (accessory) =>
        String(accessory.id) === accessoryId
    );

    if (index === -1) {
      throw new Error(
        `Accessory ${accessoryId} was not found.`
      );
    }

    updatedAccessories[index] = applyStock(
      updatedAccessories[index],
      changes
    );
  });

  saveAccessories(updatedAccessories);

  return updatedAccessories;
};

/* --------------------------------
   ACCESSORY INVENTORY SUMMARY
--------------------------------- */

export const getAccessoryInventorySummary = () => {
  const accessories = getAccessories();

  return accessories.reduce(
    (summary, accessory) => {
      summary.totalAccessories += 1;
      summary.totalStock += accessory.totalStock;
      summary.availableStock += accessory.availableStock;
      summary.reservedStock += accessory.reservedStock;
      summary.rentedStock += accessory.rentedStock;
      summary.damagedStock += accessory.damagedStock;
      summary.missingStock += accessory.missingStock;

      return summary;
    },
    {
      totalAccessories: 0,
      totalStock: 0,
      availableStock: 0,
      reservedStock: 0,
      rentedStock: 0,
      damagedStock: 0,
      missingStock: 0,
    }
  );
};

/* --------------------------------
   LOW STOCK ACCESSORIES
--------------------------------- */

export const getLowStockAccessories = () => {
  return getAccessories().filter(
    (accessory) =>
      accessory.availableStock <=
      accessory.lowStockThreshold
  );
};
