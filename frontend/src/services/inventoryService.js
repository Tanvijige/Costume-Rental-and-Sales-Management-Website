
import { getCostumes, saveCostumes } from "./costumeService";
import {
  getAccessories,
  saveAccessoryInventoryChanges,
} from "./accessoryService";

const INVENTORY_TRANSACTIONS_KEY = "kamdhenu-inventory-transactions";

const STOCK_FIELDS = [
  "availableStock",
  "reservedStock",
  "rentedStock",
  "damagedStock",
  "missingStock",
];

const getNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

/* --------------------------------
   STOCK HELPERS
--------------------------------- */

const getStock = (item) => ({
  totalStock: getNumber(item.totalStock),
  availableStock: getNumber(
    item.availableStock ?? item.availableQuantity
  ),
  reservedStock: getNumber(item.reservedStock),
  rentedStock: getNumber(item.rentedStock),
  damagedStock: getNumber(item.damagedStock),
  missingStock: getNumber(item.missingStock),
});

const validateStock = (stock) => {
  const values = [
    stock.totalStock,
    ...STOCK_FIELDS.map((field) => stock[field]),
  ];

  if (values.some((value) => !Number.isInteger(value) || value < 0)) {
    throw new Error("Inventory quantities must be non-negative integers.");
  }

  const calculatedTotal = STOCK_FIELDS.reduce(
    (sum, field) => sum + stock[field],
    0
  );

  if (calculatedTotal !== stock.totalStock) {
    throw new Error(
      "Inventory mismatch: total stock must equal the sum of all stock categories."
    );
  }
};

const applyStock = (item, changes) => {
  const stock = getStock(item);

  const updatedStock = {
    ...stock,
    ...changes,
  };

  validateStock(updatedStock);

  return {
    ...item,
    ...updatedStock,
    availableQuantity: updatedStock.availableStock,
    stockQuantity: updatedStock.availableStock,
  };
};

const findCostume = (costumes, id) =>
  costumes.find((item) => String(item.id) === String(id));

const findAccessory = (accessories, id) =>
  accessories.find((item) => String(item.id) === String(id));

/* --------------------------------
   STORAGE HELPERS
--------------------------------- */

const getTransactions = () => {
  try {
    return JSON.parse(
      localStorage.getItem(INVENTORY_TRANSACTIONS_KEY) || "{}"
    );
  } catch {
    return {};
  }
};

const saveTransactions = (transactions) => {
  localStorage.setItem(
    INVENTORY_TRANSACTIONS_KEY,
    JSON.stringify(transactions)
  );
};

const getBookingId = (booking) => {
  const id = booking?.bookingId ?? booking?.id;

  if (!id) {
    throw new Error("Booking ID is required.");
  }

  return String(id);
};

const saveCostumeChanges = (costumes) => {
  saveCostumes(costumes);
};

/*
 * Save both inventory types.
 * If accessory saving fails after costume saving, restore the original
 * costume records so the two inventories do not remain out of sync.
 */
const saveInventoryChanges = (
  originalCostumes,
  updatedCostumes,
  accessoryChanges
) => {
  saveCostumeChanges(updatedCostumes);

  try {
    if (accessoryChanges.length > 0) {
      saveAccessoryInventoryChanges(accessoryChanges);
    }
  } catch (error) {
    saveCostumeChanges(originalCostumes);
    throw error;
  }
};

/* --------------------------------
   BOOKING LINE HELPERS
--------------------------------- */

const getBookingLines = (booking) => {
  if (!Array.isArray(booking?.items) || booking.items.length === 0) {
    throw new Error("This booking does not contain any items.");
  }

  const combinedLines = new Map();

  const addLine = (line) => {
    const key = `${line.itemType}:${line.id}:${line.mode}`;
    const existing = combinedLines.get(key);

    if (existing) {
      existing.quantity += line.quantity;
    } else {
      combinedLines.set(key, { ...line });
    }
  };

  booking.items.forEach((item) => {
    const itemType = item.itemType || "costume";
    const itemId = item.id ?? item.costumeId ?? item.accessoryId;
    const quantity = Number(item.quantity);
    const mode = String(item.mode || "rent").toLowerCase();

    if (!itemId) {
      throw new Error("A booking item is missing its ID.");
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Booking quantities must be positive integers.");
    }

    if (!["rent", "buy"].includes(mode)) {
      throw new Error(`Unsupported booking mode: ${mode}`);
    }

    if (!["costume", "accessory"].includes(itemType)) {
      throw new Error(`Unsupported booking item type: ${itemType}`);
    }

    if (itemType === "accessory") {
      addLine({
        itemType: "accessory",
        accessoryId: String(itemId),
        id: String(itemId),
        quantity,
        mode,
      });

      return;
    }

    if (item.isCombo && mode === "buy") {
      throw new Error("Costume combos can only be rented.");
    }

    addLine({
      itemType: "costume",
      costumeId: String(itemId),
      id: String(itemId),
      quantity,
      mode,
    });

    if (mode === "rent" && Array.isArray(item.comboAccessoryIds)) {
      item.comboAccessoryIds.forEach((accessoryId) => {
        if (!accessoryId) return;

        addLine({
          itemType: "accessory",
          accessoryId: String(accessoryId),
          id: String(accessoryId),
          quantity,
          mode: "rent",
          includedInCombo: true,
        });
      });
    }
  });

  return Array.from(combinedLines.values());
};

const getLineRecord = (line, costumes, accessories) => {
  if (line.itemType === "accessory") {
    const accessory = findAccessory(
      accessories,
      line.accessoryId ?? line.id
    );

    if (!accessory) {
      throw new Error(
        `Accessory ${line.accessoryId ?? line.id} was not found.`
      );
    }

    return accessory;
  }

  const costume = findCostume(
    costumes,
    line.costumeId ?? line.id
  );

  if (!costume) {
    throw new Error(
      `Costume ${line.costumeId ?? line.id} was not found.`
    );
  }

  return costume;
};

const getLineStock = (line, costumes, accessories) => {
  const record = getLineRecord(line, costumes, accessories);
  return getStock(record);
};

/*
 * IMPORTANT:
 * Multiple booking lines can refer to the same physical item.
 * For example, one costume may be rented and purchased in the same booking.
 *
 * Previously, the second update could overwrite the first update.
 * This helper now combines the individual stock changes before saving.
 */
const createInventoryUpdates = (
  lines,
  costumes,
  accessories,
  getChanges
) => {
  const costumeChanges = new Map();
  const accessoryChanges = new Map();

  lines.forEach((line) => {
    const record = getLineRecord(line, costumes, accessories);
    const stock = getStock(record);
    const changes = getChanges(line, stock);

    const id = String(
      line.itemType === "accessory"
        ? line.accessoryId ?? line.id
        : line.costumeId ?? line.id
    );

    const targetMap =
      line.itemType === "accessory"
        ? accessoryChanges
        : costumeChanges;

    if (!targetMap.has(id)) {
      targetMap.set(id, {
        originalStock: stock,
        deltas: {},
      });
    }

    const entry = targetMap.get(id);

    Object.entries(changes).forEach(([field, newValue]) => {
      const delta = newValue - stock[field];

      entry.deltas[field] =
        (entry.deltas[field] || 0) + delta;
    });
  });

  const getCombinedChanges = (entry) => {
    const changes = {};

    Object.entries(entry.deltas).forEach(([field, delta]) => {
      changes[field] = entry.originalStock[field] + delta;
    });

    return changes;
  };

  const updatedCostumes = costumes.map((costume) => {
    const entry = costumeChanges.get(String(costume.id));

    return entry
      ? applyStock(costume, getCombinedChanges(entry))
      : costume;
  });

  const accessoryChangesList = Array.from(
    accessoryChanges.entries()
  ).map(([accessoryId, entry]) => ({
    accessoryId,
    changes: getCombinedChanges(entry),
  }));

  return {
    updatedCostumes,
    accessoryChangesList,
  };
};

const getLineKey = (line) => {
  const itemType = line.itemType || "costume";
  const id =
    itemType === "accessory"
      ? line.accessoryId ?? line.id
      : line.costumeId ?? line.id;

  return `${itemType}:${id}`;
};

/* --------------------------------
   INVENTORY SUMMARY
--------------------------------- */

export const getInventorySummary = async () => {
  const costumes = await getCostumes();

  const summary = {
    totalCostumes: costumes.length,
    totalStock: 0,
    availableStock: 0,
    reservedStock: 0,
    rentedStock: 0,
    damagedStock: 0,
    missingStock: 0,
  };

  costumes.forEach((costume) => {
    const stock = getStock(costume);

    Object.keys(summary).forEach((key) => {
      if (key !== "totalCostumes" && key in stock) {
        summary[key] += stock[key];
      }
    });
  });

  return summary;
};

/* --------------------------------
   LOW STOCK
--------------------------------- */

export const getLowStockItems = async (threshold = 5) => {
  const costumes = await getCostumes();
  const limit = Number(threshold);

  if (!Number.isInteger(limit) || limit < 0) {
    throw new Error("Low-stock threshold must be a non-negative integer.");
  }

  return costumes.filter(
    (costume) => getStock(costume).availableStock <= limit
  );
};

/* --------------------------------
   MANUAL COSTUME STOCK ADJUSTMENT
--------------------------------- */

export const adjustCostumeStock = async (costumeId, adjustment) => {
  const quantity = Number(adjustment?.quantity);
  const type = adjustment?.type;

  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Enter a valid positive stock quantity.");
  }

  const allowedTypes = [
    "add",
    "remove",
    "damage",
    "mark_missing",
    "restore_damaged",
    "restore_missing",
  ];

  if (!allowedTypes.includes(type)) {
    throw new Error("Invalid inventory adjustment type.");
  }

  const costumes = await getCostumes();

  const index = costumes.findIndex(
    (costume) => String(costume.id) === String(costumeId)
  );

  if (index === -1) {
    throw new Error("Costume not found.");
  }

  const costume = costumes[index];
  const stock = getStock(costume);

  let changes = {};

  switch (type) {
    case "add":
      changes = {
        totalStock: stock.totalStock + quantity,
        availableStock: stock.availableStock + quantity,
      };
      break;

    case "remove":
      if (stock.availableStock < quantity) {
        throw new Error("Not enough available stock to remove.");
      }

      changes = {
        totalStock: stock.totalStock - quantity,
        availableStock: stock.availableStock - quantity,
      };
      break;

    case "damage":
      if (stock.availableStock < quantity) {
        throw new Error("Not enough available stock to mark as damaged.");
      }

      changes = {
        availableStock: stock.availableStock - quantity,
        damagedStock: stock.damagedStock + quantity,
      };
      break;

    case "mark_missing":
      if (stock.availableStock < quantity) {
        throw new Error("Not enough available stock to mark as missing.");
      }

      changes = {
        availableStock: stock.availableStock - quantity,
        missingStock: stock.missingStock + quantity,
      };
      break;

    case "restore_damaged":
      if (stock.damagedStock < quantity) {
        throw new Error("Not enough damaged stock to restore.");
      }

      changes = {
        damagedStock: stock.damagedStock - quantity,
        availableStock: stock.availableStock + quantity,
      };
      break;

    case "restore_missing":
      if (stock.missingStock < quantity) {
        throw new Error("Not enough missing stock to restore.");
      }

      changes = {
        missingStock: stock.missingStock - quantity,
        availableStock: stock.availableStock + quantity,
      };
      break;

    default:
      throw new Error("Unsupported adjustment.");
  }

  const updatedCostume = applyStock(costume, changes);
  const updatedCostumes = [...costumes];

  updatedCostumes[index] = updatedCostume;
  saveCostumeChanges(updatedCostumes);

  return updatedCostume;
};

/* --------------------------------
   RESERVE BOOKING STOCK
   Called when admin confirms a booking.
--------------------------------- */

export const reserveBookingStock = async (booking) => {
  const bookingId = getBookingId(booking);
  const transactions = getTransactions();
  const existing = transactions[bookingId];

  if (existing?.status === "reserved") {
    return { success: true, alreadyProcessed: true };
  }

  if (existing) {
    throw new Error(
      `Stock cannot be reserved because this booking is already ${existing.status}.`
    );
  }

  const lines = getBookingLines(booking);
  const costumes = await getCostumes();
  const accessories = await getAccessories();

  // Validate combined quantities for each physical item.
  const requiredStock = new Map();

  lines.forEach((line) => {
    const record = getLineRecord(line, costumes, accessories);
    const key = `${line.itemType}:${line.id}`;

    requiredStock.set(key, {
      record,
      quantity:
        (requiredStock.get(key)?.quantity || 0) + line.quantity,
    });
  });

  requiredStock.forEach(({ record, quantity }) => {
    const stock = getStock(record);

    if (stock.availableStock < quantity) {
      throw new Error(
        `Insufficient available stock for ${record.name}. Available: ${stock.availableStock}, requested: ${quantity}.`
      );
    }
  });

  const { updatedCostumes, accessoryChangesList } =
    createInventoryUpdates(
      lines,
      costumes,
      accessories,
      (line, stock) => ({
        availableStock: stock.availableStock - line.quantity,
        reservedStock: stock.reservedStock + line.quantity,
      })
    );

  saveInventoryChanges(
    costumes,
    updatedCostumes,
    accessoryChangesList
  );

  saveTransactions({
    ...transactions,
    [bookingId]: {
      status: "reserved",
      lines: lines.map((line) => ({
        ...line,
        handedOverQuantity: 0,
        returnedQuantity: 0,
        damagedReturnQuantity: 0,
        missingReturnQuantity: 0,
      })),
    },
  });

  return { success: true };
};

/* --------------------------------
   RELEASE BOOKING RESERVATION
--------------------------------- */

export const releaseBookingReservation = async (booking) => {
  const bookingId = getBookingId(booking);
  const transactions = getTransactions();
  const transaction = transactions[bookingId];

  if (!transaction || transaction.status === "released") {
    return { success: true, alreadyProcessed: true };
  }

  if (transaction.status !== "reserved") {
    throw new Error("Only reserved stock can be released.");
  }

  const costumes = await getCostumes();
  const accessories = await getAccessories();

  transaction.lines.forEach((line) => {
    const stock = getLineStock(line, costumes, accessories);

    if (stock.reservedStock < line.quantity) {
      throw new Error("Reserved stock is inconsistent. Check inventory.");
    }
  });

  const { updatedCostumes, accessoryChangesList } =
    createInventoryUpdates(
      transaction.lines,
      costumes,
      accessories,
      (line, stock) => ({
        reservedStock: stock.reservedStock - line.quantity,
        availableStock: stock.availableStock + line.quantity,
      })
    );

  saveInventoryChanges(
    costumes,
    updatedCostumes,
    accessoryChangesList
  );

  saveTransactions({
    ...transactions,
    [bookingId]: {
      ...transaction,
      status: "released",
    },
  });

  return { success: true };
};

/* --------------------------------
   HAND OVER BOOKING ITEMS

   Rental: reserved -> rented
   Purchase: reserved -> permanently removed from physical stock
--------------------------------- */

export const handoverBookingStock = async (booking) => {
  const bookingId = getBookingId(booking);
  const transactions = getTransactions();
  const transaction = transactions[bookingId];

  if (!transaction) {
    throw new Error("This booking has no stock reservation.");
  }

  if (transaction.status === "handed_over") {
    return { success: true, alreadyProcessed: true };
  }

  if (transaction.status !== "reserved") {
    throw new Error("Only reserved bookings can be handed over.");
  }

  const costumes = await getCostumes();
  const accessories = await getAccessories();

  transaction.lines.forEach((line) => {
    const stock = getLineStock(line, costumes, accessories);

    if (stock.reservedStock < line.quantity) {
      throw new Error("Reserved stock is inconsistent. Check inventory.");
    }
  });

  const { updatedCostumes, accessoryChangesList } =
    createInventoryUpdates(
      transaction.lines,
      costumes,
      accessories,
      (line, stock) => {
        if (line.mode === "rent") {
          return {
            reservedStock: stock.reservedStock - line.quantity,
            rentedStock: stock.rentedStock + line.quantity,
          };
        }

        return {
          totalStock: stock.totalStock - line.quantity,
          reservedStock: stock.reservedStock - line.quantity,
        };
      }
    );

  saveInventoryChanges(
    costumes,
    updatedCostumes,
    accessoryChangesList
  );

  saveTransactions({
    ...transactions,
    [bookingId]: {
      ...transaction,
      status: "handed_over",
      lines: transaction.lines.map((line) => ({
        ...line,
        handedOverQuantity:
          line.mode === "rent" ? line.quantity : 0,
      })),
    },
  });

  return { success: true };
};

/* --------------------------------
   RECORD RENTAL RETURN
--------------------------------- */

export const recordRentalReturn = async (bookingId, returnItems) => {
  const id = String(bookingId);
  const transactions = getTransactions();
  const transaction = transactions[id];

  if (!transaction || transaction.status !== "handed_over") {
    throw new Error("This booking does not have an active handover.");
  }

  if (!Array.isArray(returnItems) || returnItems.length === 0) {
    throw new Error("Add at least one rental return item.");
  }

  const costumes = await getCostumes();
  const accessories = await getAccessories();

  const returnMap = new Map();

  returnItems.forEach((item) => {
    const itemType =
      item.itemType ||
      (item.accessoryId ? "accessory" : "costume");

    const itemId =
      itemType === "accessory"
        ? item.accessoryId ?? item.id
        : item.costumeId ?? item.id;

    if (!itemId) {
      throw new Error("A rental return item is missing its ID.");
    }

    const key = `${itemType}:${String(itemId)}`;

    const returned = Number(item.returnedQuantity ?? 0);
    const damaged = Number(item.damagedQuantity ?? 0);
    const missing = Number(item.missingQuantity ?? 0);

    if (
      !["costume", "accessory"].includes(itemType) ||
      ![returned, damaged, missing].every(
        (value) => Number.isInteger(value) && value >= 0
      ) ||
      damaged + missing > returned
    ) {
      throw new Error(
        "Enter valid return, damaged, and missing quantities."
      );
    }

    if (returnMap.has(key)) {
      throw new Error("An item can appear only once in a return.");
    }

    returnMap.set(key, {
      itemType,
      id: String(itemId),
      returned,
      damaged,
      missing,
    });
  });

  const updatedLines = transaction.lines.map((line) => ({
    ...line,
    itemType: line.itemType || "costume",
  }));

  const changesByItem = new Map();

  for (const [key, entry] of returnMap.entries()) {
    const line = updatedLines.find(
      (item) => getLineKey(item) === key && item.mode === "rent"
    );

    if (!line) {
      throw new Error(
        `No rental line found for ${entry.itemType} ${entry.id}.`
      );
    }

    const outstanding =
      line.handedOverQuantity - line.returnedQuantity;

    if (entry.returned > outstanding) {
      throw new Error(
        `Return quantity exceeds the outstanding quantity for ${entry.itemType} ${entry.id}.`
      );
    }

    const goodQuantity =
      entry.returned - entry.damaged - entry.missing;

    line.returnedQuantity += entry.returned;
    line.damagedReturnQuantity += entry.damaged;
    line.missingReturnQuantity += entry.missing;

    changesByItem.set(key, {
      itemType: entry.itemType,
      id: entry.id,
      returned: entry.returned,
      good: goodQuantity,
      damaged: entry.damaged,
      missing: entry.missing,
    });
  }

  for (const change of changesByItem.values()) {
    const record =
      change.itemType === "accessory"
        ? findAccessory(accessories, change.id)
        : findCostume(costumes, change.id);

    if (!record) {
      throw new Error(
        `${change.itemType} ${change.id} was not found.`
      );
    }

    if (getStock(record).rentedStock < change.returned) {
      throw new Error(
        `Rented stock is inconsistent for ${record.name}. Check inventory.`
      );
    }
  }

  const costumeChanges = new Map();
  const accessoryChanges = new Map();

  changesByItem.forEach((change) => {
    const record =
      change.itemType === "accessory"
        ? findAccessory(accessories, change.id)
        : findCostume(costumes, change.id);

    const stock = getStock(record);

    const stockChanges = {
      rentedStock: stock.rentedStock - change.returned,
      availableStock: stock.availableStock + change.good,
      damagedStock: stock.damagedStock + change.damaged,
      missingStock: stock.missingStock + change.missing,
    };

    if (change.itemType === "accessory") {
      accessoryChanges.set(change.id, stockChanges);
    } else {
      costumeChanges.set(change.id, stockChanges);
    }
  });

  const updatedCostumes = costumes.map((costume) => {
    const changes = costumeChanges.get(String(costume.id));

    return changes ? applyStock(costume, changes) : costume;
  });

  const accessoryChangesList = Array.from(
    accessoryChanges.entries()
  ).map(([accessoryId, changes]) => ({
    accessoryId,
    changes,
  }));

  saveInventoryChanges(
    costumes,
    updatedCostumes,
    accessoryChangesList
  );

  const allRentalsReturned = updatedLines
    .filter((line) => line.mode === "rent")
    .every(
      (line) =>
        line.returnedQuantity === line.handedOverQuantity
    );

  saveTransactions({
    ...transactions,
    [id]: {
      ...transaction,
      status: allRentalsReturned ? "returned" : "handed_over",
      lines: updatedLines,
    },
  });

  return {
    success: true,
    allRentalsReturned,
  };
};

/* --------------------------------
   GET BOOKING INVENTORY STATUS
--------------------------------- */

export const getBookingInventoryStatus = (bookingId) => {
  const transactions = getTransactions();

  return transactions[String(bookingId)] || null;
};
