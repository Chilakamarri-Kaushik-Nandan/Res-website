import { useEffect, useMemo, useRef, useState } from "react";
import Reveal from "./components/Reveal.jsx";
import Counter from "./components/Counter.jsx";
import QrCodes from "./components/QrCodes.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import { api } from "./services/api.js";
import { useReveal } from "./hooks/useReveal.js";
import { fallbackMenu } from "./data/menu.js";

const money = n => "₹" + n.toLocaleString("en-IN");

// Card photos mapped from the existing dish/gallery artwork (no extra
// heavy assets). Admin-added dishes fall back by category.
const dishImages = {
  "paneer-tikka": "/dish-paneer-tikka.webp",
  "crispy-corn-chaat": "/gallery-3.webp",
  "chicken-65": "/dish-tandoori.webp",
  "hara-bhara-kebab": "/gallery-2.webp",
  "butter-chicken": "/dish-butter-chicken.webp",
  "dal-saffron": "/dish-dal-makhani.webp",
  "paneer-butter-masala": "/gallery-4.webp",
  "mutton-rogan-josh": "/dish-butter-chicken.webp",
  "veg-biryani": "/gallery-1.webp",
  "chicken-biryani": "/dish-biryani.webp",
  "mutton-biryani": "/hero-biryani.webp",
  "butter-naan": "/dish-naan.webp",
  "garlic-naan": "/dish-naan.webp",
  "laccha-paratha": "/dish-naan.webp",
  "masala-papad": "/gallery-4.webp",
  "palak-paneer": "/gallery-3.webp",
  "egg-curry": "/dish-butter-chicken.webp",
  "jeera-rice": "/dish-biryani.webp",
  "gulab-jamun": "/dish-gulab-jamun.webp",
  "kesar-kulfi": "/dish-gulab-jamun.webp",
  "brownie-with-ice-cream": "/gallery-4.webp",
  "virgin-mint-cooler": "/gallery-2.webp",
  "cold-coffee": "/gallery-3.webp",
  "sweet-lassi": "/gallery-2.webp",
};
const categoryImages = {
  Starters: "/dish-paneer-tikka.webp",
  Mains: "/dish-butter-chicken.webp",
  Biryani: "/dish-biryani.webp",
  Breads: "/dish-naan.webp",
  Desserts: "/dish-gulab-jamun.webp",
  Drinks: "/gallery-2.webp",
};
const spiceWords = { 1: "Mild", 2: "Medium", 3: "Hot" };

export default function App() {
  const [menu, setMenu] = useState(fallbackMenu);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState({}); // slug -> quantity
  const [cartOpen, setCartOpen] = useState(false);
  const [orderMsg, setOrderMsg] = useState("");
  const [reservationMsg, setReservationMsg] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [table, setTable] = useState(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("table");
    const value = fromUrl || sessionStorage.getItem("tableNumber");
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 200 ? n : null;
  });
  const [progress, setProgress] = useState(0);
  const glowRef = useRef(null);
  // Opening animation plays on every load except QR table scans (?table=).
  const [loading, setLoading] = useState(() => !/[?&]table=/.test(window.location.search));
  const [openerGone, setOpenerGone] = useState(() => /[?&]table=/.test(window.location.search));
  const [openerPlay, setOpenerPlay] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("top");
  const navLockRef = useRef(0);
  // The lock holds the clicked nav item during the smooth scroll so the
  // selection dot does not flicker through sections passed on the way.
  const selectNav = id => { setActiveNav(id); navLockRef.current = Date.now() + 1400; };
  const [showAdmin, setShowAdmin] = useState(() => window.location.hash === "#admin");

  // Opener timeline is held at its first frame until the eight dish
  // photos and the display font are ready (capped at 1s), then the CSS
  // animation and these end-timers start together, so the sequence is
  // never cut mid-spin and plates never appear as blank circles.
  useEffect(() => {
    if (!loading) return undefined;
    let cancelled = false;
    const dishes = ["biryani","butter-chicken","paneer-tikka","dosa",
      "dal-makhani","naan","gulab-jamun","tandoori"];
    const ready = Promise.all([
      ...dishes.map(name => new Promise(resolve => {
        const img = new Image();
        img.onload = img.onerror = resolve;
        img.src = `/dish-${name}.webp`;
      })),
      document.fonts?.ready ?? Promise.resolve(),
    ]);
    const cap = new Promise(resolve => setTimeout(resolve, 1000));
    let t; let t2;
    Promise.race([ready, cap]).then(() => {
      if (cancelled) return;
      setOpenerPlay(true);
      t = setTimeout(() => setLoading(false), 3450);
      t2 = setTimeout(() => setOpenerGone(true), 4050);
    });
    return () => { cancelled = true; clearTimeout(t); clearTimeout(t2); };
  }, [loading]);

  // Replay the opener when restored from the back-forward cache.
  useEffect(() => {
    const onShow = e => { if (e.persisted) window.location.reload(); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // Cursor glow + 3D tilt on cards.
  useEffect(() => {
    const onKey = e => {
      if (e.key === "Escape") {
        setLoading(false);
        setTimeout(() => setOpenerGone(true), 500);
      }
    };
    window.addEventListener("keydown", onKey);
    const move = e => {
      if (glowRef.current) {
        glowRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      }
    };
    window.addEventListener("mousemove", move, { passive: true });
    const tilt = e => {
      const card = e.target.closest?.(".card");
      document.querySelectorAll(".card.tilting").forEach(c => {
        if (c !== card) { c.classList.remove("tilting"); c.style.transform = ""; }
      });
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add("tilting");
      card.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-6px)`;
    };
    window.addEventListener("mousemove", tilt, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mousemove", tilt);
    };
  }, []);

  // Lock scrolling while the opener plays, like the preview.
  useEffect(() => {
    if (!loading) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [loading]);

  // Remember the table for this visit, and jump to the menu when arriving via QR.
  useEffect(() => {
    if (table) sessionStorage.setItem("tableNumber", String(table));
    else sessionStorage.removeItem("tableNumber");
  }, [table]);

  const reloadMenu = () => {
    api.menu()
      .then(data => { if (data.items?.length) setMenu(data.items); })
      .catch(() => {});
  };

  // Live menu from the API (falls back to the bundled menu offline).
  useEffect(() => {
    reloadMenu();
    const onHash = () => setShowAdmin(window.location.hash === "#admin");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tab title when inactive.
  useEffect(() => {
    const original = document.title;
    const onVis = () => { document.title = document.hidden ? "Your biryani is waiting" : original; };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Poll the kitchen status of the guest's last order.
  useEffect(() => {
    if (!trackedOrder?._id || ["completed", "cancelled"].includes(trackedOrder.status)) return;
    const t = setInterval(() => {
      api.trackOrder(trackedOrder._id)
        .then(data => setTrackedOrder(data.order))
        .catch(() => {});
    }, 8000);
    return () => clearInterval(t);
  }, [trackedOrder?._id, trackedOrder?.status]);

  // Scroll effects: header shadow state, reading progress, nav selection.
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 12);
        if (Date.now() > navLockRef.current) {
          const ids = ["top", "about", "menu", "reviews", "visit"];
          const probe = y + 100; // just under the slim header
          let current = "top";
          for (const id of ids) {
            const el = document.getElementById(id);
            if (el && el.offsetTop <= probe) current = id;
          }
          if (y + window.innerHeight >= document.documentElement.scrollHeight - 4) current = "visit";
          setActiveNav(prev => (prev === current ? prev : current));
        }
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? (y / max) * 100 : 0);
        ticking = false;
      });
    };
    const unlock = () => { navLockRef.current = 0; };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", unlock, { passive: true });
    window.addEventListener("touchmove", unlock, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", unlock);
      window.removeEventListener("touchmove", unlock);
    };
  }, []);

  const categories = useMemo(() => ["All", ...new Set(menu.map(i => i.category))], [menu]);
  const visible = menu.filter(i =>
    (category === "All" || i.category === category) &&
    (!vegOnly || i.veg) &&
    (i.name + " " + i.description).toLowerCase().includes(search.trim().toLowerCase()));

  useReveal([visible.length, category]);

  const cartLines = Object.entries(cart)
    .map(([slug, qty]) => ({ item: menu.find(i => (i.slug || i.id) === slug), qty }))
    .filter(l => l.item && l.qty > 0);
  const subtotal = cartLines.reduce((s, l) => s + l.item.price * l.qty, 0);
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;
  const count = cartLines.reduce((s, l) => s + l.qty, 0);

  const add = slug => setCart(c => ({ ...c, [slug]: (c[slug] || 0) + 1 }));
  const setQty = (slug, qty) => setCart(c => {
    const next = { ...c };
    if (qty <= 0) delete next[slug]; else next[slug] = qty;
    return next;
  });

  async function placeOrder() {
    setOrderMsg("Sending your order to the kitchen…");
    try {
      const data = await api.placeOrder({
        tableNumber: table,
        items: cartLines.map(l => ({ slug: l.item.slug || l.item.id, quantity: l.qty })),
      });
      setTrackedOrder(data.order);
      setOrderMsg(`Order confirmed${table ? ` for Table ${table}` : ""}. Total ${money(data.order.total)} incl. GST.`);
      setCart({});
    } catch (err) {
      setOrderMsg(`We couldn't reach the kitchen just now (${err.message}). Please call us and we'll take your order.`);
    }
  }

  async function submitReservation(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.guests = Number(payload.guests);
    setReservationMsg("Checking with the restaurant…");
    try {
      await api.reserve(payload);
      setReservationMsg(
        `Thanks ${payload.name} — table for ${payload.guests} requested on ${payload.date} at ${payload.time}. ` +
        `We'll confirm shortly on ${payload.phone}.`);
      e.target.reset();
    } catch (err) {
      setReservationMsg(`We couldn't send that just now (${err.message}). Please call us to book instead.`);
    }
  }

  const dishCard = (item, i) => {
    const slug = item.slug || item.id;
    const photo = dishImages[slug] || categoryImages[item.category] || "/dish-biryani.webp";
    return (
      <Reveal as="article" className="card dish-card" variant="up" delay={(i % 3) * 90} key={slug}>
        <img className="dish-photo" src={photo} width="600" height="440"
             loading="lazy" alt={item.name} />
        <div className="dish-head">
          <span className={`veg-mark ${item.veg ? "veg" : "nonveg"}`} role="img"
                aria-label={item.veg ? "Vegetarian" : "Non-vegetarian"}><span aria-hidden="true" /></span>
          <h3 className="dish-name">{item.name}</h3>
        </div>
        <p className="dish-desc">{item.description}</p>
        <p className="dish-meta">
          {item.signature && <span>Signature</span>}
          {item.spice > 0 && (
            <>
              <span className="dish-chillies" aria-hidden="true">{"🌶".repeat(item.spice)}</span>
              <span>{spiceWords[item.spice]}</span>
            </>
          )}
        </p>
        <div className="card-footer dish-foot">
          <span className="price">{money(item.price)}</span>
          <button className="add-btn" aria-label={`Add ${item.name} to your order`}
                  onClick={() => add(slug)}>ADD +</button>
        </div>
      </Reveal>
    );
  };

  return (
    <>
      {!openerGone && (
        <div className={`opener ${openerPlay ? "play" : ""} ${loading ? "" : "done"}`} aria-hidden="true"
             onClick={() => { setLoading(false); setTimeout(() => setOpenerGone(true), 500); }}>
          <div className="opener-ring">
            {[1,2,3,4,5,6,7,8].map(i => (
              <span key={i} className={`opener-dish dish-${i}`} />
            ))}
          </div>
          <div className="opener-logo"><strong>NANDU</strong></div>
        </div>
      )}
      <div className="bg-lineart bg-lineart-left" aria-hidden="true" />
      <div className="bg-lineart bg-lineart-right" aria-hidden="true" />
      <div className="bg-doodles" aria-hidden="true">
        <span className="doodle doodle-leaf" />
        <span className="doodle doodle-chilli" />
        <span className="doodle doodle-anise" />
        <span className="doodle doodle-leaf doodle-leaf-2" />
      </div>
      <div className="cursor-glow" ref={glowRef} aria-hidden="true" />
      <div className="scroll-progress" style={{ width: `${progress}%` }} />
      <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
        <a className="brand" href="#top" onClick={() => selectNav("top")}>
          <span className="brand-text">NANDU</span></a>
        <nav className={`nav-links ${menuOpen ? "open" : ""}`} aria-label="Main"
             onClick={() => setMenuOpen(false)}>
          {[["top","Home"],["menu","Menu"],["about","About"],["reviews","Reviews"],["visit","Contact"]].map(([id,label]) => (
            <a key={id} href={`#${id}`} onClick={() => selectNav(id)}
               className={activeNav === id ? "active" : ""}
               aria-current={activeNav === id ? "true" : undefined}>{label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <button className="nav-icon" aria-label="Open cart" onClick={() => setCartOpen(true)}>
            🛒{count > 0 && <span className="cart-badge">{count}</span>}
          </button>
          <a className="nav-icon" href="#reserve" aria-label="Reserve a table">👤</a>
          <button className="menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"}
                  aria-expanded={menuOpen} onClick={() => setMenuOpen(o => !o)}>☰</button>
        </div>
      </header>

      {table && (
        <div className="table-banner">
          <span>🍽️ You're ordering for <strong>Table {table}</strong> — pick your dishes and place the order, we'll bring it to you.</span>
          <button onClick={() => setTable(null)}>Not your table?</button>
        </div>
      )}

      <main id="top">
        <section className="hero coded-hero">
          <div className="hero-copy">
            <h1>TASTE THE TRADITION OF HYDERABAD</h1>
            <p className="hero-subtitle">Experience the rich flavours of authentic
              Hyderabadi cuisine, crafted with tradition and love.</p>
            <a className="order-now" href="#menu" onClick={() => selectNav("menu")}>ORDER NOW</a>
          </div>
          <img className="hero-illustration" src="/heritage-hero.webp" width="1600" height="761"
               loading="eager" fetchPriority="high"
               alt="Illustrated Hyderabadi biryani platter with Charminar and Golconda Fort" />
        </section>

        <section className="section" id="about">
          <Reveal><p className="eyebrow">Our heritage</p><h2>About NANDU</h2></Reveal>
          <div className="about-grid">
            <Reveal variant="zoom">
              <img className="about-photo" src="/gallery-1.webp" width="600" height="600"
                   loading="lazy" alt="Dum biryani served at Nandu" />
            </Reveal>
            <div className="about-text">
              <p>Born from Hyderabad's royal kitchens, our biryani is layered,
                 sealed with dough and left on dum — the way it has been done for generations.
                 Every handi is opened to order, so the saffron, mint and fried onions
                 reach your table still fragrant.</p>
              <ul className="about-pillars">
                <li><strong>Authentic recipes</strong><span>Handed-down Hyderabadi cooking, no shortcuts.</span></li>
                <li><strong>Warm ambience</strong><span>Old-city charm, made for long family meals.</span></li>
                <li><strong>Fresh ingredients</strong><span>Ground spices, fresh herbs and rice aged for biryani.</span></li>
              </ul>
              <a className="btn btn-ghost" href="#menu">Know more</a>
            </div>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {Array.from({ length: 2 }).map((_, k) => (
              <span key={k}>Paneer Tikka ✦ Butter Chicken ✦ Dum Biryani ✦ Kesar Kulfi ✦ Garlic Naan ✦ Cold Coffee ✦&nbsp;</span>
            ))}
          </div>
        </div>


        <section className="section" id="signatures">
          <Reveal><p className="eyebrow">House favourites</p><h2>Signature Dishes</h2></Reveal>
          <div className="cards">{menu.filter(i => i.signature).map(dishCard)}</div>
        </section>

        <section className="section menu-section" id="menu">
          <Reveal><p className="eyebrow">Eat &amp; drink</p><h2>The Menu</h2></Reveal>
          <Reveal variant="up" delay={100}>
            <div className="menu-controls">
              <div className="tabs">
                {categories.map(c => (
                  <button key={c} className={`tab ${c === category ? "active" : ""}`}
                          onClick={() => setCategory(c)}>{c}</button>
                ))}
              </div>
              <input className="search" type="search" placeholder="Search dishes…"
                     value={search} onChange={e => setSearch(e.target.value)} />
              <label className="veg-toggle">
                <input type="checkbox" checked={vegOnly} onChange={e => setVegOnly(e.target.checked)} /> Veg only
              </label>
            </div>
          </Reveal>
          <div className="cards">{visible.map(dishCard)}</div>
          {visible.length === 0 && <p className="empty">No dishes match that search yet.</p>}
        </section>


        <section className="section" id="gallery">
          <Reveal><p className="eyebrow">From the kitchen</p><h2>Food Gallery</h2></Reveal>
          <div className="gallery-grid">
            {[
              ["Dum biryani, sealed and slow-cooked", "50% 50%"],
              ["Charred kebabs from the tandoor", "20% 30%"],
              ["Saffron rice with fried onions and mint", "80% 60%"],
              ["Cashews, chillies and whole spices", "45% 85%"],
              ["Ghee sheen, served piping hot", "65% 25%"],
              ["Served hot, with raita on the side", "30% 75%"],
            ].map(([caption, position], i) => (
              <Reveal as="figure" className="gallery-item" variant="zoom" delay={(i % 3) * 110} key={caption}>
                <img className="gallery-photo" src={["/dish-biryani.webp","/dish-tandoori.webp","/dish-paneer-tikka.webp","/dish-dosa.webp","/dish-butter-chicken.webp","/dish-gulab-jamun.webp"][i]} width="600" height="450" loading="lazy" alt={caption} />
                <figcaption>{caption}</figcaption>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="section" id="reviews">
          <Reveal><p className="eyebrow">Guests say</p><h2>Reviews</h2></Reveal>
          <div className="cards">
            {[
              ["The paneer tikka has that proper charcoal edge you rarely get anymore. We order it every single visit.", "Priya Nair, Hyderabad", 5],
              ["Booked a table for my parents' anniversary — the dum biryani and kesar kulfi made their evening.", "Arjun Mehta, Hyderabad", 5],
              ["Our family's Sunday spot for two years now. Consistent, warm service, and the dal tastes like home.", "The Rao Family, Hyderabad", 4],
            ].map(([text, name, stars], i) => (
              <Reveal as="article" className="card review-card" variant="zoom" delay={i * 120} key={name}>
                <p className="stars" aria-label={`${stars} out of 5 stars`}>{"★".repeat(stars)}{"☆".repeat(5 - stars)}</p>
                <p>“{text}”</p><strong>— {name}</strong>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="section" id="visit">
          <Reveal><p className="eyebrow">Visit us</p><h2>Contact</h2></Reveal>
          <div className="cards visit-cards">
            <article className="card"><h3>Location</h3><p>[ADDRESS]</p>
              <a href="https://maps.google.com/?q=[ADDRESS]" target="_blank" rel="noreferrer">Get directions</a></article>
            <article className="card"><h3>Call us</h3><p><a href="tel:[PHONE]">[PHONE]</a></p>
              <a href="https://wa.me/[WHATSAPP NUMBER]" target="_blank" rel="noreferrer">Order on WhatsApp</a></article>
            <article className="card"><h3>Opening hours</h3><p>[HOURS]</p>
              <p>Kitchen hours as listed above.</p></article>
            <article className="card"><h3>Email</h3><p>[EMAIL]</p>
              <a href="#reserve">Reserve a table</a></article>
          </div>
        </section>

        <QrCodes />

        <Reveal as="section" className="section reserve" id="reserve" variant="up">
          <div>
            <p className="eyebrow">Reservations</p>
            <h2>Book a Table</h2>
            <p>Tell us when you're coming and how many of you there are —
              we'll keep a table ready and confirm on your phone.</p>
          </div>
          <form className="form" onSubmit={submitReservation}>
            <label>Name <input name="name" required placeholder="Your name" /></label>
            <label>Phone <input name="phone" required placeholder="+91 …" /></label>
            <label>Date <input name="date" type="date" required /></label>
            <label>Time <input name="time" type="time" required /></label>
            <label>Guests
              <select name="guests"><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select>
            </label>
            <input type="text" name="website" tabIndex="-1" autoComplete="off"
                   aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
            <button className="btn btn-primary" type="submit">Request reservation</button>
            {reservationMsg && <output className="output">{reservationMsg}</output>}
          </form>
        </Reveal>
      </main>

      {showAdmin && <AdminDashboard menu={menu} reloadMenu={reloadMenu} />}

      <section className="section privacy" id="privacy">
        <h2>Privacy Policy</h2>
        <p>We only use the name and phone number you share for reservations and orders,
           to confirm your booking and serve your food. We do not sell your details.
           This site uses no analytics or advertising cookies. To have your details
           removed, call us on [PHONE].</p>
      </section>

      <footer className="footer">
        <strong className="footer-brand">NANDU</strong>
        <nav className="footer-nav" aria-label="Footer">
          <a href="#top">Home</a>
          <a href="#menu">Menu</a>
          <a href="#visit">Visit Us</a>
          <a href="#reserve">Reserve a Table</a>
          <a href="#qr">Order Online</a>
        </nav>
        <span>[ADDRESS] · [HOURS] · <a href="tel:[PHONE]">[PHONE]</a> · FSSAI: [FSSAI NO.]</span>
        <span><a href="https://maps.google.com/?q=[ADDRESS]" target="_blank" rel="noreferrer">Get directions</a>
          {' · '}<a href="https://wa.me/[WHATSAPP NUMBER]" target="_blank" rel="noreferrer">Order on WhatsApp</a>
          {' · '}<a href="#privacy">Privacy policy</a>
          {' · '}<a href="#admin">Kitchen panel</a></span>
        <span className="site-version">Site version 59</span>
      </footer>

      <nav className="mobile-bar" aria-label="Quick actions">
        <a href="tel:[PHONE]">Call</a>
        <a href="https://maps.google.com/?q=[ADDRESS]" target="_blank" rel="noreferrer">Directions</a>
        <a href="#qr">Order</a>
      </nav>

      {count > 0 && (
        <button className="cart-bar" key={count} onClick={() => setCartOpen(true)}>
          View tasting list · {count} item{count === 1 ? "" : "s"} · {money(total)} incl. GST
        </button>
      )}

      {cartOpen && (
        <div className="dialog-backdrop" onClick={() => setCartOpen(false)}>
          <div className="dialog" role="dialog" aria-label="Your tasting list" onClick={e => e.stopPropagation()}>
            <h2>Your tasting list</h2>
            <label className="table-picker">Table number (if you're dining in)
              <input type="number" min="1" max="200" placeholder="e.g. 5"
                     value={table ?? ""}
                     onChange={e => {
                       const n = Number(e.target.value);
                       setTable(Number.isInteger(n) && n >= 1 && n <= 200 ? n : null);
                     }} />
            </label>
            {cartLines.length === 0 && <p>Your tasting list is empty.</p>}
            {cartLines.map(({ item, qty }) => {
              const slug = item.slug || item.id;
              return (
                <div className="cart-row" key={slug}>
                  <span>{item.name}<br /><small>{money(item.price)} each</small></span>
                  <span className="qty">
                    <button onClick={() => setQty(slug, qty - 1)}>−</button> {qty}{" "}
                    <button onClick={() => setQty(slug, qty + 1)}>+</button>
                  </span>
                  <strong>{money(item.price * qty)}</strong>
                </div>
              );
            })}
            {count > 0 && <p className="cart-total">Subtotal {money(subtotal)} + GST (5%) {money(gst)} = {money(total)}</p>}
            {orderMsg && <p className="output">{orderMsg}</p>}
            {trackedOrder && (
              <div className="order-tracker">
                <strong>Order status: {trackedOrder.status}</strong>
                <div className="tracker-steps">
                  {["placed", "preparing", "ready", "completed"].map(step => (
                    <span key={step}
                      className={["placed","preparing","ready","completed"].indexOf(trackedOrder.status) >=
                        ["placed","preparing","ready","completed"].indexOf(step) ? "done" : ""}>
                      {step}
                    </span>
                  ))}
                </div>
                <small>Updates automatically as the kitchen works on your order.</small>
              </div>
            )}
            <div className="dialog-actions">
              <button className="btn btn-ghost" onClick={() => setCartOpen(false)}>Keep browsing</button>
              {count > 0 && <button className="btn btn-primary" onClick={placeOrder}>Place order</button>}
            </div>
          </div>
        </div>
      )}

      <button className={`to-top ${scrolled ? "show" : ""}`}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button>
    </>
  );
}
