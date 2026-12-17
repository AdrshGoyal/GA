import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  supabase,
  isSupabaseConfigured,
  hasSupabaseSecretKey,
  SUPABASE_URL,
  SUPABASE_STORAGE_BUCKET
} from './supabase.js';

export interface DatabaseStatus {
  connected: boolean;
  provider: 'supabase' | 'local';
  mode: 'read_write' | 'read_only' | 'local_only';
  label: string;
  projectRef?: string;
  storageBucket?: string;
  checkedAt: string;
  error?: string;
}

export interface AdPopupConfig {
  enabled: boolean;
  imageUrl: string;
  altText?: string;
  headerText?: string;
  headerSubtext?: string;
}

export interface CatalogueExportConfig {
  showImage: boolean;
  showPrice: boolean;
  showQuantity: boolean;
  showMinOrder: boolean;
  showBrand: boolean;
  showDescription: boolean;
  showAvailability: boolean;
  priceNote?: string;
  customHeaderTitle?: string;
  adPopup?: AdPopupConfig;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  city: string;
  district: string;
  state: string;
  address: string;
  pincode: string;
  phone: string;
  altPhone: string;
  whatsapp: string;
  email: string;
  googleMapsUrl: string;
  gstin: string;
  aboutUs: string;
  serviceArea: string;
  businessHours: string;
  minOrderPolicy: string;
  dispatchInfo: string;
  logoUrl?: string;
  catalogueExportConfig?: CatalogueExportConfig;
}

export interface CustomQRCode {
  id: string;
  title: string;
  description: string;
  image: string;
  category?: 'PAYMENT' | 'WHATSAPP' | 'GST' | 'OTHER';
  order: number;
  isActive: boolean;
  createdAt: string;
}

export interface PartnerBrand {
  id: string;
  name: string;
  logo: string;
  description?: string;
  website?: string;
  category?: string;
  order: number;
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  iconName?: string;
  order: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  categoryId: string;
  packSize: string;
  price?: string;
  description: string;
  image: string;
  availability: 'IN_STOCK' | 'LOW_STOCK' | 'BULK_ORDER_ONLY' | 'OUT_OF_STOCK';
  isFeatured: boolean;
  whatsappEnabled: boolean;
  minQuantity?: string;
  tags?: string[];
  offerEnabled?: boolean;
  offerTitle?: string;
  offerDetails?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  id: string;
  customerName: string;
  businessName: string;
  mobileNumber: string;
  cityArea: string;
  productInterest: string;
  requiredQuantity: string;
  message: string;
  status: 'NEW' | 'CONTACTED' | 'QUOTE_SENT' | 'COMPLETED' | 'ARCHIVED';
  createdAt: string;
  notes?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  secretCodeHash?: string;
  secretCodeSalt?: string;
  updatedAt: string;
}

export interface AdminSession {
  sessionId: string;
  email: string;
  createdAt: number;
  expiresAt: number;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ENQUIRIES_FILE = path.join(DATA_DIR, 'enquiries.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const QR_CODES_FILE = path.join(DATA_DIR, 'qr_codes.json');
const PARTNER_BRANDS_FILE = path.join(DATA_DIR, 'partner_brands.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function atomicWriteJson<T>(filePath: string, data: T): void {
  const nextContent = JSON.stringify(data, null, 2);
  try {
    if (fs.existsSync(filePath)) {
      const currentContent = fs.readFileSync(filePath, 'utf-8');
      if (currentContent === nextContent) {
        return;
      }
    }
  } catch {
    // Proceed to write if read failed
  }
  fs.writeFileSync(filePath, nextContent, { encoding: 'utf-8', mode: 0o644 });
}

function readJsonFile<T>(filePath: string, defaultData: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content) as T;
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
  }
  atomicWriteJson(filePath, defaultData);
  return defaultData;
}

// Password hashing utilities using secure crypto scrypt
export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return {
    hash: derivedKey.toString('hex'),
    salt,
  };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derivedKey = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(hash, 'hex');
  return crypto.timingSafeEqual(derivedKey, keyBuffer);
}

// Default initial state
const defaultCatalogueExportConfig: CatalogueExportConfig = {
  showImage: true,
  showPrice: true,
  showQuantity: true,
  showMinOrder: true,
  showBrand: false, // Brand/mill name removed from default catalogue
  showDescription: true,
  showAvailability: true,
  priceNote: "Wholesale rates fluctuate with daily market arrivals. Contact desk for current net booking prices.",
  customHeaderTitle: "WHOLESALE PRODUCT CATALOGUE",
  adPopup: {
    enabled: false,
    imageUrl: "",
    altText: "Special Wholesale Promotion",
    headerText: "Special Wholesale Announcement",
    headerSubtext: ""
  }
};

function normalizeExportConfig(raw?: Partial<CatalogueExportConfig> | null): CatalogueExportConfig {
  return {
    ...defaultCatalogueExportConfig,
    ...(raw || {}),
    adPopup: {
      enabled: false,
      imageUrl: "",
      altText: "Special Wholesale Promotion",
      headerText: "Special Wholesale Announcement",
      headerSubtext: "",
      ...((raw && raw.adPopup) || {})
    }
  };
}

const defaultSettings: BusinessSettings = {
  businessName: "GOYAL AGENCIES",
  tagline: "Wholesale Distributorship & Bulk Supply Specialist",
  city: "Gohad",
  district: "Bhind",
  state: "Madhya Pradesh",
  address: "Main Market Road, Gohad, District Bhind, M.P. - 477116",
  pincode: "477116",
  phone: "+91 62661 57385",
  altPhone: "+91 62661 57385",
  whatsapp: "+916266157385",
  email: "goyaladarsh49@gmail.com",
  googleMapsUrl: "https://maps.app.goo.gl/CUMTFvVp9fQsVcz46",
  gstin: "23AAAPG1234F1Z9 (Provided with B2B Invoice)",
  aboutUs: "Goyal Agencies is a trusted wholesale distributor and bulk supplier located in Gohad, District Bhind (M.P.). We supply genuine quality commodities, food grains, sugar, edible oils, pulses, and grocery goods to retailers, sweet shops, caterers, and bulk buyers with competitive wholesale pricing and reliable regional dispatch.",
  serviceArea: "Gohad, Bhind, Mehgaon, Gwalior, Morena, Dabra, Lahar and surrounding MP/UP border districts",
  businessHours: "Mon - Sat: 8:30 AM to 8:30 PM (Sunday: Bulk Dispatch on Prior Booking)",
  minOrderPolicy: "Wholesale bulk pack quantities only. Minimum order limits vary by commodity (Bags, Cartons, Tins).",
  dispatchInfo: "Fast dispatch and direct transport delivery across Chambal & Gwalior division. Reliable vehicle booking available for regional supply.",
  logoUrl: "/logo.png",
  catalogueExportConfig: defaultCatalogueExportConfig
};

const defaultCategories: Category[] = [
  { id: "cat-sugar", name: "Sugar & Sweeteners", description: "Grade M-30, S-30 Refined Sugar & Jaggery/Gur in bulk bags", order: 1 },
  { id: "cat-grains", name: "Wheat & Flour (Atta/Maida)", description: "MP Sharbati Wheat, Lokwan Wheat, Chakki Fresh Atta, Maida & Sooji", order: 2 },
  { id: "cat-pulses", name: "Pulses & Dal (Dals)", description: "Unpolished Chana Dal, Toor Dal, Moong Dal, Urad Dal & Masoor", order: 3 },
  { id: "cat-mustard", name: "Mustard & Rai (Sarson)", description: "Cleaned Black Mustard Seed (Kali Sarson), Yellow Rai & Seeds", order: 4 },
  { id: "cat-oils", name: "Edible Oils & Ghee", description: "Pure Kachi Ghani Mustard Oil, Refined Soybean Oil, Cottonseed & Vanaspati", order: 5 },
  { id: "cat-spices", name: "Spices & Condiments", description: "Whole & Ground Spices: Turmeric, Coriander, Red Chilli, Cumin (Jeera)", order: 6 },
  { id: "cat-beverages", name: "Beverages & Tea", description: "Premium CTC Assam Tea blends and bulk beverage supplies", order: 7 },
  { id: "cat-fmcg", name: "FMCG & Packaged Groceries", description: "Salt, Poha, Besan, Packaged grocery items for retailers", order: 8 }
];

const defaultProducts: Product[] = [];

const defaultQRCodes: CustomQRCode[] = [
  {
    id: 'qr-upi-1',
    title: 'Direct UPI Wholesale Payment',
    description: 'Scan with Google Pay, PhonePe, Paytm, or BHIM UPI for direct wholesale deposit & booking confirmation.',
    image: '/assets/qr/upi_payment_qr.svg',
    category: 'PAYMENT',
    order: 1,
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'qr-whatsapp-2',
    title: 'WhatsApp Daily Mandi Rates Desk',
    description: 'Scan to connect directly with Goyal Agencies booking desk for morning rates and dispatch updates.',
    image: '/assets/qr/whatsapp_desk_qr.svg',
    category: 'WHATSAPP',
    order: 2,
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'qr-gst-3',
    title: 'GST & Registration Verification',
    description: 'Scan to verify official GSTIN credentials and digital B2B invoice dispatch records.',
    image: '/assets/qr/gst_verification_qr.svg',
    category: 'GST',
    order: 3,
    isActive: true,
    createdAt: new Date().toISOString()
  }
];

const defaultPartnerBrands: PartnerBrand[] = [
  {
    id: 'brand-1',
    name: 'Fortune Foods (Adani Wilmar)',
    logo: '/assets/brands/fortune.svg',
    description: 'Authorized wholesale stockist for Refined Soyabean Oil, Mustard Oil, and Premium Basmati Rice.',
    category: 'Edible Oils & FMCG',
    order: 1,
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'brand-2',
    name: 'Dhampure Speciality Sugars',
    logo: '/assets/brands/dhampure.svg',
    description: 'Direct mill white crystal sugar, sulfur-free pharmaceutical grade sugar, and pure Gur Shakar.',
    category: 'Sugar & Sweeteners',
    order: 2,
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'brand-3',
    name: 'Saloni Mustard Oil',
    logo: '/assets/brands/saloni.svg',
    description: 'High-purity Kacchi Ghani Mustard Oil tins, bulk 15L containers, and Sarson oil bottles.',
    category: 'Mustard & Edible Oils',
    order: 3,
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'brand-4',
    name: 'MP Sharbati Gold Mills',
    logo: '/assets/brands/sharbati_gold.svg',
    description: 'Direct Sehore mandi grade-1 Sharbati wheat, whole grain chakki atta, maida, and sooji bulk bags.',
    category: 'Wheat & Flour',
    order: 4,
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'brand-5',
    name: 'Tata Sampann',
    logo: '/assets/brands/tata_sampann.svg',
    description: 'Unpolished premium Arhar dal, Chana dal, Moong, and wholesale whole spices in bulk packs.',
    category: 'Pulses & Dal',
    order: 5,
    isActive: true,
    createdAt: new Date().toISOString()
  }
];

// --- Supabase Row Mappers ---
function toDbSettings(s: BusinessSettings) {
  return {
    id: 'default',
    business_name: s.businessName,
    tagline: s.tagline,
    city: s.city,
    district: s.district,
    state: s.state,
    address: s.address,
    pincode: s.pincode,
    phone: s.phone,
    alt_phone: s.altPhone,
    whatsapp: s.whatsapp,
    email: s.email,
    google_maps_url: s.googleMapsUrl,
    gstin: s.gstin,
    about_us: s.aboutUs,
    service_area: s.serviceArea,
    business_hours: s.businessHours,
    min_order_policy: s.minOrderPolicy,
    dispatch_info: s.dispatchInfo,
    logo_url: s.logoUrl || '/logo.png',
    catalogue_export_config: s.catalogueExportConfig || defaultCatalogueExportConfig,
    updated_at: new Date().toISOString(),
  };
}

function fromDbSettings(row: any): BusinessSettings {
  return {
    businessName: row.business_name,
    tagline: row.tagline || '',
    city: row.city || '',
    district: row.district || '',
    state: row.state || '',
    address: row.address || '',
    pincode: row.pincode || '',
    phone: row.phone || '',
    altPhone: row.alt_phone || '',
    whatsapp: row.whatsapp || '',
    email: row.email || '',
    googleMapsUrl: row.google_maps_url || '',
    gstin: row.gstin || '',
    aboutUs: row.about_us || '',
    serviceArea: row.service_area || '',
    businessHours: row.business_hours || '',
    minOrderPolicy: row.min_order_policy || '',
    dispatchInfo: row.dispatch_info || '',
    logoUrl: row.logo_url || '/logo.png',
    catalogueExportConfig: normalizeExportConfig(row.catalogue_export_config),
  };
}

function toDbCategory(c: Category) {
  return {
    id: c.id,
    name: c.name,
    description: c.description || '',
    icon_name: c.iconName || null,
    sort_order: c.order || 1,
  };
}

function fromDbCategory(row: any): Category {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    iconName: row.icon_name || undefined,
    order: row.sort_order ?? 1,
  };
}

function toDbProduct(p: Product, includeOfferColumns = true) {
  const base: Record<string, any> = {
    id: p.id,
    name: p.name,
    brand: p.brand || 'Wholesale',
    category_id: p.categoryId,
    pack_size: p.packSize,
    price: p.price || '',
    description: p.description || '',
    image: p.image || '',
    availability: p.availability || 'IN_STOCK',
    is_featured: Boolean(p.isFeatured),
    whatsapp_enabled: p.whatsappEnabled !== undefined ? Boolean(p.whatsappEnabled) : true,
    min_quantity: p.minQuantity || '',
    tags: Array.isArray(p.tags) ? p.tags : [],
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
  if (includeOfferColumns) {
    base.offer_enabled = Boolean(p.offerEnabled);
    base.offer_title = p.offerTitle || '';
    base.offer_details = p.offerDetails || '';
  }
  return base;
}

function fromDbProduct(row: any, existingLocal?: Product): Product {
  const hasDbOfferCols =
    row.offer_enabled !== undefined ||
    row.offer_title !== undefined ||
    row.offer_details !== undefined;

  return {
    id: row.id,
    name: row.name,
    brand: row.brand || 'Wholesale',
    categoryId: row.category_id,
    packSize: row.pack_size,
    price: row.price || '',
    description: row.description || '',
    image: row.image || '',
    availability: row.availability || 'IN_STOCK',
    isFeatured: Boolean(row.is_featured),
    whatsappEnabled: row.whatsapp_enabled !== undefined ? Boolean(row.whatsapp_enabled) : true,
    minQuantity: row.min_quantity || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    offerEnabled: hasDbOfferCols ? Boolean(row.offer_enabled) : Boolean(existingLocal?.offerEnabled),
    offerTitle: hasDbOfferCols ? (row.offer_title || '') : (existingLocal?.offerTitle || ''),
    offerDetails: hasDbOfferCols ? (row.offer_details || '') : (existingLocal?.offerDetails || ''),
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function toDbEnquiry(e: Enquiry) {
  return {
    id: e.id,
    customer_name: e.customerName,
    business_name: e.businessName || '',
    mobile_number: e.mobileNumber,
    city_area: e.cityArea || '',
    product_interest: e.productInterest || '',
    required_quantity: e.requiredQuantity || '',
    message: e.message || '',
    status: e.status || 'NEW',
    notes: e.notes || '',
    created_at: e.createdAt,
  };
}

function fromDbEnquiry(row: any): Enquiry {
  return {
    id: row.id,
    customerName: row.customer_name,
    businessName: row.business_name || '',
    mobileNumber: row.mobile_number,
    cityArea: row.city_area || '',
    productInterest: row.product_interest || '',
    requiredQuantity: row.required_quantity || '',
    message: row.message || '',
    status: row.status || 'NEW',
    notes: row.notes || '',
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function toDbQRCode(q: CustomQRCode) {
  return {
    id: q.id,
    title: q.title,
    description: q.description || '',
    image: q.image,
    category: q.category || 'PAYMENT',
    sort_order: q.order || 1,
    is_active: q.isActive !== undefined ? Boolean(q.isActive) : true,
    created_at: q.createdAt,
  };
}

function fromDbQRCode(row: any): CustomQRCode {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    image: row.image,
    category: row.category || 'PAYMENT',
    order: row.sort_order ?? 1,
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : true,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function toDbPartnerBrand(b: PartnerBrand) {
  return {
    id: b.id,
    name: b.name,
    logo: b.logo,
    description: b.description || '',
    website: b.website || '',
    category: b.category || '',
    sort_order: b.order || 1,
    is_active: b.isActive !== undefined ? Boolean(b.isActive) : true,
    created_at: b.createdAt,
  };
}

function fromDbPartnerBrand(row: any): PartnerBrand {
  return {
    id: row.id,
    name: row.name,
    logo: row.logo,
    description: row.description || '',
    website: row.website || '',
    category: row.category || '',
    order: row.sort_order ?? 1,
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : true,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function toDbAdminUser(a: AdminUser) {
  return {
    id: a.id,
    email: a.email,
    password_hash: a.passwordHash,
    salt: a.salt,
    secret_code_hash: a.secretCodeHash || null,
    secret_code_salt: a.secretCodeSalt || null,
    updated_at: a.updatedAt,
  };
}

function fromDbAdminUser(row: any): AdminUser {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    salt: row.salt,
    secretCodeHash: row.secret_code_hash || undefined,
    secretCodeSalt: row.secret_code_salt || undefined,
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

// Initialize Database Storage (In-memory/JSON cache + Supabase PostgreSQL sync)
export class Database {
  private settings: BusinessSettings;
  private categories: Category[];
  private products: Product[];
  private enquiries: Enquiry[];
  private qrCodes: CustomQRCode[];
  private partnerBrands: PartnerBrand[];
  private adminUser: AdminUser;
  public supabaseReady = false;

  constructor() {
    const loadedSettings = readJsonFile<BusinessSettings>(SETTINGS_FILE, defaultSettings);
    loadedSettings.catalogueExportConfig = normalizeExportConfig(loadedSettings.catalogueExportConfig);
    if (!loadedSettings.logoUrl) {
      loadedSettings.logoUrl = '/logo.png';
    }
    this.settings = loadedSettings;
    this.categories = readJsonFile<Category[]>(CATEGORIES_FILE, defaultCategories);
    this.products = readJsonFile<Product[]>(PRODUCTS_FILE, defaultProducts);
    this.enquiries = readJsonFile<Enquiry[]>(ENQUIRIES_FILE, []);
    this.qrCodes = readJsonFile<CustomQRCode[]>(QR_CODES_FILE, defaultQRCodes);
    this.partnerBrands = readJsonFile<PartnerBrand[]>(PARTNER_BRANDS_FILE, defaultPartnerBrands);

    const envAdminEmail = process.env.ADMIN_EMAIL || 'goyaladarsh49@gmail.com';
    const hasSavedAdmin = fs.existsSync(ADMIN_FILE);
    const initialPassword = process.env.ADMIN_INITIAL_PASSWORD?.trim();
    if (
      process.env.NODE_ENV === 'production' &&
      (!initialPassword || initialPassword.length < 12 || initialPassword === 'replace-with-a-unique-strong-password') &&
      !hasSavedAdmin
    ) {
      throw new Error('ADMIN_INITIAL_PASSWORD must be set before first production startup');
    }
    const envAdminPass = initialPassword || 'GoyalAgencies@2026';
    const defaultHash = hashPassword(envAdminPass);

    const defaultAdmin: AdminUser = {
      id: 'admin-root',
      email: envAdminEmail,
      passwordHash: defaultHash.hash,
      salt: defaultHash.salt,
      updatedAt: new Date().toISOString()
    };

    this.adminUser = readJsonFile<AdminUser>(ADMIN_FILE, defaultAdmin);

    const envAdminSecretCode = process.env.ADMIN_INITIAL_SECRET_CODE?.trim();
    if (!this.adminUser.secretCodeHash && envAdminSecretCode) {
      const secretCodeHash = hashPassword(envAdminSecretCode);
      this.adminUser.secretCodeHash = secretCodeHash.hash;
      this.adminUser.secretCodeSalt = secretCodeHash.salt;
      this.adminUser.updatedAt = new Date().toISOString();
      atomicWriteJson(ADMIN_FILE, this.adminUser);
    }
  }

  /**
   * Hydrates data from Supabase on startup (and seeds empty Supabase tables from local JSON if Secret Key is present).
   */
  async initFromSupabase(): Promise<void> {
    if (!supabase || !isSupabaseConfigured) {
      console.log('[Supabase] Not configured. Using local JSON storage.');
      return;
    }

    try {
      // Probe categories table to verify schema exists in Supabase
      const { data: catRows, error: catErr } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (catErr) {
        console.warn(`[Supabase] Connected to project, waiting for schema setup: ${catErr.message}`);
        console.warn('[Supabase] Run supabase/schema.sql in your Supabase SQL Editor and set SUPABASE_SECRET_KEY in .env.');
        this.supabaseReady = false;
        return;
      }

      this.supabaseReady = hasSupabaseSecretKey;
      console.log(
        hasSupabaseSecretKey
          ? '[Supabase] Connected with Secret Key (Read + Write persistence active).'
          : '[Supabase] Connected with Publishable Key (Read-only mode; add SUPABASE_SECRET_KEY in .env for Admin writes).'
      );

      // 1. Categories
      if (catRows && catRows.length > 0) {
        this.categories = catRows.map(fromDbCategory);
        atomicWriteJson(CATEGORIES_FILE, this.categories);
      } else if (hasSupabaseSecretKey && this.categories.length > 0) {
        await supabase.from('categories').upsert(this.categories.map(toDbCategory));
      }

      // 2. Business Settings
      const { data: settingsRow } = await supabase
        .from('business_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();

      if (settingsRow) {
        this.settings = fromDbSettings(settingsRow);
        atomicWriteJson(SETTINGS_FILE, this.settings);
      } else if (hasSupabaseSecretKey) {
        await supabase.from('business_settings').upsert(toDbSettings(this.settings));
      }

      // 3. Products
      const { data: prodRows } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (prodRows && prodRows.length > 0) {
        const localById = new Map(this.products.map(p => [p.id, p]));
        this.products = prodRows.map(row => fromDbProduct(row, localById.get(row.id)));
        atomicWriteJson(PRODUCTS_FILE, this.products);
      } else if (hasSupabaseSecretKey && this.products.length > 0) {
        const { error: seedErr } = await supabase.from('products').upsert(this.products.map(p => toDbProduct(p, true)));
        if (seedErr && /column|schema cache/i.test(seedErr.message || '')) {
          await supabase.from('products').upsert(this.products.map(p => toDbProduct(p, false)));
        }
      }

      // 4. QR Codes
      const { data: qrRows } = await supabase
        .from('qr_codes')
        .select('*')
        .order('sort_order', { ascending: true });

      if (qrRows && qrRows.length > 0) {
        this.qrCodes = qrRows.map(fromDbQRCode);
        atomicWriteJson(QR_CODES_FILE, this.qrCodes);
      } else if (hasSupabaseSecretKey && this.qrCodes.length > 0) {
        await supabase.from('qr_codes').upsert(this.qrCodes.map(toDbQRCode));
      }

      // 5. Partner Brands
      const { data: brandRows } = await supabase
        .from('partner_brands')
        .select('*')
        .order('sort_order', { ascending: true });

      if (brandRows && brandRows.length > 0) {
        this.partnerBrands = brandRows.map(fromDbPartnerBrand);
        atomicWriteJson(PARTNER_BRANDS_FILE, this.partnerBrands);
      } else if (hasSupabaseSecretKey && this.partnerBrands.length > 0) {
        await supabase.from('partner_brands').upsert(this.partnerBrands.map(toDbPartnerBrand));
      }

      // 6. Enquiries & Admin (only accessible when Secret Key is active due to RLS)
      if (hasSupabaseSecretKey) {
        const { data: enqRows } = await supabase
          .from('enquiries')
          .select('*')
          .order('created_at', { ascending: false });

        if (enqRows && enqRows.length > 0) {
          this.enquiries = enqRows.map(fromDbEnquiry);
          atomicWriteJson(ENQUIRIES_FILE, this.enquiries);
        } else if (this.enquiries.length > 0) {
          await supabase.from('enquiries').upsert(this.enquiries.map(toDbEnquiry));
        }

        const { data: adminRow } = await supabase
          .from('admin_users')
          .select('*')
          .eq('id', 'admin-root')
          .maybeSingle();

        if (adminRow) {
          const remoteAdminUser = fromDbAdminUser(adminRow);
          if (!remoteAdminUser.secretCodeHash && this.adminUser.secretCodeHash && this.adminUser.secretCodeSalt) {
            remoteAdminUser.secretCodeHash = this.adminUser.secretCodeHash;
            remoteAdminUser.secretCodeSalt = this.adminUser.secretCodeSalt;
            const { error } = await supabase.from('admin_users').upsert(toDbAdminUser(remoteAdminUser));
            if (error) {
              console.error('[Supabase] Failed to save the initial admin secret code:', error.message);
            }
          }
          this.adminUser = remoteAdminUser;
          atomicWriteJson(ADMIN_FILE, this.adminUser);
        } else {
          const { error } = await supabase.from('admin_users').upsert(toDbAdminUser(this.adminUser));
          if (error) {
            console.error('[Supabase] Failed to initialize admin credentials:', error.message);
          }
        }
      }
    } catch (err: any) {
      console.error('[Supabase] Initialization warning:', err?.message || err);
    }
  }

  /**
   * Performs a live connectivity check against Supabase PostgreSQL and returns status metadata.
   */
  async getDatabaseStatus(): Promise<DatabaseStatus> {
    const checkedAt = new Date().toISOString();
    let projectRef: string | undefined;
    try {
      if (SUPABASE_URL) {
        projectRef = new URL(SUPABASE_URL).hostname.split('.')[0];
      }
    } catch {
      projectRef = undefined;
    }

    if (!supabase || !isSupabaseConfigured) {
      return {
        connected: false,
        provider: 'local',
        mode: 'local_only',
        label: 'Local JSON Storage (Supabase Not Configured)',
        checkedAt
      };
    }

    try {
      const { error } = await supabase
        .from('categories')
        .select('id', { count: 'exact', head: true });

      if (error) {
        this.supabaseReady = false;
        return {
          connected: false,
          provider: 'local',
          mode: 'local_only',
          label: 'Supabase Schema / Connection Issue',
          projectRef,
          storageBucket: SUPABASE_STORAGE_BUCKET,
          checkedAt,
          error: error.message
        };
      }

      this.supabaseReady = hasSupabaseSecretKey;
      return {
        connected: true,
        provider: 'supabase',
        mode: hasSupabaseSecretKey ? 'read_write' : 'read_only',
        label: hasSupabaseSecretKey
          ? 'Connected to Supabase (Read & Write)'
          : 'Connected to Supabase (Read-Only)',
        projectRef,
        storageBucket: SUPABASE_STORAGE_BUCKET,
        checkedAt
      };
    } catch (err: any) {
      this.supabaseReady = false;
      return {
        connected: false,
        provider: 'local',
        mode: 'local_only',
        label: 'Local JSON Storage (Supabase Unreachable)',
        projectRef,
        storageBucket: SUPABASE_STORAGE_BUCKET,
        checkedAt,
        error: err?.message || 'Network or connection timeout'
      };
    }
  }

  // --- Settings ---
  getSettings(): BusinessSettings {
    this.settings.catalogueExportConfig = normalizeExportConfig(this.settings.catalogueExportConfig);
    return { ...this.settings };
  }

  async updateSettings(newSettings: Partial<BusinessSettings>): Promise<BusinessSettings> {
    this.settings = {
      ...this.settings,
      ...newSettings,
      catalogueExportConfig: normalizeExportConfig({
        ...(this.settings.catalogueExportConfig || defaultCatalogueExportConfig),
        ...(newSettings.catalogueExportConfig || {}),
        adPopup: {
          ...((this.settings.catalogueExportConfig && this.settings.catalogueExportConfig.adPopup) || defaultCatalogueExportConfig.adPopup!),
          ...((newSettings.catalogueExportConfig && newSettings.catalogueExportConfig.adPopup) || {})
        }
      })
    };
    atomicWriteJson(SETTINGS_FILE, this.settings);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase
        .from('business_settings')
        .upsert(toDbSettings(this.settings));
      if (error) console.error('[Supabase] updateSettings error:', error.message);
    }

    return { ...this.settings };
  }

  // --- Categories ---
  getCategories(): Category[] {
    return [...this.categories].sort((a, b) => a.order - b.order);
  }

  getCategoryById(id: string): Category | undefined {
    return this.categories.find(c => c.id === id);
  }

  async createCategory(data: Omit<Category, 'id'>): Promise<Category> {
    const id = `cat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newCategory: Category = {
      id,
      name: data.name.trim(),
      description: data.description?.trim() || '',
      order: data.order || this.categories.length + 1,
      iconName: data.iconName
    };
    this.categories.push(newCategory);
    atomicWriteJson(CATEGORIES_FILE, this.categories);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('categories').upsert(toDbCategory(newCategory));
      if (error) console.error('[Supabase] createCategory error:', error.message);
    }

    return newCategory;
  }

  async updateCategory(id: string, data: Partial<Category>): Promise<Category | null> {
    const idx = this.categories.findIndex(c => c.id === id);
    if (idx === -1) return null;
    this.categories[idx] = {
      ...this.categories[idx],
      ...data,
      id
    };
    atomicWriteJson(CATEGORIES_FILE, this.categories);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('categories').upsert(toDbCategory(this.categories[idx]));
      if (error) console.error('[Supabase] updateCategory error:', error.message);
    }

    return this.categories[idx];
  }

  async deleteCategory(id: string): Promise<{ success: boolean; affectedProductsCount: number }> {
    const initialLen = this.categories.length;
    this.categories = this.categories.filter(c => c.id !== id);
    if (this.categories.length !== initialLen) {
      atomicWriteJson(CATEGORIES_FILE, this.categories);

      if (supabase && hasSupabaseSecretKey) {
        const { error } = await supabase.from('categories').delete().eq('id', id);
        if (error) console.error('[Supabase] deleteCategory error:', error.message);
      }

      const affectedCount = this.products.filter(p => p.categoryId === id).length;
      return { success: true, affectedProductsCount: affectedCount };
    }
    return { success: false, affectedProductsCount: 0 };
  }

  // --- Products ---
  getProducts(): Product[] {
    return [...this.products].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getProductById(id: string): Product | undefined {
    return this.products.find(p => p.id === id);
  }

  private async syncProductToSupabase(product: Product): Promise<void> {
    if (!supabase || !hasSupabaseSecretKey) return;
    const { error } = await supabase.from('products').upsert(toDbProduct(product, true));
    if (error) {
      if (/column|schema cache|offer_/i.test(error.message || '')) {
        const { error: fallbackErr } = await supabase.from('products').upsert(toDbProduct(product, false));
        if (fallbackErr) {
          console.error('[Supabase] product fallback upsert error:', fallbackErr.message);
        } else {
          console.warn('[Supabase] Saved product without offer_* SQL columns (run the updated SQL query from Admin Panel to persist offer columns in Supabase).');
        }
      } else {
        console.error('[Supabase] product upsert error:', error.message);
      }
    }
  }

  async createProduct(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    const id = `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const newProduct: Product = {
      id,
      name: data.name.trim(),
      brand: data.brand?.trim() || 'Wholesale',
      categoryId: data.categoryId,
      packSize: data.packSize.trim(),
      price: data.price?.trim(),
      description: data.description?.trim() || '',
      image: data.image?.trim() || 'https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=800&q=80',
      availability: data.availability || 'IN_STOCK',
      isFeatured: Boolean(data.isFeatured),
      whatsappEnabled: data.whatsappEnabled !== undefined ? Boolean(data.whatsappEnabled) : true,
      minQuantity: data.minQuantity?.trim(),
      tags: data.tags || [],
      offerEnabled: Boolean(data.offerEnabled),
      offerTitle: data.offerTitle?.trim() || '',
      offerDetails: data.offerDetails?.trim() || '',
      createdAt: now,
      updatedAt: now
    };
    this.products.unshift(newProduct);
    atomicWriteJson(PRODUCTS_FILE, this.products);

    await this.syncProductToSupabase(newProduct);

    return newProduct;
  }

  async updateProduct(id: string, data: Partial<Product>): Promise<Product | null> {
    const idx = this.products.findIndex(p => p.id === id);
    if (idx === -1) return null;
    this.products[idx] = {
      ...this.products[idx],
      ...data,
      id,
      updatedAt: new Date().toISOString()
    };
    atomicWriteJson(PRODUCTS_FILE, this.products);

    await this.syncProductToSupabase(this.products[idx]);

    return this.products[idx];
  }

  async deleteProduct(id: string): Promise<boolean> {
    const initialLen = this.products.length;
    this.products = this.products.filter(p => p.id !== id);
    if (this.products.length !== initialLen) {
      atomicWriteJson(PRODUCTS_FILE, this.products);

      if (supabase && hasSupabaseSecretKey) {
        const { error } = await supabase.from('products').delete().eq('id', id);
        if (error) console.error('[Supabase] deleteProduct error:', error.message);
      }

      return true;
    }
    return false;
  }

  // --- Enquiries ---
  getEnquiries(): Enquiry[] {
    return [...this.enquiries].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createEnquiry(data: Omit<Enquiry, 'id' | 'createdAt' | 'status'>): Promise<Enquiry> {
    const id = `enq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newEnquiry: Enquiry = {
      id,
      customerName: data.customerName.trim(),
      businessName: data.businessName.trim(),
      mobileNumber: data.mobileNumber.trim(),
      cityArea: data.cityArea.trim(),
      productInterest: data.productInterest?.trim() || 'General Catalogue Enquiry',
      requiredQuantity: data.requiredQuantity?.trim() || '',
      message: data.message?.trim() || '',
      status: 'NEW',
      createdAt: new Date().toISOString()
    };
    this.enquiries.unshift(newEnquiry);
    atomicWriteJson(ENQUIRIES_FILE, this.enquiries);

    // Enquiries allow public INSERT via RLS, so even publishable key can insert if schema exists!
    if (supabase && isSupabaseConfigured) {
      const { error } = await supabase.from('enquiries').insert(toDbEnquiry(newEnquiry));
      if (error) console.error('[Supabase] createEnquiry error:', error.message);
    }

    return newEnquiry;
  }

  async updateEnquiryStatus(id: string, status: Enquiry['status'], notes?: string): Promise<Enquiry | null> {
    const idx = this.enquiries.findIndex(e => e.id === id);
    if (idx === -1) return null;
    this.enquiries[idx].status = status;
    if (notes !== undefined) {
      this.enquiries[idx].notes = notes;
    }
    atomicWriteJson(ENQUIRIES_FILE, this.enquiries);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('enquiries').upsert(toDbEnquiry(this.enquiries[idx]));
      if (error) console.error('[Supabase] updateEnquiryStatus error:', error.message);
    }

    return this.enquiries[idx];
  }

  async deleteEnquiry(id: string): Promise<boolean> {
    const initialLen = this.enquiries.length;
    this.enquiries = this.enquiries.filter(e => e.id !== id);
    if (this.enquiries.length !== initialLen) {
      atomicWriteJson(ENQUIRIES_FILE, this.enquiries);

      if (supabase && hasSupabaseSecretKey) {
        const { error } = await supabase.from('enquiries').delete().eq('id', id);
        if (error) console.error('[Supabase] deleteEnquiry error:', error.message);
      }

      return true;
    }
    return false;
  }

  // --- QR Codes Management ---
  getQRCodes(onlyActive = false): CustomQRCode[] {
    let list = [...this.qrCodes];
    if (onlyActive) {
      list = list.filter(q => q.isActive);
    }
    return list.sort((a, b) => a.order - b.order);
  }

  getQRCodeById(id: string): CustomQRCode | undefined {
    return this.qrCodes.find(q => q.id === id);
  }

  async createQRCode(data: Omit<CustomQRCode, 'id' | 'createdAt'>): Promise<CustomQRCode> {
    const id = `qr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newQR: CustomQRCode = {
      id,
      title: data.title.trim(),
      description: data.description?.trim() || '',
      image: data.image.trim(),
      category: data.category || 'PAYMENT',
      order: typeof data.order === 'number' ? data.order : this.qrCodes.length + 1,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      createdAt: new Date().toISOString()
    };
    this.qrCodes.push(newQR);
    atomicWriteJson(QR_CODES_FILE, this.qrCodes);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('qr_codes').upsert(toDbQRCode(newQR));
      if (error) console.error('[Supabase] createQRCode error:', error.message);
    }

    return newQR;
  }

  async updateQRCode(id: string, data: Partial<CustomQRCode>): Promise<CustomQRCode | null> {
    const idx = this.qrCodes.findIndex(q => q.id === id);
    if (idx === -1) return null;
    this.qrCodes[idx] = {
      ...this.qrCodes[idx],
      ...data,
      id
    };
    atomicWriteJson(QR_CODES_FILE, this.qrCodes);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('qr_codes').upsert(toDbQRCode(this.qrCodes[idx]));
      if (error) console.error('[Supabase] updateQRCode error:', error.message);
    }

    return this.qrCodes[idx];
  }

  async deleteQRCode(id: string): Promise<boolean> {
    const initialLen = this.qrCodes.length;
    this.qrCodes = this.qrCodes.filter(q => q.id !== id);
    if (this.qrCodes.length !== initialLen) {
      atomicWriteJson(QR_CODES_FILE, this.qrCodes);

      if (supabase && hasSupabaseSecretKey) {
        const { error } = await supabase.from('qr_codes').delete().eq('id', id);
        if (error) console.error('[Supabase] deleteQRCode error:', error.message);
      }

      return true;
    }
    return false;
  }

  // --- Partner Brands & Companies Management ---
  getPartnerBrands(onlyActive = false): PartnerBrand[] {
    let list = [...this.partnerBrands];
    if (onlyActive) {
      list = list.filter(b => b.isActive);
    }
    return list.sort((a, b) => a.order - b.order);
  }

  getPartnerBrandById(id: string): PartnerBrand | undefined {
    return this.partnerBrands.find(b => b.id === id);
  }

  async createPartnerBrand(data: Omit<PartnerBrand, 'id' | 'createdAt'>): Promise<PartnerBrand> {
    const id = `brand-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newBrand: PartnerBrand = {
      id,
      name: data.name.trim(),
      logo: data.logo.trim(),
      description: data.description?.trim() || '',
      website: data.website?.trim() || '',
      category: data.category?.trim() || 'General Commodity',
      order: typeof data.order === 'number' ? data.order : this.partnerBrands.length + 1,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      createdAt: new Date().toISOString()
    };
    this.partnerBrands.push(newBrand);
    atomicWriteJson(PARTNER_BRANDS_FILE, this.partnerBrands);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('partner_brands').upsert(toDbPartnerBrand(newBrand));
      if (error) console.error('[Supabase] createPartnerBrand error:', error.message);
    }

    return newBrand;
  }

  async updatePartnerBrand(id: string, data: Partial<PartnerBrand>): Promise<PartnerBrand | null> {
    const idx = this.partnerBrands.findIndex(b => b.id === id);
    if (idx === -1) return null;
    this.partnerBrands[idx] = {
      ...this.partnerBrands[idx],
      ...data,
      id
    };
    atomicWriteJson(PARTNER_BRANDS_FILE, this.partnerBrands);

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('partner_brands').upsert(toDbPartnerBrand(this.partnerBrands[idx]));
      if (error) console.error('[Supabase] updatePartnerBrand error:', error.message);
    }

    return this.partnerBrands[idx];
  }

  async deletePartnerBrand(id: string): Promise<boolean> {
    const initialLen = this.partnerBrands.length;
    this.partnerBrands = this.partnerBrands.filter(b => b.id !== id);
    if (this.partnerBrands.length !== initialLen) {
      atomicWriteJson(PARTNER_BRANDS_FILE, this.partnerBrands);

      if (supabase && hasSupabaseSecretKey) {
        const { error } = await supabase.from('partner_brands').delete().eq('id', id);
        if (error) console.error('[Supabase] deletePartnerBrand error:', error.message);
      }

      return true;
    }
    return false;
  }

  // --- Admin Auth ---
  getAdminUser(): AdminUser {
    return this.adminUser;
  }

  async updateAdminCredentials(newEmail: string, newPassword?: string, newSecretCode?: string): Promise<{ success: boolean; email: string }> {
    const updatedAdmin: AdminUser = { ...this.adminUser };
    if (newPassword && newPassword.trim().length >= 6) {
      const { hash, salt } = hashPassword(newPassword.trim());
      updatedAdmin.passwordHash = hash;
      updatedAdmin.salt = salt;
    }
    if (newSecretCode && newSecretCode.trim().length >= 6) {
      const { hash, salt } = hashPassword(newSecretCode.trim());
      updatedAdmin.secretCodeHash = hash;
      updatedAdmin.secretCodeSalt = salt;
    }
    if (newEmail && newEmail.includes('@')) {
      updatedAdmin.email = newEmail.trim().toLowerCase();
    }
    updatedAdmin.updatedAt = new Date().toISOString();

    if (supabase && hasSupabaseSecretKey) {
      const { error } = await supabase.from('admin_users').upsert(toDbAdminUser(updatedAdmin));
      if (error) {
        console.error('[Supabase] updateAdminCredentials error:', error.message);
        throw new Error(`Failed to save admin credentials to Supabase: ${error.message}`);
      }
    }

    atomicWriteJson(ADMIN_FILE, updatedAdmin);
    this.adminUser = updatedAdmin;
    return { success: true, email: updatedAdmin.email };
  }
}

export const db = new Database();
