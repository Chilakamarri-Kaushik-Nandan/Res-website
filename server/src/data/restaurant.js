// Single source of truth for the restaurant's public details.
// Edit these values (or override with env vars) to rebrand the site.
export const restaurant = {
  name: process.env.RESTAURANT_NAME || "NANDU",
  address: process.env.RESTAURANT_ADDRESS || "[ADDRESS]",
  phone: process.env.RESTAURANT_PHONE || "[PHONE]",
  email: process.env.RESTAURANT_EMAIL || "[EMAIL]",
  // 24h clock, local time
  openingHour: 11,
  closingHour: 23,
  gstRate: 0.05,
};

export function openStatus(now = new Date()) {
  const h = now.getHours();
  const open = h >= restaurant.openingHour && h < restaurant.closingHour;
  return {
    open,
    label: open
      ? `Open now · kitchen closes ${restaurant.closingHour - 12}:00 PM`
      : `Closed · opens ${restaurant.openingHour}:00 AM`,
  };
}
