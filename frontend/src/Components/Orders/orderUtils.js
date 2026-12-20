
export const DELIVERY_STAGES = [
  {
    status: "order_placed",
    title: "Order Placed",
    description: "Your booking has been received.",
  },
  {
    status: "confirmed",
    title: "Booking Confirmed",
    description: "Your booking has been confirmed by Kamdhenu Drama.",
  },
  {
    status: "preparing",
    title: "Preparing Your Costumes",
    description: "Your costumes are being checked and prepared.",
  },
  {
    status: "packed",
    title: "Packed",
    description: "Your costumes have been packed.",
  },
  {
    status: "dispatched",
    title: "Dispatched",
    description: "Your package has been handed over to the courier.",
  },
  {
    status: "in_transit",
    title: "In Transit",
    description: "Your package is moving through the courier network.",
  },
  {
    status: "out_for_delivery",
    title: "Out for Delivery",
    description: "Your package is on its way to your address.",
  },
  {
    status: "delivered",
    title: "Delivered",
    description: "Your package has been delivered successfully.",
  },
];

// Get all stages with their current progress
export const getTrackingTimeline = (booking) => {
  const currentStatus =
    booking?.deliveryTracking?.status || "order_placed";

  const events =
    booking?.deliveryTracking?.trackingEvents || [];

  const currentIndex = DELIVERY_STAGES.findIndex(
    (stage) => stage.status === currentStatus
  );

  return DELIVERY_STAGES.map((stage, index) => {
    const event = [...events]
      .reverse()
      .find((item) => item.status === stage.status);

    let progress = "pending";

    if (currentStatus === "cancelled") {
      progress = "cancelled";
    } else if (currentIndex === -1) {
      progress = "pending";
    } else if (index < currentIndex) {
      progress = "completed";
    } else if (index === currentIndex) {
      progress = "current";
    }

    return {
      ...stage,
      progress,
      timestamp: event?.timestamp || null,
      eventDescription: event?.description || stage.description,
      source: event?.source || null,
    };
  });
};
