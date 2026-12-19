import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Reveal from "./Reveal.jsx";

// Printable QR codes for restaurant tables.
// Each QR opens this site with ?table=N, so orders are tagged with the table.
// Set "Website address" to your deployed URL before printing — QR codes
// pointing at localhost only work on the same computer.
export default function QrCodes() {
  const [baseUrl, setBaseUrl] = useState(
    () => window.location.origin + window.location.pathname
  );
  const [tableCount, setTableCount] = useState(10);
  const [images, setImages] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const base = baseUrl.trim().replace(/\?table=\d+$/, "").replace(/\/$/, "");
    const count = Math.min(Math.max(Number(tableCount) || 1, 1), 100);
    Promise.all(
      Array.from({ length: count }, async (_, i) => {
        const table = i + 1;
        const url = `${base}/?table=${table}#menu`;
        const dataUrl = await QRCode.toDataURL(url, {
          width: 480, margin: 2, color: { dark: "#5C0A1E", light: "#ffffff" },
        });
        return { table, url, dataUrl };
      })
    ).then(result => { if (!cancelled) setImages(result); }).catch(() => {});
    return () => { cancelled = true; };
  }, [baseUrl, tableCount]);

  const isLocal = /localhost|127\.0\.0\.1/.test(baseUrl);

  return (
    <section className="section qr-section" id="qr">
      <Reveal>
        <p className="eyebrow">QR scan &amp; order</p>
        <h2>Table QR codes</h2>
        <p>Print one QR code per table. Guests scan it, land straight on the menu,
          and their order reaches the kitchen tagged with their table number —
          no app, no waiting for a server to take the order.</p>
      </Reveal>

      <Reveal variant="up" delay={100}>
        <div className="qr-controls">
          <label>Website address
            <input value={baseUrl} onChange={e => setBaseUrl(e.target.value)}
                   placeholder="https://your-restaurant-domain.in" />
          </label>
          <label>Number of tables
            <input type="number" min="1" max="100" value={tableCount}
                   onChange={e => setTableCount(e.target.value)} />
          </label>
          <button className="btn btn-primary" onClick={() => window.print()}>
            Print QR sheet
          </button>
        </div>
        {isLocal && (
          <p className="qr-warning">⚠️ This address is <strong>localhost</strong>, so these QR codes
            only work on this computer. Deploy the site first, then paste your live
            website address above before printing for real tables.</p>
        )}
      </Reveal>

      <div className="qr-grid">
        {images.map(({ table, url, dataUrl }, i) => (
          <Reveal as="article" className="qr-card" variant="zoom" delay={(i % 4) * 80} key={table}>
            <h3>Table {table}</h3>
            <img src={dataUrl} alt={`QR code to order from table ${table}`} />
            <p>Scan to see the menu<br />&amp; order</p>
            <small>{url}</small>
            <a className="btn btn-ghost qr-download" href={dataUrl}
               download={`table-${table}-qr.png`}>Download PNG</a>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
