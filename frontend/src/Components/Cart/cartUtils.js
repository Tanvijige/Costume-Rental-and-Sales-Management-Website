
// Safely convert values into numbers
const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

// Calculate rental, purchase and deposit totals
export const calculateCartTotals = (cartItems = []) => {
  let rentalSubtotal = 0;
  let purchaseSubtotal = 0;
  let refundableDeposit = 0;

  let totalWeight = 0;
  let totalQuantity = 0;

  cartItems.forEach((item) => {
    const quantity = toNumber(item.quantity);
    const weight = toNumber(item.weightKg);

    totalQuantity += quantity;
    totalWeight += weight * quantity;

    // Rental calculation
    if (item.mode === "rent") {
      rentalSubtotal +=
        toNumber(item.rentalPrice) * quantity;

      refundableDeposit +=
        toNumber(item.depositPerItem) * quantity;
    }

    // Purchase calculation
    if (item.mode === "buy") {
      purchaseSubtotal +=
        toNumber(item.sellingPrice) * quantity;
    }
  });

  return {
    rentalSubtotal,
    purchaseSubtotal,
    refundableDeposit,
    totalWeight,
    totalQuantity,

    productSubtotal:
      rentalSubtotal + purchaseSubtotal,
  };
};

// Calculate demo shipping charges
export const calculateShipping = (
  deliveryZone,
  totalWeight,
  totalQuantity
) => {
  if (totalQuantity <= 0) {
    return 0;
  }

  const shippingRates = {
    local: {
      base: 40,
      perKg: 10,
    },

    nearby: {
      base: 70,
      perKg: 15,
    },

    other: {
      base: 100,
      perKg: 20,
    },
  };

  const rate = shippingRates[deliveryZone];

  if (!rate) {
    return 0;
  }

  const weightCharge =
    Math.ceil(toNumber(totalWeight)) * rate.perKg;

  // Additional charge for bulk orders
  const bulkCharge =
    totalQuantity > 20 ? 100 : 0;

  return rate.base + weightCharge + bulkCharge;
};

// Calculate final cart amount
export const calculateGrandTotal = ({
  productSubtotal = 0,
  refundableDeposit = 0,
  shipping = 0,
  discount = 0,
}) => {
  return (
    toNumber(productSubtotal) +
    toNumber(refundableDeposit) +
    toNumber(shipping) -
    toNumber(discount)
  );
};
