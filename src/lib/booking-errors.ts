// Plain-language messages for the codes the booking functions in the database return.

const messages: Record<string, string> = {
  conflict:
    "Part of this request is already booked at that time: a pad, or the airspace over the site. Choose another time or pad.",
  no_stock: "There is not enough stock of one of the items at that time. Lower the quantity or choose another time.",
  not_offered: "One of the choices is not offered by this testing site any more. Please start again.",
  not_allowed_here: "An item you bring is not allowed at this site.",
  outside_zone: "An item you bring is placed outside the zone where the owner allows it.",
  over_limit: "The quantity of an item you bring is above the owner's limit.",
  drone_too_heavy: "Your drone is heavier than this testing site accepts.",
  category_not_allowed: "This testing site does not accept your drone's class.",
  bad_flight_area: "The flying area you drew is not valid. Draw it again.",
  flight_area_outside: "Your flying area must stay inside the testing site's flying area.",
  altitude_too_high: "The altitude is above what this testing site allows.",
  bad_altitude: "Enter an altitude above 0 metres.",
  outside_hours: "The testing site is closed at that time. Choose a day and hours when it is open.",
  one_day_only: "A booking must start and end on the same day.",
  bad_time: "Choose a start time in the future, with the end after the start.",
  no_pad: "Choose at least one pad or runway.",
  site_not_found: "This site is not available for booking.",
  drone_not_found: "Choose one of your drones.",
  not_allowed: "Only operator accounts can request bookings.",
  bad_status: "This booking can no longer be changed that way.",
  booking_not_found: "This booking could not be found.",
  not_found: "This could not be found.",
};

export const bookingErrorMessage = (code: unknown): string =>
  messages[String(code)] ?? "The request could not be completed. Please try again.";
