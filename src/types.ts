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
  createdAt?: string;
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
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  iconName?: string;
  order: number;
  productCount?: number;
}

export type ProductAvailability = 'IN_STOCK' | 'LOW_STOCK' | 'BULK_ORDER_ONLY' | 'OUT_OF_STOCK';

export interface Product {
  id: string;
  name: string;
  brand: string;
  categoryId: string;
  packSize: string;
  price?: string;
  description: string;
  image: string;
  availability: ProductAvailability;
  isFeatured: boolean;
  whatsappEnabled: boolean;
  minQuantity?: string;
  tags?: string[];
  offerEnabled?: boolean;
  offerTitle?: string;
  offerDetails?: string;
  createdAt: string;
  updatedAt: string;
  categoryName?: string;
}

export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'QUOTE_SENT' | 'COMPLETED' | 'ARCHIVED';

export interface Enquiry {
  id: string;
  customerName: string;
  businessName: string;
  mobileNumber: string;
  cityArea: string;
  productInterest: string;
  requiredQuantity: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  notes?: string;
}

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

export interface DashboardStats {
  totalProducts: number;
  inStockProducts: number;
  outOfStockProducts: number;
  featuredProducts: number;
  totalCategories: number;
  totalEnquiries: number;
  newEnquiries: number;
  recentEnquiries: Enquiry[];
  databaseStatus?: DatabaseStatus;
}

export interface CategorizedGroup {
  categoryIndex: number;
  categoryId: string;
  categoryName: string;
  categoryDescription?: string;
  totalProducts: number;
  products: Product[];
}

export interface CategorizedCatalogueResponse {
  settings: BusinessSettings;
  totalCategories: number;
  totalProducts: number;
  generatedAt: string;
  catalogue: CategorizedGroup[];
}

