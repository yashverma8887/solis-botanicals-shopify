# Integrating Grouped Box Rendering into Dawn's Cart Drawer & Cart Page

Because Shopify Dawn's `snippets/cart-drawer.liquid` and `sections/main-cart-items.liquid` iterate over `cart.items`, add these two small Liquid hooks so grouped boxes render cleanly as **one Box card** instead of 3 separate rows.

## Step 1: Load `build-your-box.css` & `build-your-box.js` globally in `layout/theme.liquid`
Inside `<head>` of `layout/theme.liquid` (so cart drawer styling & quantity buttons work on every page):
```liquid
{{ 'build-your-box.css' | asset_url | stylesheet_tag }}
<script src="{{ 'build-your-box.js' | asset_url }}" defer="defer"></script>
```

## Step 2: Update `snippets/cart-drawer.liquid`
Find `{%- for item in cart.items -%}` inside `snippets/cart-drawer.liquid`.

**Before** the `{%- for item in cart.items -%}` loop, add:
```liquid
{%- assign rendered_box_ids = '|' -%}
```

**Right inside** `{%- for item in cart.items -%}`, check if `item` belongs to a box:
```liquid
{%- assign item_box_id = '' -%}
{%- for prop in item.properties -%}
  {%- if prop.first == '_box_id' -%}
    {%- assign item_box_id = prop.last -%}
  {%- endif -%}
{%- endfor -%}

{%- if item_box_id != blank -%}
  {%- assign box_token = '|' | append: item_box_id | append: '|' -%}
  {%- unless rendered_box_ids contains box_token -%}
    {% render 'cart-box-group', item: item, cart: cart, rendered_box_ids: rendered_box_ids %}
    {%- assign rendered_box_ids = rendered_box_ids | append: item_box_id | append: '|' -%}
  {%- endunless -%}
  {%- continue -%}
{%- endif -%}
```

## Step 3: Repeat the exact same 2 snippets in `sections/main-cart-items.liquid`
Put `{%- assign rendered_box_ids = '|' -%}` above `{%- for item in cart.items -%}` and the `{%- if item_box_id != blank -%}` block right inside the loop (wrapped in `<tr class="cart-item"><td colspan="5">` for valid table markup on `/cart`), so both the **slide-over Cart Drawer** and the **`/cart` page** show all 3 products together as one box!
