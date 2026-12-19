# NANDU — Handover Checklist

## Fields the owner must fill in
- [ ] [ADDRESS] — full restaurant address (footer, Visit Us, schema, Maps link)
- [ ] [PHONE] — click-to-call number (footer, schema, privacy policy)
- [ ] [EMAIL] — contact email (Visit Us section, server profile)
- [ ] [HOURS] — opening hours, e.g. "Mon–Sun 11 AM – 11 PM"
- [ ] [FSSAI NO.] — FSSAI licence number (footer)
- [ ] [WHATSAPP NUMBER] — WhatsApp ordering number, country code + number, digits only
- [ ] Real menu items and prices — edit `client/src/data/menu.json`
- [ ] Domain name and where it is registered
- [ ] ADMIN_KEY for the kitchen panel (set in hosting env vars)
- [ ] MONGODB_URI if persistent orders/reservations are wanted

## Handover checklist
- [ ] Domain registered in the owner's name, DNS pointing to hosting
- [ ] Hosting account in the owner's name (Render/Railway/VPS), billing set up
- [ ] All logins (hosting, domain, MongoDB Atlas, Google Business) in owner's name
- [ ] Env vars set: ADMIN_KEY, MONGODB_URI, RESTAURANT_ADDRESS/PHONE if used
- [ ] HTTPS working, site tested on a phone
- [ ] QR table cards regenerated with the live domain and printed
- [ ] Backups: MongoDB Atlas automatic backups on; code in a Git repo the owner can access
- [ ] Uptime monitoring (e.g. UptimeRobot free) alerting the owner
- [ ] Google Business Profile updated with website link, hours, phone
- [ ] Owner guide (OWNER-GUIDE.md) handed over and walked through once
