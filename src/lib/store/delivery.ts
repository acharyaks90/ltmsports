// All orders ship from this warehouse; delivery windows are estimated from here.
export const WAREHOUSE_ADDRESS = {
  addressLine1: "Plot 12, Hinjewadi Phase 1, Rajiv Gandhi Infotech Park",
  city: "Hinjewadi, Pune",
  state: "Maharashtra",
  postalCode: "411057",
};

export interface DeliveryWindow {
  minDays: number;
  maxDays: number;
  minDate: Date;
  maxDate: Date;
}

// Distance-tiered ETA from the Hinjewadi, Pune warehouse: local Pune orders
// arrive fastest, same-state orders next, everything else takes longest.
function estimateDaysFor(city: string, state: string): { minDays: number; maxDays: number } {
  if (city.toLowerCase().includes("pune")) return { minDays: 1, maxDays: 2 };
  if (state.trim().toLowerCase() === "maharashtra") return { minDays: 2, maxDays: 3 };
  return { minDays: 4, maxDays: 6 };
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function getDeliveryWindow(orderedAt: Date, city: string, state: string): DeliveryWindow {
  const { minDays, maxDays } = estimateDaysFor(city, state);
  return {
    minDays,
    maxDays,
    minDate: addDays(orderedAt, minDays),
    maxDate: addDays(orderedAt, maxDays),
  };
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function formatDeliveryDate(date: Date) {
  return dateFormatter.format(date);
}

export function formatDeliveryWindow(window: DeliveryWindow) {
  if (window.minDays === window.maxDays) return formatDeliveryDate(window.minDate);
  return `${formatDeliveryDate(window.minDate)} – ${formatDeliveryDate(window.maxDate)}`;
}
