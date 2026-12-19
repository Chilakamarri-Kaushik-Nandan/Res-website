# Changing your menu and hours — owner's guide

## Menu and prices
1. Open `client/src/data/menu.json`.
2. Each dish looks like: name, category, price, veg (true/false), description.
3. Change a price by editing its number. Add a dish by copying a block and
   changing the name, slug (lowercase-with-dashes) and price.
4. Save, then redeploy (your developer/hosting does this in one click),
   or use the kitchen panel at `yoursite.com/#admin` to add dishes and mark
   items sold out without touching code.

## Opening hours, address, phone
- These appear in the website footer and Visit Us section.
- Ask your developer to replace [HOURS], [ADDRESS], [PHONE] once, or set
  RESTAURANT_ADDRESS / RESTAURANT_PHONE in the hosting settings.
- Keep Google Business Profile hours in sync — that is what most guests see.

## Orders and reservations
- Table QR codes open the menu for that table; orders appear in the kitchen
  panel (`/#admin`) — enter your admin key once per device.
- Move each order: Placed → Preparing → Ready → Completed. Guests see the
  status on their phone automatically.

## If something breaks
- Check the site loads on your phone. Note the time and what you tapped.
- Send that to your developer. Uptime monitoring will already have alerted them.
