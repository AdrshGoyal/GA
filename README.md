# GOYAL AGENCIES — B2B Wholesale Product Catalogue

A production-ready digital wholesale product catalogue and enquiry platform built for **Goyal Agencies** (Gohad, District Bhind, Madhya Pradesh).

> **Important Architecture Notice**:
> - This application operates completely **WITHOUT ANY AI / LLM / Gemini APIs**.
> - No AI API keys or third-party paid AI subscriptions are required.
> - Built with standard full-stack React, Express, and secure server-side session authentication.

---

## Key Features

1. **Public Digital Wholesale Catalogue**:
   - Mobile-first, responsive catalogue for retail kirana owners, caterers, and bulk commodity buyers.
   - Commodity search by name, brand, or packing size.
   - Category filtering (Sugar, Wheat, Pulses, Mustard/Rai, Edible Oils, Spices, FMCG).
   - Clear availability statuses: *In Stock*, *Limited Stock*, *Bulk Order Only*, *Out of Stock*.
   - **Zero Shopping Cart / Checkout**: Designed strictly as a wholesale B2B catalogue with direct enquiries.

2. **WhatsApp Click-to-Chat Integration**:
   - Every product includes an *"Enquire on WhatsApp"* button with pre-filled message:
     `"Hello Goyal Agencies, I am interested in [PRODUCT NAME] ([PACK SIZE]). Please share the wholesale price and availability."`
   - Configurable WhatsApp phone number from the Admin Settings.

3. **Wholesale Enquiry Management**:
   - Interactive wholesale quotation form capturing Customer Name, Shop/Firm Name, Mobile Number, Town, Product, and Bulk Quantity.
   - Direct storage in backend database with instant administrative notifications.

4. **Secure Server-Side Admin Panel (`/admin`)**:
   - **Strict URL Privacy**: No public links to `/admin` on the website.
   - **Server-Side Authentication**: Passwords hashed using cryptographic `scrypt` with individual salts; signed HTTP-only session cookies.
   - **Brute-Force Rate Limiting**: Automatically blocks repeated invalid attempts.
   - **Full Product CRUD**: Add, edit, change pack sizes, upload images, toggle featured, and delete products.
   - **Category Management**: Create, reorder, and organize commodity categories.
   - **Enquiry Lead Manager**: 1-click WhatsApp or phone call back to buyers, with status tracking (*NEW*, *CONTACTED*, *QUOTE_SENT*, *COMPLETED*).
   - **Live Business Settings**: Update business contact info, address in Gohad, GSTIN, and trading hours in real-time.

---

## 1. Installation

```bash
# Clone the repository
git clone <repo_url>
cd goyal-agencies-catalogue

# Install dependencies
npm install
```

---

## 2. Running Locally

```bash
# Start development server (runs full-stack Express + Vite on port 3000)
npm run dev
```

Visit the website at: `http://localhost:3000`

---

## 3. Environment Variables Configuration

Copy `.env.example` to `.env`:

```bash
Copy-Item .env.example .env
```

| Variable | Description | Default / Example |
|---|---|---|
| `ADMIN_EMAIL` | Authorized Admin email address | `admin@goyalagencies.com` |
| `ADMIN_INITIAL_PASSWORD` | Initial master password on first production boot | Set a unique strong password |
| `ADMIN_INITIAL_SECRET_CODE` | Initial secret-code login credential (used only when no code is configured) | Leave empty unless setting an initial code |
| `SESSION_SECRET` | Secret string for cryptographically signing sessions (required in production) | Custom random string of at least 32 characters |
| `BUSINESS_NAME` | Display name of the wholesale firm | `GOYAL AGENCIES` |
| `BUSINESS_CITY` | Business city | `Gohad` |
| `BUSINESS_PHONE` | Direct calling phone | `+91 98262 54321` |
| `BUSINESS_WHATSAPP` | WhatsApp number with country code (no dashes) | `+919826254321` |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | Optional SMTP server and authentication for enquiry notifications | Leave empty to disable email |
| `SMTP_PORT` | SMTP server port (`465` uses TLS; other ports use STARTTLS when supported) | `587` |
| `SMTP_FROM` | Optional sender address; defaults to `SMTP_USER` | Leave empty to use SMTP username |
| `ENQUIRY_NOTIFICATION_EMAIL` | Address that receives new enquiry notifications | Set the desired recipient |

---

## 4. Admin Access & First-Time Login

1. Go to your browser and enter the private admin URL:
   ```
   http://localhost:3000/admin
   ```
2. Enter the admin email and password configured in `.env` before first production startup.
3. Click **Secure Sign In**.

---

## 5. Changing Admin Credentials Securely

1. Log into the Admin Panel (`/admin`).
2. Click on the **Admin Security** tab.
3. Enter your **Current Password**.
4. Enter your new Email and/or new strong Password.
5. Click **Save New Credentials**. The password will be immediately re-hashed using `scrypt` and persisted to the secure store.

---

## 6. Managing Products (Add, Edit, Delete)

1. Open the **Products** tab in the Admin Panel.
2. Click **+ Add New Product**:
   - Enter **Product Name** (e.g. *Premium Crystal Sugar M-30*).
   - Enter **Brand** (e.g. *Dhampur / Goyal Select*).
   - Choose **Category** (e.g. *Sugar & Sweeteners*).
   - Specify **Standard Pack Size** (e.g. *50 kg Bag*, *15 Litre Tin*).
   - Set **Availability Status** (*In Stock*, *Limited Stock*, *Bulk Booking*).
   - Upload an Image or paste an image link.
   - Enter Min Wholesale Order (e.g. *10 Bags*).
   - Toggle **Featured Product** if you want it on the homepage.
3. Click **Create Product**. The product is immediately visible on the public website.

---

## 7. Uploading Product Images

- In the **Add/Edit Product** modal, click **Upload Image File**.
- Images (JPG, PNG, WEBP) are saved directly in `public/uploads/` with unique filenames and served statically by Express.

---

## 8. Configuring the WhatsApp Number

1. Go to the **Business Settings** tab in `/admin`.
2. Update the **WhatsApp Number** field (ensure country code `+91` is included, e.g. `+919826254321`).
3. Click **Save Business Settings**. All *"Enquire on WhatsApp"* buttons across all product cards and modals will instantly route messages to your new WhatsApp number.

---

## 9. Production Build & Deployment

```bash
# Build the production bundle
npm run build

# Start production server
npm start
```

---

## 10. Business Profile

- **Firm Name**: GOYAL AGENCIES
- **Location**: Gohad, District Bhind, Madhya Pradesh — 477116
- **Specialization**: Wholesale grain, sugar, edible oils, pulses, mustard/rai & FMCG grocery distribution.
