import {
  BusinessSettings,
  Category,
  Product,
  Enquiry,
  DashboardStats,
  CategorizedCatalogueResponse,
  CustomQRCode,
  PartnerBrand
} from '../types';

let adminTokenCache: string | null = null;

export const setAdminToken = (token: string | null) => {
  adminTokenCache = token;
  if (token) {
    sessionStorage.setItem('ga_admin_jwt', token);
  } else {
    sessionStorage.removeItem('ga_admin_jwt');
  }
};

export const getAdminToken = (): string | null => {
  if (!adminTokenCache) {
    adminTokenCache = sessionStorage.getItem('ga_admin_jwt');
  }
  return adminTokenCache;
};

const getHeaders = (isJson = true) => {
  const headers: Record<string, string> = {};
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAdminToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// PUBLIC API
export const api = {
  getSettings: async (): Promise<BusinessSettings> => {
    const res = await fetch('/api/settings');
    if (!res.ok) throw new Error('Failed to load business settings');
    return res.json();
  },

  getCategories: async (): Promise<Category[]> => {
    const res = await fetch('/api/categories');
    if (!res.ok) throw new Error('Failed to load categories');
    return res.json();
  },

  getCategorizedCatalogue: async (): Promise<CategorizedCatalogueResponse> => {
    const res = await fetch('/api/catalogue/category-wise');
    if (!res.ok) throw new Error('Failed to load categorized catalogue');
    return res.json();
  },

  getCsvDownloadUrl: (): string => {
    return '/api/catalogue/download-csv';
  },

  getQRCodes: async (): Promise<CustomQRCode[]> => {
    const res = await fetch('/api/qr-codes');
    if (!res.ok) throw new Error('Failed to load QR codes');
    return res.json();
  },

  getPartnerBrands: async (): Promise<PartnerBrand[]> => {
    const res = await fetch('/api/partner-brands');
    if (!res.ok) throw new Error('Failed to load partner brands');
    return res.json();
  },

  getProducts: async (params?: {
    category?: string;
    search?: string;
    availability?: string;
    featured?: boolean;
    sort?: string;
  }): Promise<Product[]> => {
    const query = new URLSearchParams();
    if (params?.category && params.category !== 'ALL') query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    if (params?.availability && params.availability !== 'ALL') query.set('availability', params.availability);
    if (params?.featured) query.set('featured', 'true');
    if (params?.sort) query.set('sort', params.sort);

    const res = await fetch(`/api/products?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to load products catalogue');
    return res.json();
  },

  getProductById: async (id: string): Promise<Product> => {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error('Product not found');
    return res.json();
  },

  submitEnquiry: async (data: {
    customerName: string;
    businessName: string;
    mobileNumber: string;
    cityArea: string;
    productInterest: string;
    requiredQuantity: string;
    message: string;
  }): Promise<{ success: boolean; message: string; enquiryId: string }> => {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Failed to submit enquiry');
    }
    return json;
  },

  // ADMIN AUTH
  adminLogin: async (credentials: {
    email?: string;
    password?: string;
    secretCode?: string;
  }): Promise<{ success: boolean; email: string; token: string }> => {
    const res = await fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', // for HTTP-only cookie
      body: JSON.stringify(credentials)
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || json.error || 'Login failed');
    }
    if (json.token) {
      setAdminToken(json.token);
    }
    return json;
  },

  adminLogout: async (): Promise<void> => {
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include'
      });
    } finally {
      setAdminToken(null);
    }
  },

  adminCheckAuth: async (): Promise<{ authenticated: boolean; email: string }> => {
    const res = await fetch('/api/admin/auth/me', {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      setAdminToken(null);
      throw new Error('Unauthorized');
    }
    return res.json();
  },

  adminChangeCredentials: async (data: {
    currentPassword: string;
    newEmail?: string;
    newPassword?: string;
    newSecretCode?: string;
  }): Promise<{ success: boolean; message: string; email: string }> => {
    const res = await fetch('/api/admin/auth/change-credentials', {
      method: 'POST',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Failed to update credentials');
    }
    return json;
  },

  // ADMIN OPERATIONS
  getAdminDashboardStats: async (): Promise<DashboardStats> => {
    const res = await fetch('/api/admin/dashboard-stats', {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to load dashboard data');
    return res.json();
  },

  uploadImage: async (file: File): Promise<{ url: string; filename: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const token = getAdminToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: formData
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Upload failed');
    return json;
  },

  adminCreateProduct: async (productData: Partial<Product>): Promise<Product> => {
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(productData)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create product');
    return json.product;
  },

  adminUpdateProduct: async (id: string, productData: Partial<Product>): Promise<Product> => {
    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(productData)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update product');
    return json.product;
  },

  adminDeleteProduct: async (id: string): Promise<void> => {
    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
      credentials: 'include'
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete product');
  },

  adminCreateCategory: async (categoryData: Partial<Category>): Promise<Category> => {
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(categoryData)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create category');
    return json.category;
  },

  adminUpdateCategory: async (id: string, categoryData: Partial<Category>): Promise<Category> => {
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(categoryData)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update category');
    return json.category;
  },

  adminDeleteCategory: async (id: string): Promise<{ affectedProductsCount: number }> => {
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
      credentials: 'include'
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete category');
    return json;
  },

  adminGetEnquiries: async (): Promise<Enquiry[]> => {
    const res = await fetch('/api/admin/enquiries', {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to load enquiries');
    return res.json();
  },

  adminUpdateEnquiryStatus: async (id: string, status: string, notes?: string): Promise<Enquiry> => {
    const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify({ status, notes })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update enquiry status');
    return json.enquiry;
  },

  adminDeleteEnquiry: async (id: string): Promise<void> => {
    const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
      credentials: 'include'
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete enquiry');
  },

  adminUpdateSettings: async (settings: Partial<BusinessSettings>): Promise<BusinessSettings> => {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(settings)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update settings');
    return json.settings;
  },

  // ADMIN QR CODES
  adminGetQRCodes: async (): Promise<CustomQRCode[]> => {
    const res = await fetch('/api/admin/qr-codes', {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to load QR codes');
    return res.json();
  },

  adminCreateQRCode: async (data: Partial<CustomQRCode>): Promise<CustomQRCode> => {
    const res = await fetch('/api/admin/qr-codes', {
      method: 'POST',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create QR code');
    return json.qrCode;
  },

  adminUpdateQRCode: async (id: string, data: Partial<CustomQRCode>): Promise<CustomQRCode> => {
    const res = await fetch(`/api/admin/qr-codes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update QR code');
    return json.qrCode;
  },

  adminDeleteQRCode: async (id: string): Promise<void> => {
    const res = await fetch(`/api/admin/qr-codes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
      credentials: 'include'
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete QR code');
  },

  // ADMIN PARTNER BRANDS
  adminGetPartnerBrands: async (): Promise<PartnerBrand[]> => {
    const res = await fetch('/api/admin/partner-brands', {
      headers: getHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to load partner brands');
    return res.json();
  },

  adminCreatePartnerBrand: async (data: Partial<PartnerBrand>): Promise<PartnerBrand> => {
    const res = await fetch('/api/admin/partner-brands', {
      method: 'POST',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create partner brand');
    return json.brand;
  },

  adminUpdatePartnerBrand: async (id: string, data: Partial<PartnerBrand>): Promise<PartnerBrand> => {
    const res = await fetch(`/api/admin/partner-brands/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getHeaders(),
      credentials: 'include',
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update partner brand');
    return json.brand;
  },

  adminDeletePartnerBrand: async (id: string): Promise<void> => {
    const res = await fetch(`/api/admin/partner-brands/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
      credentials: 'include'
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete partner brand');
  },

  adminGetSqlSchema: async (): Promise<{ migrationSql: string; fullSchemaSql: string }> => {
    const res = await fetch('/api/admin/sql-schema', {
      headers: getHeaders(),
      credentials: 'include'
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to load SQL schema');
    return json;
  }
};
