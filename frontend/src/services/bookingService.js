
import {
  reserveBookingStock,
  releaseBookingReservation,
  handoverBookingStock,
  recordRentalReturn as recordInventoryRentalReturn,
  getBookingInventoryStatus,
} from "./inventoryService";

const BOOKINGS_STORAGE_KEY = "kamdhenu-bookings";

// Generate a unique demo booking ID
const generateBookingId = () => {
  const randomNumber = Math.floor(100000 + Math.random() * 900000);
  return `KD${Date.now().toString().slice(-6)}${randomNumber}`;
};

// Get all bookings
export const getBookings = () => {
  try {
    const savedBookings = localStorage.getItem(BOOKINGS_STORAGE_KEY);

    if (!savedBookings) return [];

    const bookings = JSON.parse(savedBookings);
    return Array.isArray(bookings) ? bookings : [];
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return [];
  }
};

// Save all bookings
const saveBookings = (bookings) => {
  try {
    localStorage.setItem(
      BOOKINGS_STORAGE_KEY,
      JSON.stringify(bookings)
    );
    return true;
  } catch (error) {
    console.error("Error saving bookings:", error);
    return false;
  }
};

// Create a new booking
export const createBooking = (bookingData) => {
  try {
    if (!Array.isArray(bookingData?.items) || bookingData.items.length === 0) {
      return {
        success: false,
        message: "Your booking must contain at least one item.",
      };
    }

    const existingBookings = getBookings();

    const hasRentalItems = bookingData.items.some(
      (item) => item.mode === "rent"
    );

    const newBooking = {
      bookingId: generateBookingId(),
      createdAt: new Date().toISOString(),
      customer: bookingData.customer,
      items: bookingData.items,
      deliveryAddress: bookingData.deliveryAddress,
      eventDetails: bookingData.eventDetails,
      deliveryZone: bookingData.deliveryZone,
      totals: bookingData.totals,

      payment: {
        status: "unpaid",
        advanceAmount: 0,
        paidAmount: 0,
      },

      cancellation: {
        isCancelled: false,
        reason: null,
        cancelledAt: null,
      },

      deliveryTracking: {
        status: "order_placed",
        estimatedDelivery: null,

        courier: {
          name: null,
          trackingNumber: null,
          trackingUrl: null,
        },

        trackingEvents: [
          {
            status: "order_placed",
            title: "Order Placed",
            description: "Your booking has been received.",
            timestamp: new Date().toISOString(),
            source: "system",
          },
        ],
      },

      rentalTracking: hasRentalItems
        ? {
            status: "not_started",
            trackingEvents: [],
          }
        : null,
    };

    const updatedBookings = [
      newBooking,
      ...existingBookings,
    ];

    const saved = saveBookings(updatedBookings);

    if (!saved) {
      return {
        success: false,
        message: "Unable to save your booking.",
      };
    }

    // Stock is NOT reserved at order placement.
    // Stock will be reserved only after admin confirmation.

    return {
      success: true,
      booking: newBooking,
      message: "Booking created successfully.",
    };
  } catch (error) {
    console.error("Error creating booking:", error);

    return {
      success: false,
      message: "Something went wrong while creating your booking.",
    };
  }
};

// Get one booking using its ID
export const getBookingById = (bookingId) => {
  const bookings = getBookings();

  return (
    bookings.find(
      (booking) => booking.bookingId === bookingId
    ) || null
  );
};

// Update a booking's delivery status.
// Confirming a booking automatically reserves its stock.
export const updateBookingStatus = async (
  bookingId,
  newStatus,
  description = ""
) => {
  try {
    if (!bookingId || !newStatus) {
      return {
        success: false,
        message: "Booking ID and new status are required.",
      };
    }

    if (newStatus === "cancelled") {
      return {
        success: false,
        message: "Use cancelBooking to cancel a booking.",
      };
    }

    const bookings = getBookings();

    const bookingIndex = bookings.findIndex(
      (booking) => booking.bookingId === bookingId
    );

    if (bookingIndex === -1) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const booking = bookings[bookingIndex];
    const currentStatus =
      booking.deliveryTracking?.status || "order_placed";

    if (currentStatus === "cancelled") {
      return {
        success: false,
        message: "A cancelled booking cannot be updated.",
      };
    }

    // Reserve inventory before confirming the booking.
    if (newStatus === "confirmed") {
      await reserveBookingStock(booking);
    }

    const timestamp = new Date().toISOString();

    const updatedBooking = {
      ...booking,

      deliveryTracking: {
        ...booking.deliveryTracking,
        status: newStatus,

        trackingEvents: [
          ...(booking.deliveryTracking?.trackingEvents || []),
          {
            status: newStatus,
            title: getStatusTitle(newStatus),
            description:
              description || `Booking status updated to ${getStatusTitle(newStatus)}.`,
            timestamp,
            source: "admin",
          },
        ],
      },
    };

    bookings[bookingIndex] = updatedBooking;

    const saved = saveBookings(bookings);

    if (!saved) {
      // If confirmation could not be saved, release its reservation.
      if (newStatus === "confirmed") {
        await releaseBookingReservation(booking);
      }

      return {
        success: false,
        message: "Unable to save booking status.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      message: "Booking status updated successfully.",
    };
  } catch (error) {
    console.error("Error updating booking status:", error);

    return {
      success: false,
      message: error.message || "Unable to update booking status.",
    };
  }
};

// Convert status values into readable titles
const getStatusTitle = (status) => {
  const labels = {
    order_placed: "Order Placed",
    confirmed: "Booking Confirmed",
    preparing: "Preparing Your Costumes",
    ready_for_handover: "Ready for Handover",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    handed_over: "Handed Over",
    returned: "Returned",
    cancelled: "Booking Cancelled",
  };

  return labels[status] || status.replaceAll("_", " ");
};

// Explicit physical handover action.
// This is separate from changing the delivery status.
export const handoverBookingInventory = async (bookingId) => {
  try {
    const booking = getBookingById(bookingId);

    if (!booking) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const status = booking.deliveryTracking?.status;

    if (
      ["order_placed", "cancelled"].includes(status)
    ) {
      return {
        success: false,
        message: "This booking is not ready for handover.",
      };
    }

    await handoverBookingStock(booking);

    const updatedBooking = {
      ...booking,
      rentalTracking: booking.rentalTracking
        ? {
            ...booking.rentalTracking,
            status: "handed_over",
            trackingEvents: [
              ...(booking.rentalTracking.trackingEvents || []),
              {
                status: "handed_over",
                title: "Costumes Handed Over",
                description: "The rental costumes have been handed over.",
                timestamp: new Date().toISOString(),
                source: "admin",
              },
            ],
          }
        : null,
    };

    const bookings = getBookings();
    const index = bookings.findIndex(
      (item) => item.bookingId === bookingId
    );

    if (index === -1) {
      return {
        success: false,
        message: "Booking not found while saving handover.",
      };
    }

    bookings[index] = updatedBooking;

    if (!saveBookings(bookings)) {
      return {
        success: false,
        message:
          "Inventory was updated, but the booking handover record could not be saved. Check the inventory before retrying.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      message: "Booking items handed over successfully.",
    };
  } catch (error) {
    console.error("Error handing over booking:", error);

    return {
      success: false,
      message: error.message || "Unable to hand over booking items.",
    };
  }
};

// Record actual rental returns after physical inspection.
export const recordBookingRentalReturn = async (
  bookingId,
  returnItems
) => {
  try {
    const booking = getBookingById(bookingId);

    if (!booking) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const result = await recordInventoryRentalReturn(
      bookingId,
      returnItems
    );

    const inventoryStatus = getBookingInventoryStatus(bookingId);

    const updatedBooking = {
      ...booking,

      rentalTracking: {
        ...booking.rentalTracking,
        status: result.allRentalsReturned
          ? "returned"
          : "partially_returned",

        trackingEvents: [
          ...(booking.rentalTracking?.trackingEvents || []),
          {
            status: result.allRentalsReturned
              ? "returned"
              : "partially_returned",
            title: result.allRentalsReturned
              ? "All Rental Items Returned"
              : "Partial Rental Return Recorded",
            description:
              "Returned items have been inspected and their inventory quantities updated.",
            timestamp: new Date().toISOString(),
            source: "admin",
          },
        ],
      },

      inventoryTracking: {
        status: inventoryStatus?.status || "handed_over",
      },
    };

    const bookings = getBookings();
    const index = bookings.findIndex(
      (item) => item.bookingId === bookingId
    );

    if (index === -1) {
      return {
        success: false,
        message: "Booking not found while saving return details.",
      };
    }

    bookings[index] = updatedBooking;

    if (!saveBookings(bookings)) {
      return {
        success: false,
        message:
          "Inventory return was recorded, but booking details could not be saved. Check the booking before retrying.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      message: "Rental return recorded successfully.",
    };
  } catch (error) {
    console.error("Error recording rental return:", error);

    return {
      success: false,
      message: error.message || "Unable to record rental return.",
    };
  }
};

// Cancel a booking
export const cancelBooking = async (bookingId, reason) => {
  try {
    const bookings = getBookings();

    const bookingIndex = bookings.findIndex(
      (booking) => booking.bookingId === bookingId
    );

    if (bookingIndex === -1) {
      return {
        success: false,
        message: "Booking not found.",
      };
    }

    const booking = bookings[bookingIndex];

    const currentStatus =
      booking.deliveryTracking?.status || "order_placed";

    // Only Order Placed and Confirmed can be cancelled.
    const allowedStatuses = ["order_placed", "confirmed"];

    if (!allowedStatuses.includes(currentStatus)) {
      return {
        success: false,
        message:
          "Cancellation is not allowed after costume preparation starts.",
      };
    }

    if (booking.cancellation?.isCancelled) {
      return {
        success: false,
        message: "This booking is already cancelled.",
      };
    }

    // Release stock only if this booking actually has a reservation.
    const inventoryStatus = getBookingInventoryStatus(bookingId);

    if (inventoryStatus?.status === "reserved") {
      await releaseBookingReservation(booking);
    }

    const cancellationTime = new Date().toISOString();

    const updatedBooking = {
      ...booking,

      cancellation: {
        isCancelled: true,
        reason,
        cancelledAt: cancellationTime,
      },

      deliveryTracking: {
        ...booking.deliveryTracking,
        status: "cancelled",

        trackingEvents: [
          ...(booking.deliveryTracking?.trackingEvents || []),
          {
            status: "cancelled",
            title: "Booking Cancelled",
            description: `Customer cancelled the booking. Reason: ${reason}`,
            timestamp: cancellationTime,
            source: "customer",
          },
        ],
      },
    };

    bookings[bookingIndex] = updatedBooking;

    const saved = saveBookings(bookings);

    if (!saved) {
      // Restore the reservation if cancellation could not be saved.
      if (inventoryStatus?.status === "reserved") {
        await reserveBookingStock(booking);
      }

      return {
        success: false,
        message: "Unable to save cancellation.",
      };
    }

    return {
      success: true,
      booking: updatedBooking,
      message: "Your booking has been cancelled successfully.",
    };
  } catch (error) {
    console.error("Error cancelling booking:", error);

    return {
      success: false,
      message: error.message || "Something went wrong while cancelling your booking.",
    };
  }
};
