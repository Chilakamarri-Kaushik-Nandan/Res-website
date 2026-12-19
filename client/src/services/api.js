// Small API client. In dev, Vite proxies /api to the Express server;
// in production the same server hosts this app, so relative paths just work.
// Set VITE_API_URL only when the frontend is deployed separately.
const BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  restaurant: () => request("/api/restaurant"),
  menu: () => request("/api/menu"),
  placeOrder: payload => request("/api/orders", { method: "POST", body: JSON.stringify(payload) }),
  trackOrder: id => request(`/api/orders/${id}`),
  reserve: payload => request("/api/reservations", { method: "POST", body: JSON.stringify(payload) }),
  admin: key => {
    const headers = key ? { "x-admin-key": key } : {};
    return {
      stats: () => request("/api/admin/stats", { headers }),
      orders: () => request("/api/orders", { headers }),
      reservations: () => request("/api/reservations", { headers }),
      setOrderStatus: (id, status) =>
        request(`/api/orders/${id}/status`, { method: "PATCH", headers, body: JSON.stringify({ status }) }),
      setReservationStatus: (id, status) =>
        request(`/api/reservations/${id}/status`, { method: "PATCH", headers, body: JSON.stringify({ status }) }),
      addDish: dish => request("/api/menu", { method: "POST", headers, body: JSON.stringify(dish) }),
      updateDish: (slug, patch) =>
        request(`/api/menu/${slug}`, { method: "PATCH", headers, body: JSON.stringify(patch) }),
      deleteDish: slug => request(`/api/menu/${slug}`, { method: "DELETE", headers }),
    };
  },
};
