# Goyal Agencies Wholesale Advertisement Popup & Product Offer System

Deliver a responsive, Admin-controlled first-visit advertisement popup without altering existing database schemas, paired with an interactive per-product "OFFER" tag, highlighted offer breakdown inside the product detail modal, and an Admin-hosted Supabase SQL migration viewer.

## User Review & Critical Decisions

> [!IMPORTANT]
> **Clarified Choices Confirmed**: All architectural and UX choices below incorporate your confirmed answers from our design alignment.

- **Popup Frequency**: Displays **once per browser session** per visitor when enabled in Admin (tracked via browser `sessionStorage` so returning across pages does not annoy buyers, while opening cleanly on a fresh visit/tab).
- **Offer Tag Interaction**: Clicking a product's **OFFER** tag (or the product card itself) opens the full **Product Details Modal** with the active wholesale offer block visually highlighted and scrolled into focus alongside all product specifications.
- **Database Storage & SQL Query Visibility**: Product offer fields (`offer_enabled`, `offer_title`, `offer_details`) use dedicated PostgreSQL columns on `public.products`, and the **complete updated SQL query** is displayed inside the Admin Panel with a one-click copy action—plus an automatic resilient write fallback so product edits never fail even before you execute the SQL in Supabase.

---

## 1. Overview & Core Concept

- **What It Does**:
  1. **First-Load Advertisement Popup**: Shows a large, centered promotional creative covering over half the viewport on first site entry across phones, tablets, laptops, and desktop monitors, with an accessible close (`×`) button and full Admin upload + ON/OFF toggle control.
  2. **Per-Item Offer Tag & Offer Details**: Gives every wholesale item an optional **"OFFER"** tag alongside stock/featured indicators; clicking the tag or product opens complete commodity specs plus the exact running wholesale deal, minimum qualifying quantity/terms, and one-tap WhatsApp quote CTA.
  3. **Admin SQL Viewer**: Surfaces the updated SQL migration directly inside the Admin Panel so database schema updates remain transparent, copyable, and one click away.
- **Target Audience**: Wholesale grocery retailers, kirana owners, caterers, and institutional buyers browsing on mobile devices or shop computers, plus Goyal Agencies administrators updating seasonal rates and bulk promotions daily.
- **Key Value**: Highlights time-sensitive mandi deals on entry without requiring developer edits or risky database changes for promotional banners, while giving buyers transparent offer terms per commodity.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **First-Visit Advertisement Popup Flow**:
   - Visitor lands on any public storefront route (`/` Home, `/products` Catalogue, `/contact` Contact — never `/admin`).
   - Application verifies popup configuration (`enabled === true` and valid `imageUrl`) and checks `sessionStorage` to ensure it has not already been shown in the current session.
   - Modal fades smoothly over a dark dimmed backdrop (`bg-slate-950/75`), rendering the uploaded advertisement graphic centered across more than half of the screen width and height (`>50%` viewport footprint balanced cleanly with margins so it never clips).
   - Visitor taps the top-right `×` close button (44×44px touch target), presses `Escape`, or taps outside the frame to dismiss and immediately browse the catalogue.
2. **Product "OFFER" Tag & Highlighted Details Flow**:
   - Product cards display a crisp, interactive **OFFER** badge (`button` element stopping card-click propagation cleanly) whenever Admin turns Offer ON for that SKU.
   - Clicking the **OFFER** tag or clicking the product card opens `ProductDetailModal`. When triggered from the **OFFER** tag, the modal focuses and briefly highlights the dedicated **Active Wholesale Offer** panel showing the offer headline, full offer description/conditions, standard pack specs, and a pre-filled WhatsApp inquiry link mentioning the deal.
3. **Admin Control Panel Flow**:
   - **Advertisement Popup Controls**: Located cleanly inside Admin **Business Settings** (or dedicated section at top of Settings) featuring an ON/OFF toggle, direct image upload (Supabase Storage CDN + local fallback) or URL paste, live preview thumbnail, and a **"Preview Live Popup"** button.
   - **Product Offer Controls**: Inside the **Products** tab (both in the Add/Edit Product modal and quick status view in the product list), Admins can toggle Offer ON/OFF per SKU, customize the offer tag label (defaults to `OFFER`), and enter rich offer details.
   - **Updated SQL Query Viewer**: Located inside the Admin **Products** / **Business Settings** bar as an expandable **"Updated Supabase SQL"** panel displaying the exact `ALTER TABLE` and `CREATE TABLE` SQL with a single **Copy SQL** button.

### Visual Identity & Theme

- **Aesthetic Direction**: High-density wholesale trade clarity matching the existing slate-900 / indigo-700 storefront and warm stone/amber Admin portal—no cluttered flash-sale timers or neon clutter.
- **Color Palette & Contrast**:
  - Storefront surfaces retain crisp white cards (`#FFFFFF`) over slate-100 (`#F1F5F9`), deep navy/slate headers (`#0F172A`), and indigo primary actions (`#4338CA`).
  - **OFFER** tag and Offer Detail highlight use high-contrast warm amber/crimson-tinted semantic framing paired with explicit text (`OFFER`) and tag icon so state is never conveyed by color alone.
- **Responsive Viewport Sizing**:
  - **Mobile (`<640px`)**: Popup spans ~`90vw` width and up to `75vh` height, centered with clear close button.
  - **Tablet (`640px–1023px`)**: Popup spans ~`78vw` width and up to `78vh` height.
  - **Laptop & Desktop (`>=1024px`)**: Popup spans ~`60vw–68vw` (`max-w-4xl`) and up to `80vh` height (`min-h-[52vh]` visual footprint when loaded), ensuring >50% screen coverage cleanly framed without horizontal scrollbars.
- **Interactive Feedback**: Modal entrances settle within `150–200ms` using `transform` and `opacity`; Admin toggles/saves show immediate toast confirmation; clicking **Copy SQL** switches button state cleanly to `"Copied!"`.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Store Advertisement Popup Config inside Existing `catalogue_export_config` JSONB**
  - *Chosen Approach*: Nest `adPopup` settings (`enabled`, `imageUrl`) inside the existing `business_settings.catalogue_export_config` JSONB column on Supabase.
  - *Why*: Strictly honors the rule to make **zero database/SQL schema changes** for the popup while persisting Admin uploads and ON/OFF state across restarts and deployments.
  - *Alternatives Considered*: Adding new SQL columns on `business_settings`—unnecessary when `catalogue_export_config` JSONB is already synchronized with Supabase.

- **Decision 2: Product Offer SQL Columns with Resilient Graceful Fallback**
  - *Chosen Approach*: Support `offer_enabled`, `offer_title`, and `offer_details` columns on `public.products`, show the exact `ALTER TABLE` SQL inside Admin Panel, and fall back seamlessly if Supabase has not yet executed the migration.
  - *Why*: Gives clean first-class SQL columns in Supabase as requested while guaranteeing that editing or creating products in Admin never throws an error before the Admin runs the SQL query in Supabase.
  - *Alternatives Considered*: Hard failing product saves until SQL is run—rejected because it would interrupt Admin operations during rollout.

- **Decision 3: Centerpiece Responsive Aspect-Preserving Popup Frame**
  - *Chosen Approach*: Render the Admin-uploaded advertisement image inside a responsive `aspect-auto` / `max-h` centered container using `object-contain` on a clean dark-translucent backdrop with a floating high-contrast `×` close button.
  - *Why*: Admins upload flyers of varying proportions (square WhatsApp creatives, vertical posters, wide banners); preserving aspect ratio inside a >55% viewport container guarantees zero cropped text across all phone, tablet, laptop, and monitor resolutions.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                       SUPABASE POSTGRESQL                          │
│  business_settings.catalogue_export_config (JSONB -> adPopup)      │
│  products (offer_enabled, offer_title, offer_details + fallback)   │
└───────────────────────────────┬────────────────────────────────────┘
                                │ (Express API + Local JSON Mirror)
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│                       EXPRESS SERVER ROUTES                        │
│  GET /api/settings   ·  PUT /api/admin/settings (adPopup config)   │
│  GET /api/products   ·  POST/PUT /api/admin/products (offer data)  │
│  GET /api/admin/sql-schema (provides updated copyable SQL script)  │
└───────────────┬───────────────────────────────────┬────────────────┘
                │                                   │
                ▼                                   ▼
┌───────────────────────────────┐   ┌────────────────────────────────┐
│      PUBLIC STOREFRONT        │   │          ADMIN PANEL           │
│                               │   │                                │
│ ┌───────────────────────────┐ │   │ ┌────────────────────────────┐ │
│ │ AdPopupModal (First Load) │ │   │ │ Business Settings Tab      │ │
│ │ - Checks sessionStorage   │ │   │ │ - Popup ON/OFF & Upload    │ │
│ │ - >50% Centered Creative  │ │   │ └────────────────────────────┘ │
│ │ - High-contrast Close (X) │ │   │ ┌────────────────────────────┐ │
│ └───────────────────────────┘ │   │ │ Products Tab & Modal       │ │
│ ┌───────────────────────────┐ │   │ │ - Offer ON/OFF + Title     │ │
│ │ ProductCard & Details     │ │   │ │ - Offer Details Textarea   │ │
│ │ - Clickable "OFFER" Tag   │ │   │ │ - Updated SQL Query Box    │ │
│ │ - Highlighted Offer Block │ │   │ └────────────────────────────┘ │
│ └───────────────────────────┘ │   └────────────────────────────────┘
└───────────────────────────────┘
```

### Data Model & State

- **Advertisement Popup State** (stored inside `BusinessSettings.catalogueExportConfig.adPopup`):
  - `enabled: boolean` (default `false`)
  - `imageUrl: string` (uploaded asset URL from Supabase Storage or external URL)
  - Client session flag: `sessionStorage` key cleared only on new browser tab/session, ensuring one clean impression per session.
- **Product Offer Fields** (on `Product`):
  - `offerEnabled: boolean` (controls visibility of the clickable `OFFER` badge on cards and detail views)
  - `offerTitle: string` (short headline/badge text shown on tag/header, defaults to `"Special Offer"` when omitted)
  - `offerDetails: string` (full wholesale offer breakdown shown inside the Product Details modal)

### Interactive Component & State Mapping

- **First-Visit Ad Popup Component**: Subscribes to `SettingsContext`; displays once per session when `enabled` is true and `imageUrl` is populated; supports close button click, backdrop click, `Escape` key handler, and Admin test-preview trigger.
- **Product Card**: Renders an interactive `<button type="button">` **OFFER** tag when `product.offerEnabled` is true; clicking calls `onViewDetails(product, { highlightOffer: true })` cleanly without triggering double events, while regular card clicks pass standard product detail view (which still prominently displays the active Offer panel whenever `offerEnabled` is true).
- **Product Detail Modal**: Accepts optional highlight focus state; renders a distinct highlighted **Wholesale Offer** section right under pricing/packing specs and includes the active offer inside the pre-filled WhatsApp quote link.
- **Admin Portal**:
  - Business Settings holds Advertisement Popup ON/OFF, image uploader, live preview, and test modal trigger.
  - Products Tab & Add/Edit Modal hold per-product Offer ON/OFF toggle, Offer headline/details fields, and an expandable **Updated Supabase SQL Query** drawer/panel synced directly with the server schema endpoint so Admins can copy and execute the `ALTER TABLE` SQL anytime.
