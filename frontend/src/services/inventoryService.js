
import { getCostumes, saveCostumes } from "./costumeService";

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

const getStock = (costume) => ({
  totalStock: getNumber(costume.totalStock),
  availableStock: getNumber(
    costume.availableStock ?? costume.availableQuantity
  ),
  reservedStock: getNumber(costume.reservedStock),
  rentedStock: getNumber(costume.rentedStock),
  damagedStock: getNumber(costume.damagedStock),
  missingStock: getNumber(costume.missingStock),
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

const applyStock = (costume, changes) => {
  const stock = getStock(costume);

  const updatedStock = {
    ...stock,
    ...changes,
  };

  validateStock(updatedStock);

  return {
    ...costume,
    ...updatedStock,

    // Backward compatibility for existing customer-facing components.
    availableQuantity: updatedStock.availableStock,
    stockQuantity: updatedStock.availableStock,
  };
};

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

const getBookingLines = (booking) => {
  if (!Array.isArray(booking?.items) || booking.items.length === 0) {
    throw new Error("This booking does not contain any items.");
  }

  const combinedLines = new Map();

  booking.items.forEach((item) => {
    const costumeId = item.id ?? item.costumeId;
    const quantity = Number(item.quantity);
    const mode = String(item.mode || "rent").toLowerCase();

    if (!costumeId) {
      throw new Error("A booking item is missing its costume ID.");
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Booking quantities must be positive integers.");
    }

    if (!["rent", "buy"].includes(mode)) {
      throw new Error(`Unsupported booking mode: ${mode}`);
    }

    const key = String(costumeId);
    const existing = combinedLines.get(key);

    if (existing && existing.mode !== mode) {
      throw new Error(
        "The same costume cannot be rented and purchased in one booking line."
      );
    }

    if (existing) {
      existing.quantity += quantity;
    } else {
      combinedLines.set(key, {
        costumeId: key,
        quantity,
        mode,
      });
    }
  });

  return Array.from(combinedLines.values());
};

const findCostume = (costumes, costumeId) =>
  costumes.find((costume) => String(costume.id) === String(costumeId));

const saveCostumeChanges = (costumes) => {
  // Uses the shared costume service so the existing update event is dispatched.
  saveCostumes(costumes);
};

/**
 * INVENTORY SUMMARY
 */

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

/**
 * LOW STOCK
 * Default threshold: 5 available pieces.
 */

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

/**
 * MANUAL STOCK ADJUSTMENT
 *
 * Supported types:
 * add
 * remove
 * damage
 * mark_missing
 * restore_damaged
 * restore_missing
 */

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

/**
 * RESERVE STOCK
 * Called when an admin confirms a booking.
 */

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

  // Validate every line before changing any stock.
  lines.forEach((line) => {
    const costume = findCostume(costumes, line.costumeId);

    if (!costume) {
      throw new Error(`Costume ${line.costumeId} was not found.`);
    }

    const stock = getStock(costume);

    if (stock.availableStock < line.quantity) {
      throw new Error(
        `Insufficient available stock for ${costume.name}. Available: ${stock.availableStock}, requested: ${line.quantity}.`
      );
    }
  });

  const updatedCostumes = costumes.map((costume) => {
    const line = lines.find(
      (item) => item.costumeId === String(costume.id)
    );

    if (!line) return costume;

    const stock = getStock(costume);

    return applyStock(costume, {
      availableStock: stock.availableStock - line.quantity,
      reservedStock: stock.reservedStock + line.quantity,
    });
  });

  saveCostumeChanges(updatedCostumes);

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

/**
 * RELEASE RESERVATION
 * Used when an eligible confirmed booking is cancelled.
 */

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

  transaction.lines.forEach((line) => {
    const costume = findCostume(costumes, line.costumeId);

    if (!costume) {
      throw new Error(`Costume ${line.costumeId} was not found.`);
    }

    if (getStock(costume).reservedStock < line.quantity) {
      throw new Error("Reserved stock is inconsistent. Check inventory.");
    }
  });

  const updatedCostumes = costumes.map((costume) => {
    const line = transaction.lines.find(
      (item) => item.costumeId === String(costume.id)
    );

    if (!line) return costume;

    const stock = getStock(costume);

    return applyStock(costume, {
      reservedStock: stock.reservedStock - line.quantity,
      availableStock: stock.availableStock + line.quantity,
    });
  });

  saveCostumeChanges(updatedCostumes);

  saveTransactions({
    ...transactions,
    [bookingId]: {
      ...transaction,
      status: "released",
    },
  });

  return { success: true };
};

/**
 * HAND OVER BOOKING ITEMS
 *
 * Rental: reserved -> rented
 * Purchase: reserved -> permanently removed from physical stock
 */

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

  transaction.lines.forEach((line) => {
    const costume = findCostume(costumes, line.costumeId);

    if (!costume) {
      throw new Error(`Costume ${line.costumeId} was not found.`);
    }

    if (getStock(costume).reservedStock < line.quantity) {
      throw new Error("Reserved stock is inconsistent. Check inventory.");
    }
  });

  const updatedCostumes = costumes.map((costume) => {
    const line = transaction.lines.find(
      (item) => item.costumeId === String(costume.id)
    );

    if (!line) return costume;

    const stock = getStock(costume);

    if (line.mode === "rent") {
      return applyStock(costume, {
        reservedStock: stock.reservedStock - line.quantity,
        rentedStock: stock.rentedStock + line.quantity,
      });
    }

    return applyStock(costume, {
      totalStock: stock.totalStock - line.quantity,
      reservedStock: stock.reservedStock - line.quantity,
    });
  });

  saveCostumeChanges(updatedCostumes);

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

/**
 * RECORD RENTAL RETURN
 *
 * Each return entry:
 * {
 *   costumeId: "123",
 *   returnedQuantity: 5,
 *   damagedQuantity: 1,
 *   missingQuantity: 0
 * }
 *
 * returnedQuantity includes the damaged pieces.
 * Good pieces become available only after inspection.
 */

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

  const returnMap = new Map();

  returnItems.forEach((item) => {
    const costumeId = String(item.costumeId ?? item.id);
    const returned = Number(item.returnedQuantity ?? 0);
    const damaged = Number(item.damagedQuantity ?? 0);
    const missing = Number(item.missingQuantity ?? 0);

    if (
      ![returned, damaged, missing].every(
        (value) => Number.isInteger(value) && value >= 0
      ) ||
      damaged + missing > returned
    ) {
      throw new Error("Enter valid return, damaged, and missing quantities.");
    }

    if (returnMap.has(costumeId)) {
      throw new Error("A costume can appear only once in a return.");
    }

    returnMap.set(costumeId, {
      returned,
      damaged,
      missing,
    });
  });

  const updatedLines = transaction.lines.map((line) => ({
    ...line,
  }));

  const changesByCostume = new Map();

  for (const [costumeId, entry] of returnMap.entries()) {
    const line = updatedLines.find(
      (item) =>
        item.costumeId === costumeId && item.mode === "rent"
    );

    if (!line) {
      throw new Error(`No rental line found for costume ${costumeId}.`);
    }

    const outstanding =
      line.handedOverQuantity - line.returnedQuantity;

    if (entry.returned > outstanding) {
      throw new Error(
        `Return quantity exceeds the outstanding quantity for costume ${costumeId}.`
      );
    }

    const goodQuantity =
      entry.returned - entry.damaged - entry.missing;

    line.returnedQuantity += entry.returned;
    line.damagedReturnQuantity += entry.damaged;
    line.missingReturnQuantity += entry.missing;

    changesByCostume.set(costumeId, {
      returned: entry.returned,
      good: goodQuantity,
      damaged: entry.damaged,
      missing: entry.missing,
    });
  }

  for (const [costumeId, change] of changesByCostume.entries()) {
    const costume = findCostume(costumes, costumeId);

    if (!costume) {
      throw new Error(`Costume ${costumeId} was not found.`);
    }

    if (getStock(costume).rentedStock < change.returned) {
      throw new Error("Rented stock is inconsistent. Check inventory.");
    }
  }

  const updatedCostumes = costumes.map((costume) => {
    const change = changesByCostume.get(String(costume.id));

    if (!change) return costume;

    const stock = getStock(costume);

    return applyStock(costume, {
      rentedStock: stock.rentedStock - change.returned,
      availableStock: stock.availableStock + change.good,
      damagedStock: stock.damagedStock + change.damaged,
      missingStock: stock.missingStock + change.missing,
    });
  });

  saveCostumeChanges(updatedCostumes);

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

/**
 * GET INVENTORY TRANSACTION FOR A BOOKING
 */

export const getBookingInventoryStatus = (bookingId) => {
  const transactions = getTransactions();

  return transactions[String(bookingId)] || null;
};
