# E-Commerce Conversion Funnel Analysis

A Product Analytics portfolio case study built as an interactive dashboard: funnel, segmentation, root cause analysis, RICE prioritization and an A/B test design.

> **Data notice:** The dashboard ships with a **synthetic, illustrative dataset** (20,000 generated records, seeded so it is reproducible). It is not real business data. Load your own CSV to compute real values. Nothing is uploaded; parsing happens in your browser.

## Load your data

Click **Load your CSV**. Required columns (case-insensitive header):

`user_id, event_date (YYYY-MM-DD), device, city, category, acquisition_channel, experiment_group, product_viewed, cart_added, checkout_started, payment_attempted, payment_success, order_completed, cancelled, repeat_order_30d` plus `revenue` (or `cart_value` as a fallback).

The full expected schema also includes `order_id, product, quantity, unit_price, discount_pct, cart_value, delivery_hours, delivered, rto, rating, support_contact`.

Flag columns accept `1/0`, `true/false` or `yes/no`.

## How metrics are calculated

- **Stage users:** distinct `user_id` with the stage flag set. Stage conversion = users at stage / users at previous stage. Drop-off = 100% minus stage conversion.
- **Overall conversion:** order completed users / product viewed users.
- **Cart-to-checkout, checkout-to-payment:** stage ratios as above. **Payment success rate:** payment success / payment attempted.
- **AOV:** summed `revenue` / completed orders. **Cancellation and repeat rates:** divided by completed orders.
- **Anomalies:** segments with 200+ users whose stage conversion is below the overall rate. They are surfaced as candidates, not conclusions.
- **RICE inputs** and the experiment's MDE are illustrative planning assumptions you can edit in the page.

## Files

```
ecommerce-funnel/
├── index.html
├── style.css
├── script.js
└── README.md
```

No build step or dependencies (Google Fonts only, with a system fallback).

## Run and deploy

Open `index.html`, or run `python3 -m http.server`. For GitHub Pages: push the folder, then **Settings > Pages**, choose the branch and root folder.
