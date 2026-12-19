export function requireAdmin(req, res, next) {
  const key = process.env.ADMIN_KEY;
  if (!key) return next(); // open for local development; set ADMIN_KEY in production
  if (req.get("x-admin-key") === key) return next();
  return res.status(401).json({ error: "Admin key required (x-admin-key header)." });
}
