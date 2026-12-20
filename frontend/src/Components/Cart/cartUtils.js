
// Calculate rental, purchase and deposit totals
export const calculateCartTotals = (cartItems) => {

  let rentalSubtotal = 0;
  let purchaseSubtotal = 0;
  let refundableDeposit = 0;

  let totalWeight = 0;
  let totalQuantity = 0;

  cartItems.forEach((item) => {

    totalQuantity += item.quantity;

    totalWeight +=
      item.weightKg * item.quantity;

    // Rental calculation
    if (item.mode === "rent") {

      rentalSubtotal +=
        item.rentalPrice * item.quantity;

      refundableDeposit +=
        item.depositPerItem * item.quantity;
    }

    // Purchase calculation
    if (item.mode === "buy") {

      purchaseSubtotal +=
        item.sellingPrice * item.quantity;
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

  if (totalQuantity === 0) {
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
    Math.ceil(totalWeight) * rate.perKg;

  // Additional charge for bulk orders
  const bulkCharge =
    totalQuantity > 20 ? 100 : 0;

  return rate.base + weightCharge + bulkCharge;
};


// Calculate final cart amount
export const calculateGrandTotal = ({
  productSubtotal,
  refundableDeposit,
  shipping,
  discount = 0,
}) => {

  return (
    productSubtotal +
    refundableDeposit +
    shipping -
    discount
  );
};
