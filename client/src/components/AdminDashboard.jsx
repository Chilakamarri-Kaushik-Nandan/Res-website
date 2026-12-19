import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api.js";

const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const ORDER_FLOW = ["placed", "preparing", "ready", "completed"];

// Kitchen / manager panel. Open it at #admin and enter the ADMIN_KEY
// configured on the server (leave blank in local development).
export default function AdminDashboard({ menu, reloadMenu }) {
  const [key, setKey] = useState(() => sessionStorage.getItem("adminKey") || "");
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [error, setError] = useState("");
  const [dish, setDish] = useState({ name: "", category: "Mains", price: "", veg: true, description: "" });

  const load = useCallback(async () => {
    try {
      const admin = api.admin(key);
      const [s, o, r] = await Promise.all([admin.stats(), admin.orders(), admin.reservations()]);
      setStats(s); setOrders(o.orders || []); setReservations(r.reservations || []); setError("");
      sessionStorage.setItem("adminKey", key);
    } catch (err) {
      setError(err.message);
    }
  }, [key]);

  useEffect(() => { load(); }, [load]);

  const admin = api.admin(key);
  const act = async fn => { try { await fn(); await load(); } catch (err) { setError(err.message); } };

  return (
    <section className="section admin" id="admin">
      <p className="eyebrow">Kitchen panel</p>
      <h2>Today at the restaurant</h2>

      <div className="admin-key">
        <input type="password" placeholder="Admin key (blank for local dev)"
               value={key} onChange={e => setKey(e.target.value)} />
        <button className="btn btn-primary" onClick={load}>Load dashboard</button>
        <a className="btn btn-ghost" href="#top">Back to site</a>
      </div>
      {error && <p className="qr-warning">{error}</p>}

      {stats && (
        <div className="stats admin-stats">
          <div><strong>{stats.ordersToday}</strong><span>orders today</span></div>
          <div><strong>{money(stats.revenueToday)}</strong><span>revenue today</span></div>
          <div><strong>{stats.activeOrders}</strong><span>active orders</span></div>
          <div><strong>{stats.pendingReservations}</strong><span>pending bookings</span></div>
        </div>
      )}

      <h3>Orders</h3>
      {orders.length === 0 && <p>No orders yet. Place one from the menu or a table QR code.</p>}
      <div className="admin-list">
        {orders.map(order => (
          <article className="card" key={order._id}>
            <strong>{order.tableNumber ? `Table ${order.tableNumber}` : "Takeaway"}</strong>
            <span className="badge">{order.status}</span>
            <p>{order.items.map(i => `${i.quantity} × ${i.name}`).join(", ")}</p>
            <p className="price">{money(order.total)} incl. GST</p>
            <div className="admin-actions">
              {ORDER_FLOW.filter(s => s !== order.status).map(s => (
                <button key={s} className="tab" onClick={() => act(() => admin.setOrderStatus(order._id, s))}>
                  Mark {s}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>

      <h3>Reservations</h3>
      {reservations.length === 0 && <p>No reservations yet.</p>}
      <div className="admin-list">
        {reservations.map(r => (
          <article className="card" key={r._id}>
            <strong>{r.name}</strong> <span className="badge">{r.status}</span>
            <p>{r.guests} guests · {r.date} at {r.time}<br />{r.phone}</p>
            <div className="admin-actions">
              <button className="tab" onClick={() => act(() => admin.setReservationStatus(r._id, "confirmed"))}>Confirm</button>
              <button className="tab" onClick={() => act(() => admin.setReservationStatus(r._id, "cancelled"))}>Cancel</button>
            </div>
          </article>
        ))}
      </div>

      <h3>Menu management</h3>
      <form className="form admin-dish-form" onSubmit={e => {
        e.preventDefault();
        act(async () => {
          await admin.addDish({ ...dish, price: Number(dish.price) });
          setDish({ name: "", category: "Mains", price: "", veg: true, description: "" });
          reloadMenu();
        });
      }}>
        <label>Dish name <input required value={dish.name} onChange={e => setDish({ ...dish, name: e.target.value })} /></label>
        <label>Category <input required value={dish.category} onChange={e => setDish({ ...dish, category: e.target.value })} /></label>
        <label>Price (₹) <input required type="number" min="0" value={dish.price} onChange={e => setDish({ ...dish, price: e.target.value })} /></label>
        <label>Description <input value={dish.description} onChange={e => setDish({ ...dish, description: e.target.value })} /></label>
        <label className="veg-toggle">
          <input type="checkbox" checked={dish.veg} onChange={e => setDish({ ...dish, veg: e.target.checked })} /> Vegetarian
        </label>
        <button className="btn btn-primary" type="submit">Add dish to menu</button>
      </form>

      <div className="admin-list">
        {menu.map(item => {
          const slug = item.slug || item.id;
          return (
            <article className="card" key={slug}>
              <strong>{item.name}</strong>
              <p>{item.category} · {money(item.price)} · {item.available === false ? "Unavailable" : "Available"}</p>
              <div className="admin-actions">
                <button className="tab" onClick={() => act(async () => {
                  await admin.updateDish(slug, { available: item.available === false });
                  reloadMenu();
                })}>
                  {item.available === false ? "Make available" : "Mark sold out"}
                </button>
                <button className="tab" onClick={() => act(async () => {
                  await admin.deleteDish(slug); reloadMenu();
                })}>Delete</button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
