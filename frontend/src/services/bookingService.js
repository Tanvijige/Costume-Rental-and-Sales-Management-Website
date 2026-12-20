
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

    if (!savedBookings) {
      return [];
    }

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
