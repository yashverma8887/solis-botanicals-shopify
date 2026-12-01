# Solis Botanicals — Shopify Dawn Rebrand & "Build Your Box" (Task 2)

Complete **zero-app** Shopify Dawn customization + interactive storefront preview built for the Cultre Boat Web Developer Assignment.

## Folder Contents
- **`shopify-dawn/`** — Genuine Shopify Dawn Liquid sections, snippets, CSS, JS, and JSON templates ready to paste/upload into your free **Shopify Partner Dev Store (Dawn theme)**:
  - `sections/build-your-box.liquid` — Theme-editor configurable "Build Your Box" section (collection picker, box size, gift note toggle).
  - `assets/build-your-box.css` & `assets/build-your-box.js` — 3-slot visual tray, variant price updates, single `POST /cart/add.js` multi-item submit with shared `_box_id` properties, and unified `POST /cart/update.js` box quantity/remove actions.
  - `snippets/cart-box-group.liquid` + `CART_DRAWER_PATCH.md` — Groups all 3 items sharing `_box_id` into **one unified Box card** inside Dawn's Cart Drawer & `/cart` page.
  - `sections/solis-hero.liquid`, `sections/solis-ritual-benefits.liquid`, `templates/index.json`, `templates/page.build-your-box.json`.
- **`products-import.csv`** — Ready-to-import test product catalog (6 Solis Botanicals skincare products with variants).
- **`index.html` & `build-your-box.html`** — Interactive storefront simulator you can deploy directly to **Vercel** & **GitHub**.

## How It Works Without Apps
1. Shopper selects 3 items (and variants + optional gift note) on `/pages/build-your-box`.
2. Clicking **Add Box to Cart** sends one `POST /cart/add.js` request containing all 3 variant IDs stamped with the same `_box_id` (e.g. `BOX-M1X9K`) and `_box_name` line-item properties.
3. Dawn's `cart-drawer.liquid` & `main-cart-items.liquid` group all cart lines sharing that `_box_id` via `snippets/cart-box-group.liquid`, displaying a 3-thumbnail collage, combined price, and unified `+ / - / Remove Box` controls.
