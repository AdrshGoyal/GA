import React, { useState, useEffect } from 'react';
import {
  Lock,
  Package,
  FolderTree,
  Inbox,
  Settings,
  ShieldAlert,
  LogOut,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  Phone,
  MessageSquare,
  Upload,
  RefreshCw,
  TrendingUp,
  ChevronRight,
  Sparkles,
  User,
  Building,
  MapPin,
  ExternalLink,
  Sliders,
  Download,
  FileSpreadsheet,
  ToggleLeft,
  ToggleRight,
  Info,
  Check,
  QrCode,
  Award,
  FileText,
  Tag,
  Megaphone,
  Database,
  Copy
} from 'lucide-react';
import {
  Product,
  Category,
  Enquiry,
  DashboardStats,
  BusinessSettings,
  CatalogueExportConfig,
  ProductAvailability,
  EnquiryStatus,
  CustomQRCode,
  PartnerBrand
} from '../types';
import { api } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { DownloadCatalogueModal } from '../components/DownloadCatalogueModal';
import { AdPopupModal } from '../components/AdPopupModal';
import { normalizeIndianPhoneNumber } from '../utils/validation';

type AdminTab = 'dashboard' | 'products' | 'categories' | 'partner-brands' | 'qr-codes' | 'enquiries' | 'ad-popup' | 'export-catlog' | 'settings' | 'security';

export const AdminPage: React.FC<{ onExitAdmin?: () => void }> = ({ onExitAdmin }) => {
  const { refreshSettings: reloadPublicSettings, refreshCategories: reloadPublicCategories } = useSettings();

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password' | 'secretCode'>('password');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSecretCode, setLoginSecretCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Active Admin Tab (persisted in sessionStorage so refreshes preserve current tab)
  const [activeTab, setActiveTabState] = useState<AdminTab>(() => {
    const saved = sessionStorage.getItem('ga_admin_active_tab') as AdminTab | null;
    const validTabs: AdminTab[] = ['dashboard', 'products', 'categories', 'partner-brands', 'qr-codes', 'enquiries', 'ad-popup', 'export-catlog', 'settings', 'security'];
    return saved && validTabs.includes(saved) ? saved : 'dashboard';
  });
  const setActiveTab = (tab: AdminTab) => {
    sessionStorage.setItem('ga_admin_active_tab', tab);
    setActiveTabState(tab);
  };

  // Preview catalogue modal
  const [previewCatalogueOpen, setPreviewCatalogueOpen] = useState(false);

  // Admin Data State
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [settingsData, setSettingsData] = useState<BusinessSettings | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [actionErrorMsg, setActionErrorMsg] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Modals & Form State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    brand: '',
    categoryId: '',
    packSize: '',
    price: '',
    description: '',
    image: '',
    availability: 'IN_STOCK' as ProductAvailability,
    isFeatured: false,
    offerEnabled: false,
    offerTitle: 'OFFER',
    offerDetails: '',
    whatsappEnabled: true,
    minQuantity: '',
    tags: ''
  });
  const [imageUploading, setImageUploading] = useState(false);

  // Ad Popup & SQL Viewer State
  const [adPopupUploading, setAdPopupUploading] = useState(false);
  const [adPopupPreviewOpen, setAdPopupPreviewOpen] = useState(false);
  const [sqlData, setSqlData] = useState<{ migrationSql: string; fullSchemaSql: string } | null>(null);
  const [sqlViewerOpen, setSqlViewerOpen] = useState(false);
  const [sqlViewMode, setSqlViewMode] = useState<'migration' | 'full'>('migration');
  const [copiedSqlMode, setCopiedSqlMode] = useState<'migration' | 'full' | null>(null);

  // Category Modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    order: 1
  });

  // QR Codes State
  const [qrCodes, setQrCodes] = useState<CustomQRCode[]>([]);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [editingQR, setEditingQR] = useState<CustomQRCode | null>(null);
  const [qrForm, setQrForm] = useState({
    title: '',
    description: '',
    image: '',
    category: 'PAYMENT' as 'PAYMENT' | 'WHATSAPP' | 'GST' | 'OTHER',
    order: 1,
    isActive: true
  });
  const [qrImageUploading, setQrImageUploading] = useState(false);

  // Partner Brands State
  const [partnerBrands, setPartnerBrands] = useState<PartnerBrand[]>([]);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<PartnerBrand | null>(null);
  const [brandForm, setBrandForm] = useState({
    name: '',
    logo: '',
    description: '',
    website: '',
    category: 'Edible Oils & FMCG',
    order: 1,
    isActive: true
  });
  const [brandImageUploading, setBrandImageUploading] = useState(false);

  // Password / Security Form
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newEmail: '',
    newPassword: '',
    confirmPassword: '',
    newSecretCode: '',
    confirmSecretCode: ''
  });
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityError, setSecurityError] = useState<string | null>(null);
  const [securitySuccess, setSecuritySuccess] = useState<string | null>(null);

  // Search & Filter within Admin
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('ALL');
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState('ALL');

  // Check existing session on mount
  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const res = await api.adminCheckAuth();
      if (res.authenticated) {
        setIsAuthenticated(true);
        setAdminEmail(res.email);
        loadAllAdminData();
      } else {
        setIsAuthenticated(false);
      }
    } catch {
      setIsAuthenticated(false);
    }
  };

  const loadAllAdminData = async () => {
    try {
      setLoadingData(true);
      const [fetchedStats, fetchedProducts, fetchedCategories, fetchedEnquiries, fetchedSettings, fetchedQRs, fetchedBrands, fetchedSql] =
        await Promise.all([
          api.getAdminDashboardStats().catch(() => null),
          api.getProducts().catch(() => []),
          api.getCategories().catch(() => []),
          api.adminGetEnquiries().catch(() => []),
          api.getSettings().catch(() => null),
          api.adminGetQRCodes().catch(() => []),
          api.adminGetPartnerBrands().catch(() => []),
          api.adminGetSqlSchema().catch(() => null)
        ]);

      setStats(fetchedStats);
      setProducts(fetchedProducts);
      setCategories(fetchedCategories);
      setEnquiries(fetchedEnquiries);
      setSettingsData(fetchedSettings);
      setQrCodes(fetchedQRs);
      setPartnerBrands(fetchedBrands);
      if (fetchedSql) {
        setSqlData(fetchedSql);
      }
      if (fetchedSettings) {
        setSecurityForm(prev => ({ ...prev, newEmail: adminEmail || '' }));
      }
    } catch (err) {
      console.error('Failed to load admin dataset:', err);
    } finally {
      setLoadingData(false);
    }
  };

  const showNotification = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  const showError = (msg: string) => {
    setActionErrorMsg(msg);
    setTimeout(() => setActionErrorMsg(null), 5000);
  };

  // Login Handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (loginMethod === 'password' && (!loginEmail.trim() || !loginPassword.trim())) {
      setLoginError('Please enter both admin email and password');
      return;
    }
    if (loginMethod === 'secretCode' && !loginSecretCode.trim()) {
      setLoginError('Please enter your admin secret code');
      return;
    }

    try {
      setLoginLoading(true);
      const res = await api.adminLogin(loginMethod === 'secretCode'
        ? { secretCode: loginSecretCode.trim() }
        : { email: loginEmail.trim(), password: loginPassword.trim() });
      setIsAuthenticated(true);
      setAdminEmail(res.email);
      setLoginPassword('');
      setLoginSecretCode('');
      loadAllAdminData();
    } catch (err: any) {
      setLoginError(err.message || 'Authentication failed. Incorrect admin credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Logout Handler
  const handleLogout = async () => {
    try {
      await api.adminLogout();
    } finally {
      setIsAuthenticated(false);
      setAdminEmail('');
      if (onExitAdmin) {
        onExitAdmin();
      }
    }
  };

  // Image Upload in Admin
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageUploading(true);
      const res = await api.uploadImage(file);
      setProductForm(prev => ({ ...prev, image: res.url }));
      showNotification('Image uploaded successfully to server');
    } catch (err: any) {
      showError(err.message || 'Failed to upload image');
    } finally {
      setImageUploading(false);
    }
  };

  // Product CRUD
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      brand: 'Goyal Select',
      categoryId: categories[0]?.id || '',
      packSize: '50 kg Bag',
      price: '',
      description: '',
      image: '',
      availability: 'IN_STOCK',
      isFeatured: false,
      offerEnabled: false,
      offerTitle: 'OFFER',
      offerDetails: '',
      whatsappEnabled: true,
      minQuantity: '5 Bags',
      tags: ''
    });
    setProductModalOpen(true);
  };

  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      brand: p.brand || '',
      categoryId: p.categoryId,
      packSize: p.packSize,
      price: p.price || '',
      description: p.description || '',
      image: p.image || '',
      availability: p.availability,
      isFeatured: Boolean(p.isFeatured),
      offerEnabled: Boolean(p.offerEnabled),
      offerTitle: p.offerTitle || 'OFFER',
      offerDetails: p.offerDetails || '',
      whatsappEnabled: p.whatsappEnabled !== false,
      minQuantity: p.minQuantity || '',
      tags: p.tags ? p.tags.join(', ') : ''
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) {
      showError('Product name is required');
      return;
    }
    if (!productForm.categoryId) {
      showError('Please select a category');
      return;
    }
    if (!productForm.packSize.trim()) {
      showError('Pack size is required');
      return;
    }

    const payload = {
      name: productForm.name.trim(),
      brand: productForm.brand.trim() || 'Wholesale',
      categoryId: productForm.categoryId,
      packSize: productForm.packSize.trim(),
      price: productForm.price.trim(),
      description: productForm.description.trim(),
      image: productForm.image.trim() || 'https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=800&q=80',
      availability: productForm.availability,
      isFeatured: productForm.isFeatured,
      offerEnabled: productForm.offerEnabled,
      offerTitle: productForm.offerTitle.trim() || 'OFFER',
      offerDetails: productForm.offerDetails.trim(),
      whatsappEnabled: productForm.whatsappEnabled,
      minQuantity: productForm.minQuantity.trim(),
      tags: productForm.tags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
    };

    try {
      if (editingProduct) {
        await api.adminUpdateProduct(editingProduct.id, payload);
        showNotification(`Product "${payload.name}" updated successfully`);
      } else {
        await api.adminCreateProduct(payload);
        showNotification(`Product "${payload.name}" created successfully`);
      }
      setProductModalOpen(false);
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to save product');
    }
  };

  const handleDeleteProduct = (id: string, name: string) => {
    setConfirmDialog({
      title: 'Delete Product',
      message: `Are you sure you want to delete product "${name}"? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          await api.adminDeleteProduct(id);
          showNotification(`Product "${name}" deleted from catalogue`);
          loadAllAdminData();
        } catch (err: any) {
          showError(err.message || 'Failed to delete product');
        }
      }
    });
  };

  // Category CRUD
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryForm({
      name: '',
      description: '',
      order: categories.length + 1
    });
    setCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      description: cat.description || '',
      order: cat.order || 1
    });
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      showError('Category name is required');
      return;
    }

    try {
      if (editingCategory) {
        await api.adminUpdateCategory(editingCategory.id, categoryForm);
        showNotification(`Category "${categoryForm.name}" updated`);
      } else {
        await api.adminCreateCategory(categoryForm);
        showNotification(`Category "${categoryForm.name}" created`);
      }
      setCategoryModalOpen(false);
      reloadPublicCategories();
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to save category');
    }
  };

  const handleDeleteCategory = (cat: Category) => {
    setConfirmDialog({
      title: 'Delete Category',
      message: `Are you sure you want to delete category "${cat.name}"? Products in this category may need to be recategorized.`,
      onConfirm: async () => {
        try {
          const res = await api.adminDeleteCategory(cat.id);
          showNotification(`Category deleted (${res.affectedProductsCount} products affected)`);
          reloadPublicCategories();
          loadAllAdminData();
        } catch (err: any) {
          showError(err.message || 'Failed to delete category');
        }
      }
    });
  };

  // Enquiry status change
  const handleUpdateEnquiryStatus = async (id: string, status: EnquiryStatus, notes?: string) => {
    try {
      await api.adminUpdateEnquiryStatus(id, status, notes);
      showNotification('Enquiry status updated');
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to update enquiry status');
    }
  };

  const handleDeleteEnquiry = (id: string, customerName: string) => {
    setConfirmDialog({
      title: 'Delete Enquiry Record',
      message: `Delete enquiry record from customer "${customerName}"?`,
      onConfirm: async () => {
        try {
          await api.adminDeleteEnquiry(id);
          showNotification('Enquiry record deleted');
          loadAllAdminData();
        } catch (err: any) {
          showError(err.message || 'Failed to delete enquiry');
        }
      }
    });
  };

  // Save Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsData) return;

    try {
      await api.adminUpdateSettings(settingsData);
      showNotification('Business settings updated and saved to live catalogue');
      reloadPublicSettings();
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to save settings');
    }
  };

  // Export Catalogue Setting Handlers
  const currentExportConfig: CatalogueExportConfig = settingsData?.catalogueExportConfig || {
    showImage: true,
    showPrice: true,
    showQuantity: true,
    showMinOrder: true,
    showBrand: false,
    showDescription: true,
    showAvailability: true,
    priceNote: "Wholesale rates fluctuate with daily market arrivals. Contact desk for current net booking prices.",
    customHeaderTitle: "WHOLESALE PRODUCT CATALOGUE"
  };

  const handleToggleExportField = (field: keyof CatalogueExportConfig) => {
    if (!settingsData) return;
    const current = settingsData.catalogueExportConfig || currentExportConfig;
    setSettingsData({
      ...settingsData,
      catalogueExportConfig: {
        ...current,
        [field]: !current[field]
      }
    });
  };

  const handleUpdateExportText = (field: 'priceNote' | 'customHeaderTitle', val: string) => {
    if (!settingsData) return;
    const current = settingsData.catalogueExportConfig || currentExportConfig;
    setSettingsData({
      ...settingsData,
      catalogueExportConfig: {
        ...current,
        [field]: val
      }
    });
  };

  const handleSaveExportSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsData) return;
    try {
      const updated = await api.adminUpdateSettings(settingsData);
      setSettingsData(updated);
      showNotification('Export Catlog Settings saved successfully! Live catalogue & downloads updated.');
      reloadPublicSettings();
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to save export catalogue settings');
    }
  };

  // --- First-Load Advertisement Popup Handlers ---
  const currentAdPopupConfig = currentExportConfig.adPopup || {
    enabled: false,
    imageUrl: '',
    altText: 'Goyal Agencies Special Wholesale Offer',
    headerText: 'Special Wholesale Announcement',
    headerSubtext: ''
  };

  const handleToggleAdPopupEnabled = () => {
    if (!settingsData) return;
    const current = settingsData.catalogueExportConfig || currentExportConfig;
    const prevPopup = current.adPopup || currentAdPopupConfig;
    setSettingsData({
      ...settingsData,
      catalogueExportConfig: {
        ...current,
        adPopup: {
          ...prevPopup,
          enabled: !prevPopup.enabled
        }
      }
    });
  };

  const handleUpdateAdPopupField = (
    field: 'imageUrl' | 'altText' | 'headerText' | 'headerSubtext',
    value: string
  ) => {
    if (!settingsData) return;
    const current = settingsData.catalogueExportConfig || currentExportConfig;
    const prevPopup = current.adPopup || currentAdPopupConfig;
    setSettingsData({
      ...settingsData,
      catalogueExportConfig: {
        ...current,
        adPopup: {
          ...prevPopup,
          [field]: value
        }
      }
    });
  };

  const handleAdPopupImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setAdPopupUploading(true);
      const res = await api.uploadImage(file);
      handleUpdateAdPopupField('imageUrl', res.url);
      showNotification('Advertisement popup image uploaded! Click "Save Ad Popup Settings" to publish.');
    } catch (err: any) {
      showError(err.message || 'Failed to upload popup image');
    } finally {
      setAdPopupUploading(false);
    }
  };

  const handleSaveAdPopupSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!settingsData) return;
    if (currentAdPopupConfig.enabled && !currentAdPopupConfig.imageUrl?.trim()) {
      showError('Please upload or paste a popup advertisement image before turning the popup ON.');
      return;
    }
    try {
      const updated = await api.adminUpdateSettings(settingsData);
      setSettingsData(updated);
      showNotification('Advertisement Popup settings saved & synced live!');
      reloadPublicSettings();
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to save advertisement popup settings');
    }
  };

  const handleCopySql = async (mode: 'migration' | 'full') => {
    const text = mode === 'migration' ? sqlData?.migrationSql : sqlData?.fullSchemaSql;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSqlMode(mode);
      showNotification('Updated SQL query copied to clipboard');
      setTimeout(() => setCopiedSqlMode(null), 2500);
    } catch {
      showError('Could not copy to clipboard automatically. Please select and copy the SQL text.');
    }
  };

  // --- QR Codes Handlers ---
  const handleOpenAddQR = () => {
    setEditingQR(null);
    setQrForm({
      title: '',
      description: '',
      image: '',
      category: 'PAYMENT',
      order: qrCodes.length + 1,
      isActive: true
    });
    setQrModalOpen(true);
  };

  const handleOpenEditQR = (qr: CustomQRCode) => {
    setEditingQR(qr);
    setQrForm({
      title: qr.title,
      description: qr.description || '',
      image: qr.image,
      category: qr.category || 'PAYMENT',
      order: qr.order || 1,
      isActive: qr.isActive !== false
    });
    setQrModalOpen(true);
  };

  const handleSaveQR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrForm.title.trim()) {
      showError('QR Code title is required');
      return;
    }
    if (!qrForm.image.trim()) {
      showError('Please upload or provide a QR code image');
      return;
    }
    try {
      if (editingQR) {
        const updated = await api.adminUpdateQRCode(editingQR.id, qrForm);
        setQrCodes(prev => prev.map(q => q.id === editingQR.id ? updated : q));
        showNotification('QR Code updated successfully! Downloadable catalogue PDF updated.');
      } else {
        const created = await api.adminCreateQRCode(qrForm);
        setQrCodes(prev => [...prev, created]);
        showNotification('New QR Code added successfully! Will be downloaded on last page of catalogue PDF.');
      }
      setQrModalOpen(false);
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to save QR code');
    }
  };

  const handleToggleQRActive = async (qr: CustomQRCode) => {
    try {
      const updated = await api.adminUpdateQRCode(qr.id, { isActive: !qr.isActive });
      setQrCodes(prev => prev.map(q => q.id === qr.id ? updated : q));
      showNotification(`QR Code marked as ${!qr.isActive ? 'Active (Included in Catalogue PDF)' : 'Inactive'}`);
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to toggle QR code');
    }
  };

  const handleDeleteQR = (qr: CustomQRCode) => {
    setConfirmDialog({
      title: 'Delete QR Code',
      message: `Are you sure you want to delete "${qr.title}"? It will be removed from catalogue PDF downloads.`,
      onConfirm: async () => {
        try {
          await api.adminDeleteQRCode(qr.id);
          setQrCodes(prev => prev.filter(q => q.id !== qr.id));
          showNotification('QR Code deleted successfully');
          loadAllAdminData();
        } catch (err: any) {
          showError(err.message || 'Failed to delete QR code');
        }
      }
    });
  };

  const handleQRImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setQrImageUploading(true);
      const res = await api.uploadImage(file);
      setQrForm(prev => ({ ...prev, image: res.url }));
      showNotification('QR Code image uploaded successfully');
    } catch (err: any) {
      showError(err.message || 'Failed to upload QR image');
    } finally {
      setQrImageUploading(false);
    }
  };

  // --- Partner Brands Handlers ---
  const handleOpenAddBrand = () => {
    setEditingBrand(null);
    setBrandForm({
      name: '',
      logo: '',
      description: '',
      website: '',
      category: 'Edible Oils & FMCG',
      order: partnerBrands.length + 1,
      isActive: true
    });
    setBrandModalOpen(true);
  };

  const handleOpenEditBrand = (b: PartnerBrand) => {
    setEditingBrand(b);
    setBrandForm({
      name: b.name,
      logo: b.logo,
      description: b.description || '',
      website: b.website || '',
      category: b.category || 'Wholesale Partner',
      order: b.order || 1,
      isActive: b.isActive !== false
    });
    setBrandModalOpen(true);
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandForm.name.trim()) {
      showError('Brand / Company name is required');
      return;
    }
    if (!brandForm.logo.trim()) {
      showError('Please upload or provide a brand logo image');
      return;
    }
    try {
      if (editingBrand) {
        const updated = await api.adminUpdatePartnerBrand(editingBrand.id, brandForm);
        setPartnerBrands(prev => prev.map(item => item.id === editingBrand.id ? updated : item));
        showNotification('Brand updated successfully! Front page showcase updated.');
      } else {
        const created = await api.adminCreatePartnerBrand(brandForm);
        setPartnerBrands(prev => [...prev, created]);
        showNotification('New brand partner added successfully! Front page showcase updated.');
      }
      setBrandModalOpen(false);
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to save brand');
    }
  };

  const handleToggleBrandActive = async (b: PartnerBrand) => {
    try {
      const updated = await api.adminUpdatePartnerBrand(b.id, { isActive: !b.isActive });
      setPartnerBrands(prev => prev.map(item => item.id === b.id ? updated : item));
      showNotification(`Brand marked as ${!b.isActive ? 'Active on Front Page' : 'Hidden from Front Page'}`);
      loadAllAdminData();
    } catch (err: any) {
      showError(err.message || 'Failed to toggle brand');
    }
  };

  const handleDeleteBrand = (b: PartnerBrand) => {
    setConfirmDialog({
      title: 'Delete Brand Partner',
      message: `Are you sure you want to delete "${b.name}"? It will be removed from the front page showcase.`,
      onConfirm: async () => {
        try {
          await api.adminDeletePartnerBrand(b.id);
          setPartnerBrands(prev => prev.filter(item => item.id !== b.id));
          showNotification('Brand partner deleted successfully');
          loadAllAdminData();
        } catch (err: any) {
          showError(err.message || 'Failed to delete brand');
        }
      }
    });
  };

  const handleBrandLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setBrandImageUploading(true);
      const res = await api.uploadImage(file);
      setBrandForm(prev => ({ ...prev, logo: res.url }));
      showNotification('Brand logo uploaded successfully');
    } catch (err: any) {
      showError(err.message || 'Failed to upload brand logo');
    } finally {
      setBrandImageUploading(false);
    }
  };

  // Change Security Credentials
  const handleChangeCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityError(null);
    setSecuritySuccess(null);

    if (!securityForm.currentPassword) {
      setSecurityError('Current admin password is required');
      return;
    }

    if (securityForm.newPassword) {
      if (securityForm.newPassword.length < 6) {
        setSecurityError('New password must be at least 6 characters');
        return;
      }
      if (securityForm.newPassword !== securityForm.confirmPassword) {
        setSecurityError('New password and confirmation do not match');
        return;
      }
    }

    if (securityForm.newSecretCode) {
      if (securityForm.newSecretCode.trim().length < 6) {
        setSecurityError('Secret code must be at least 6 characters');
        return;
      }
      if (securityForm.newSecretCode !== securityForm.confirmSecretCode) {
        setSecurityError('Secret code and confirmation do not match');
        return;
      }
    }

    try {
      setSecurityLoading(true);
      const res = await api.adminChangeCredentials({
        currentPassword: securityForm.currentPassword,
        newEmail: securityForm.newEmail.trim() || undefined,
        newPassword: securityForm.newPassword.trim() || undefined,
        newSecretCode: securityForm.newSecretCode.trim() || undefined
      });
      setSecuritySuccess('Admin credentials updated successfully.');
      setAdminEmail(res.email);
      setSecurityForm({
        currentPassword: '',
        newEmail: res.email,
        newPassword: '',
        confirmPassword: '',
        newSecretCode: '',
        confirmSecretCode: ''
      });
    } catch (err: any) {
      setSecurityError(err.message || 'Failed to update admin credentials');
    } finally {
      setSecurityLoading(false);
    }
  };

  // ==========================================
  // UN-AUTHENTICATED: ADMIN LOGIN SCREEN
  // ==========================================
  if (isAuthenticated === false || isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl p-8 shadow-2xl border border-slate-200 space-y-5">
          <div className="text-center space-y-2">
            <img
              src="/logo.png"
              alt="Goyal Agencies Logo"
              className="w-16 h-16 object-contain mx-auto rounded-xl p-1 bg-white border border-slate-200 shadow-md mb-1"
            />
            <h1 className="text-xl font-bold text-slate-900 uppercase tracking-wide">
              Admin Portal Login
            </h1>
            <p className="text-xs text-slate-500">
              Goyal Agencies (Gohad, Bhind) Wholesale Management Desk
            </p>
          </div>

          {loginError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => { setLoginMethod('password'); setLoginError(null); }}
              className={`rounded-md py-2 text-xs font-bold transition-colors ${loginMethod === 'password' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}
            >
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => { setLoginMethod('secretCode'); setLoginError(null); }}
              className={`rounded-md py-2 text-xs font-bold transition-colors ${loginMethod === 'secretCode' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}
            >
              Secret Code
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            {loginMethod === 'password' ? (
              <>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Admin Email Address
                  </label>
                  <input
                    type="email"
                    required
                    id="admin-email-input"
                    placeholder="Email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Admin Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      id="admin-password-input"
                      placeholder="Password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full pl-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Admin Secret Code
                </label>
                <input
                  type="password"
                  required
                  id="admin-secret-code-input"
                  placeholder="Enter your secret code"
                  value={loginSecretCode}
                  onChange={(e) => setLoginSecretCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                />
                <p className="mt-1 text-[10px] text-slate-500">
                  Set your code in Admin Security & Credentials after signing in with email and password.
                </p>
              </div>
            )}

            <button
              type="submit"
              id="admin-login-submit"
              disabled={loginLoading}
              className="w-full py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded shadow-xs flex items-center justify-center gap-2 transition-colors uppercase tracking-wider disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{loginLoading ? 'AUTHENTICATING...' : 'SECURE SIGN IN'}</span>
            </button>
          </form>

          <div className="pt-2 text-center border-t border-slate-100">
            <p className="text-[11px] text-slate-500">
              Admin Email: <span className="font-mono text-slate-800 font-semibold">{/*email-goyaladarsh49@gmail.com*/}</span>
              <br />
              Default Password: <span className="font-mono text-slate-800 font-semibold">{/*password-Adarsh@2005*/}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Filtered Products for Admin
  const filteredProducts = products.filter((p) => {
    const matchCat = productCategoryFilter === 'ALL' || p.categoryId === productCategoryFilter;
    const q = productSearch.toLowerCase();
    const matchSearch =
      !productSearch ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.brand || '').toLowerCase().includes(q) ||
      (p.packSize || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  // Filtered Enquiries for Admin
  const filteredEnquiries = enquiries.filter((e) => {
    if (enquiryStatusFilter === 'ALL') return true;
    return e.status === enquiryStatusFilter;
  });

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col">
      {/* Top Admin Navigation Header */}
      <header className="bg-stone-900 text-white border-b border-stone-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Goyal Agencies"
                className="w-9 h-9 rounded-lg object-contain bg-amber-50 p-0.5 border border-amber-600/40 shadow-xs"
              />
              <div>
                <div className="text-base font-black tracking-tight">
                  GOYAL AGENCIES <span className="text-amber-400 text-xs font-semibold uppercase ml-1.5 px-2 py-0.5 bg-stone-800 rounded">Admin Panel</span>
                </div>
                <div className="text-[11px] text-stone-400">
                  Logged in as: <span className="text-stone-200 font-mono">{adminEmail}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Live Supabase / Database Connection Indicator */}
              {(() => {
                const dbStatus = stats?.databaseStatus;
                const isConnected = Boolean(dbStatus?.connected);
                const isReadWrite = dbStatus?.mode === 'read_write';
                const badgeStyle = !dbStatus
                  ? 'bg-stone-800 border-stone-700 text-stone-300'
                  : isConnected && isReadWrite
                  ? 'bg-emerald-950/90 border-emerald-700/70 text-emerald-300'
                  : isConnected
                  ? 'bg-amber-950/90 border-amber-700/70 text-amber-300'
                  : 'bg-rose-950/90 border-rose-700/70 text-rose-300';
                const dotStyle = !dbStatus
                  ? 'bg-stone-400 animate-pulse'
                  : isConnected && isReadWrite
                  ? 'bg-emerald-400'
                  : isConnected
                  ? 'bg-amber-400'
                  : 'bg-rose-400';
                const shortLabel = !dbStatus
                  ? 'Checking DB...'
                  : isConnected && isReadWrite
                  ? 'Supabase Connected'
                  : isConnected
                  ? 'Supabase (Read-Only)'
                  : 'DB Disconnected';

                return (
                  <button
                    type="button"
                    id="admin-db-status-indicator"
                    onClick={loadAllAdminData}
                    title={
                      dbStatus
                        ? `${dbStatus.label}${dbStatus.projectRef ? ` • Project: ${dbStatus.projectRef}` : ''}${dbStatus.storageBucket ? ` • Bucket: ${dbStatus.storageBucket}` : ''}${dbStatus.error ? ` • Error: ${dbStatus.error}` : ''} (Click to re-check)`
                        : 'Checking database connection...'
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${badgeStyle}`}
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${dotStyle}`} />
                    <Database className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline whitespace-nowrap">{shortLabel}</span>
                  </button>
                );
              })()}

              <button
                type="button"
                onClick={() => setPreviewCatalogueOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs rounded-lg transition-colors shadow-xs"
                title="Preview and download official wholesale PDF catalogue"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview PDF Catalogue</span>
              </button>

              <button
                onClick={loadAllAdminData}
                className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
                title="Refresh Dataset"
              >
                <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
              </button>

              <button
                id="admin-logout-btn"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-950/80 hover:bg-red-900 border border-red-800/60 text-red-300 text-xs font-semibold rounded-lg transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto scrollbar-none border-t border-stone-800">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
            { id: 'products', label: `Products (${products.length})`, icon: Package },
            { id: 'categories', label: `Categories (${categories.length})`, icon: FolderTree },
            { id: 'partner-brands', label: `Partner Brands (${partnerBrands.length})`, icon: Award },
            { id: 'qr-codes', label: `QR Codes (${qrCodes.length})`, icon: QrCode },
            { id: 'enquiries', label: `Enquiries (${enquiries.filter(e => e.status === 'NEW').length} New)`, icon: Inbox },
            { id: 'ad-popup', label: 'Ad Popup', icon: Megaphone },
            { id: 'export-catlog', label: 'Export Catlog Setting', icon: Sliders },
            { id: 'settings', label: 'Business Settings', icon: Settings },
            { id: 'security', label: 'Admin Security', icon: ShieldAlert }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`admin-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-amber-500 text-amber-400 bg-stone-800/50'
                    : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-800/30'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Global Success Notification */}
      {actionSuccessMsg && (
        <div className="bg-emerald-600 text-white text-xs font-bold py-2.5 px-4 text-center sticky top-28 z-20 shadow-md">
          {actionSuccessMsg}
        </div>
      )}

      {/* Global Error Notification */}
      {actionErrorMsg && (
        <div className="bg-rose-600 text-white text-xs font-bold py-2.5 px-4 text-center sticky top-28 z-20 shadow-md flex items-center justify-center gap-3">
          <span>{actionErrorMsg}</span>
          <button
            onClick={() => setActionErrorMsg(null)}
            className="text-white hover:text-stone-200 font-black text-sm leading-none"
            aria-label="Close error notice"
          >
            &times;
          </button>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-100">
            <h3 className="text-base font-bold text-slate-900">{confirmDialog.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const onConf = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  onConf();
                }}
                className="px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shadow-xs"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Admin Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ========================================== */}
        {/* 1. DASHBOARD TAB */}
        {/* ========================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
                <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase">
                  <span>Total Products</span>
                  <Package className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-3xl font-black text-stone-900 mt-2">
                  {stats?.totalProducts || products.length}
                </div>
                <div className="text-[11px] text-stone-500 mt-1">
                  Active in catalogue
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
                <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase">
                  <span>In Stock</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-3xl font-black text-emerald-700 mt-2">
                  {stats?.inStockProducts ?? products.filter(p => p.availability === 'IN_STOCK').length}
                </div>
                <div className="text-[11px] text-stone-500 mt-1">
                  Ready for bulk dispatch
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
                <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase">
                  <span>New Enquiries</span>
                  <Inbox className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-3xl font-black text-blue-700 mt-2">
                  {stats?.newEnquiries ?? enquiries.filter(e => e.status === 'NEW').length}
                </div>
                <div className="text-[11px] text-stone-500 mt-1">
                  Awaiting price quote
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
                <div className="flex items-center justify-between text-stone-500 text-xs font-bold uppercase">
                  <span>Categories</span>
                  <FolderTree className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-3xl font-black text-purple-700 mt-2">
                  {categories.length}
                </div>
                <div className="text-[11px] text-stone-500 mt-1">
                  Commodity classifications
                </div>
              </div>
            </div>

            {/* Live Database & Supabase Connection Card */}
            {(() => {
              const dbStatus = stats?.databaseStatus;
              const isConnected = Boolean(dbStatus?.connected);
              const isReadWrite = dbStatus?.mode === 'read_write';

              return (
                <div
                  id="admin-dashboard-db-card"
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs ${
                    !dbStatus
                      ? 'bg-white border-stone-200'
                      : isConnected && isReadWrite
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : isConnected
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-rose-50/70 border-rose-200'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        !dbStatus
                          ? 'bg-stone-100 text-stone-500'
                          : isConnected && isReadWrite
                          ? 'bg-emerald-600 text-white'
                          : isConnected
                          ? 'bg-amber-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      <Database className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-stone-900">
                          {dbStatus ? dbStatus.label : 'Checking Supabase Database Connection...'}
                        </span>
                        {dbStatus && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              isConnected && isReadWrite
                                ? 'bg-emerald-600 text-white'
                                : isConnected
                                ? 'bg-amber-600 text-white'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            {isConnected ? 'Online' : 'Offline'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                        {dbStatus?.projectRef && (
                          <span>
                            Supabase Project: <code className="font-mono font-bold text-stone-900">{dbStatus.projectRef}</code>
                          </span>
                        )}
                        {dbStatus?.storageBucket && (
                          <span>
                            Storage Bucket: <code className="font-mono font-bold text-stone-900">{dbStatus.storageBucket}</code>
                          </span>
                        )}
                        {dbStatus?.error && (
                          <span className="text-rose-700 font-semibold">Reason: {dbStatus.error}</span>
                        )}
                        {!dbStatus?.error && dbStatus && (
                          <span>
                            {isConnected && isReadWrite
                              ? 'All products, categories, brands, QR codes, settings & enquiries sync directly to Supabase.'
                              : isConnected
                              ? 'Connected in read-only mode. Set SUPABASE_SECRET_KEY in .env to enable database writes.'
                              : 'Using local JSON fallback storage until Supabase connection is restored.'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={loadAllAdminData}
                    disabled={loadingData}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 text-xs font-bold shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                    <span>Verify Connection</span>
                  </button>
                </div>
              );
            })()}

            {/* Quick Actions Bar */}
            <div className="bg-stone-900 text-white rounded-2xl p-6 shadow-sm border border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold">Quick Product & Stock Actions</h3>
                <p className="text-xs text-stone-400">
                  Easily add bulk commodities, update pack sizes, or manage received wholesale leads.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  id="dash-add-product-btn"
                  onClick={handleOpenAddProduct}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
                <button
                  onClick={() => setActiveTab('enquiries')}
                  className="px-4 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold rounded-xl flex items-center gap-1.5"
                >
                  <Inbox className="w-4 h-4 text-blue-400" />
                  <span>View Customer Leads</span>
                </button>
              </div>
            </div>

            {/* Recent Enquiries in Dashboard */}
            <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-stone-900">
                  Recent Wholesale Enquiries
                </h3>
                <button
                  onClick={() => setActiveTab('enquiries')}
                  className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
                >
                  <span>View All Enquiries ({enquiries.length})</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {enquiries.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500 uppercase font-bold border-y border-stone-200">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Customer / Firm</th>
                        <th className="py-2.5 px-3">Contact</th>
                        <th className="py-2.5 px-3">Product Required</th>
                        <th className="py-2.5 px-3">Quantity</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {enquiries.slice(0, 5).map((enq) => (
                        <tr key={enq.id} className="hover:bg-stone-50/80">
                          <td className="py-3 px-3 text-stone-500 whitespace-nowrap">
                            {new Date(enq.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short'
                            })}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-stone-900">{enq.customerName}</div>
                            <div className="text-[11px] text-stone-500">{enq.businessName || enq.cityArea}</div>
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-stone-800">
                            {enq.mobileNumber}
                          </td>
                          <td className="py-3 px-3 text-stone-900 font-medium max-w-[200px] truncate">
                            {enq.productInterest}
                          </td>
                          <td className="py-3 px-3 text-stone-700 font-semibold">
                            {enq.requiredQuantity || '-'}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                enq.status === 'NEW'
                                  ? 'bg-blue-100 text-blue-800'
                                  : enq.status === 'CONTACTED'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {enq.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                            <a
                              href={`https://wa.me/${normalizeIndianPhoneNumber(enq.mobileNumber)}?text=Hello%20${encodeURIComponent(enq.customerName)},%20regarding%20your%20enquiry%20for%20${encodeURIComponent(enq.productInterest)}%20at%20Goyal%20Agencies:`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-semibold"
                            >
                              <MessageSquare className="w-3 h-3 fill-current" />
                              <span>WhatsApp</span>
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-stone-500 text-xs">
                  No enquiries received yet. Wholesale customer leads will appear here.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 2. PRODUCTS MANAGEMENT TAB */}
        {/* ========================================== */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            {/* Header & Search */}
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Product Management</h2>
                  <p className="text-xs text-stone-500">
                    Add, edit, change stock status, or delete wholesale commodities.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    id="admin-toggle-sql-btn"
                    onClick={() => setSqlViewerOpen((prev) => !prev)}
                    className={`px-4 py-2.5 text-xs font-bold rounded-xl flex items-center gap-1.5 border transition-colors ${
                      sqlViewerOpen
                        ? 'bg-stone-900 text-amber-400 border-stone-900'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-800 border-stone-200'
                    }`}
                  >
                    <Database className="w-4 h-4" />
                    <span>Updated SQL Query</span>
                  </button>

                  <button
                    id="admin-create-product-btn"
                    onClick={handleOpenAddProduct}
                    className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Product</span>
                  </button>
                </div>
              </div>

              {/* Updated Supabase SQL Query Viewer (Offer Tag Schema) */}
              {sqlViewerOpen && (
                <div className="p-4 sm:p-5 rounded-xl bg-stone-900 text-stone-100 border border-stone-700 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-amber-400" />
                        <h3 className="text-sm font-bold text-white">
                          Updated Supabase SQL Query (Per-Item Offer Columns)
                        </h3>
                      </div>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        Run the Alter Migration SQL in your Supabase SQL Editor to persist per-product Offer status, label, and details directly in <code className="text-amber-300">public.products</code>.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSqlViewMode('migration')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                          sqlViewMode === 'migration'
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                        }`}
                      >
                        Alter Migration SQL
                      </button>
                      <button
                        type="button"
                        onClick={() => setSqlViewMode('full')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                          sqlViewMode === 'full'
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                        }`}
                      >
                        Full Schema SQL
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopySql(sqlViewMode)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors"
                      >
                        {copiedSqlMode === sqlViewMode ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy SQL</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <pre className="p-3.5 rounded-lg bg-stone-950 border border-stone-800 text-[11px] leading-relaxed text-emerald-300 font-mono overflow-x-auto max-h-64">
                    {sqlViewMode === 'migration'
                      ? sqlData?.migrationSql ||
                        `ALTER TABLE public.products\n  ADD COLUMN IF NOT EXISTS offer_enabled BOOLEAN DEFAULT FALSE,\n  ADD COLUMN IF NOT EXISTS offer_title TEXT DEFAULT '',\n  ADD COLUMN IF NOT EXISTS offer_details TEXT DEFAULT '';\n\nALTER TABLE public.admin_users\n  ADD COLUMN IF NOT EXISTS secret_code_hash TEXT,\n  ADD COLUMN IF NOT EXISTS secret_code_salt TEXT;`
                      : sqlData?.fullSchemaSql || 'Loading full schema SQL...'}
                  </pre>
                </div>
              )}

              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2 border-t border-stone-100">
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search product name, brand..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-hidden"
                  />
                </div>

                <div>
                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value)}
                    className="w-full py-2 px-3 text-xs bg-stone-50 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-hidden"
                  >
                    <option value="ALL">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center text-xs text-stone-500 font-semibold justify-end">
                  Showing {filteredProducts.length} of {products.length} products
                </div>
              </div>
            </div>

            {/* Products Table */}
            <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-600 uppercase font-bold border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4">Item / Image</th>
                      <th className="py-3 px-4">Brand</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Pack Size</th>
                      <th className="py-3 px-4">Stock Status</th>
                      <th className="py-3 px-4">Offer Tag</th>
                      <th className="py-3 px-4">Featured</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredProducts.map((p) => {
                      const cat = categories.find((c) => c.id === p.categoryId);
                      return (
                        <tr key={p.id} className="hover:bg-stone-50/80">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.image}
                                alt={p.name}
                                className="w-12 h-12 rounded-lg object-cover bg-stone-100 border border-stone-200 shrink-0"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    'https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=150&q=80';
                                }}
                              />
                              <div>
                                <div className="font-bold text-stone-900 text-sm">{p.name}</div>
                                <div className="text-[11px] text-stone-500 line-clamp-1 max-w-xs">
                                  {p.description || 'Standard wholesale supply'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-stone-700">{p.brand}</td>
                          <td className="py-3 px-4 text-stone-600">{cat?.name || 'General'}</td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-stone-900">{p.packSize}</div>
                            {p.price ? (
                              <div className="text-[11px] font-mono font-bold text-amber-900 bg-amber-50 border border-amber-300/60 px-1.5 py-0.5 rounded w-max mt-1 shadow-2xs">
                                {p.price}
                              </div>
                            ) : (
                              <div className="text-[10px] text-stone-400 italic mt-0.5">Rate on Booking</div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={p.availability}
                              onChange={async (e) => {
                                try {
                                  await api.adminUpdateProduct(p.id, {
                                    availability: e.target.value as ProductAvailability
                                  });
                                  showNotification('Product stock status updated');
                                  loadAllAdminData();
                                } catch (err: any) {
                                  showError(err.message || 'Failed to update stock status');
                                }
                              }}
                              className="py-1 px-2 rounded border border-stone-200 text-xs font-semibold bg-white"
                            >
                              <option value="IN_STOCK">In Stock</option>
                              <option value="LOW_STOCK">Limited Stock</option>
                              <option value="BULK_ORDER_ONLY">Bulk Order Only</option>
                              <option value="OUT_OF_STOCK">Out of Stock</option>
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await api.adminUpdateProduct(p.id, {
                                    offerEnabled: !p.offerEnabled,
                                    offerTitle: p.offerTitle || 'OFFER'
                                  });
                                  showNotification(
                                    !p.offerEnabled
                                      ? `Offer tag enabled on "${p.name}"`
                                      : `Offer tag turned off on "${p.name}"`
                                  );
                                  loadAllAdminData();
                                } catch (err: any) {
                                  showError(err.message || 'Failed to update offer tag');
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold border transition-colors ${
                                p.offerEnabled
                                  ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                                  : 'bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100'
                              }`}
                              title="Click to toggle OFFER tag ON/OFF"
                            >
                              <Tag className="w-3 h-3" />
                              <span>{p.offerEnabled ? (p.offerTitle || 'OFFER') : 'OFF'}</span>
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={async () => {
                                try {
                                  await api.adminUpdateProduct(p.id, {
                                    isFeatured: !p.isFeatured
                                  });
                                  showNotification(`Product ${!p.isFeatured ? 'featured' : 'removed from featured products'}`);
                                  loadAllAdminData();
                                } catch (err: any) {
                                  showError(err.message || 'Failed to update featured status');
                                }
                              }}
                              className={`p-1 rounded ${
                                p.isFeatured
                                  ? 'bg-amber-100 text-amber-800 font-bold'
                                  : 'text-stone-400 hover:text-stone-600'
                              }`}
                              title="Toggle Featured"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => handleOpenEditProduct(p)}
                              className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded"
                              title="Edit Product"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded"
                              title="Delete Product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {filteredProducts.length === 0 && (
                <div className="text-center py-12 px-4 space-y-3 bg-white">
                  <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                    <Package className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">No Products in Catalogue</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Aapne default products hata diye hain. Custom wholesale products add karne ke liye neeche button par click karein.
                  </p>
                  <button
                    onClick={handleOpenAddProduct}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold rounded shadow-xs uppercase tracking-wider"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Product Now</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 3. CATEGORIES TAB */}
        {/* ========================================== */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-stone-900">Category Management</h2>
                <p className="text-xs text-stone-500">
                  Organize commodities into categories shown on the catalogue website.
                </p>
              </div>

              <button
                onClick={handleOpenAddCategory}
                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-400">Order: #{cat.order}</span>
                        <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          {count} Products
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-stone-900 mt-2">{cat.name}</h3>
                      <p className="text-xs text-stone-500 mt-1">{cat.description || 'No description'}</p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-stone-100 flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleOpenEditCategory(cat)}
                        className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded text-xs flex items-center gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded text-xs flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 4. ENQUIRIES TAB */}
        {/* ========================================== */}
        {activeTab === 'enquiries' && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Wholesale Customer Leads</h2>
                  <p className="text-xs text-stone-500">
                    Track all enquiry form submissions and connect with buyers directly.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-stone-500 font-bold">Status Filter:</span>
                  <select
                    value={enquiryStatusFilter}
                    onChange={(e) => setEnquiryStatusFilter(e.target.value)}
                    className="py-1.5 px-3 text-xs bg-stone-50 border border-stone-300 rounded-lg outline-hidden"
                  >
                    <option value="ALL">All Statuses ({enquiries.length})</option>
                    <option value="NEW">New Only</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="QUOTE_SENT">Quote Sent</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {filteredEnquiries.map((enq) => {
                const cleanPhoneDigits = normalizeIndianPhoneNumber(enq.mobileNumber);
                return (
                  <div
                    key={enq.id}
                    className="bg-white rounded-2xl p-6 border border-stone-200 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-stone-900">{enq.customerName}</h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              enq.status === 'NEW'
                                ? 'bg-blue-100 text-blue-800'
                                : enq.status === 'CONTACTED'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {enq.status}
                          </span>
                        </div>
                        <div className="text-xs text-stone-500 mt-0.5">
                          {enq.businessName && <span className="font-semibold text-stone-700 mr-2">{enq.businessName}</span>}
                          {enq.cityArea && <span>Location: {enq.cityArea} &bull; </span>}
                          <span>Received: {new Date(enq.createdAt).toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={`https://wa.me/91${cleanPhoneDigits}?text=Hello%20${encodeURIComponent(enq.customerName)},%20we%20received%20your%20wholesale%20enquiry%20for%20${encodeURIComponent(enq.productInterest)}%20at%20Goyal%20Agencies:`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs"
                        >
                          <MessageSquare className="w-3.5 h-3.5 fill-current" />
                          <span>WhatsApp Buyer</span>
                        </a>

                        <a
                          href={`tel:${cleanPhoneDigits}`}
                          className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call ({enq.mobileNumber})</span>
                        </a>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-stone-50 p-3.5 rounded-xl space-y-1.5 border border-stone-100">
                        <div>
                          <span className="text-stone-500 font-semibold">Product Inquired:</span>{' '}
                          <span className="font-bold text-stone-900">{enq.productInterest}</span>
                        </div>
                        <div>
                          <span className="text-stone-500 font-semibold">Required Quantity:</span>{' '}
                          <span className="font-bold text-amber-700">{enq.requiredQuantity || 'Not specified'}</span>
                        </div>
                        {enq.message && (
                          <div>
                            <span className="text-stone-500 font-semibold">Customer Message:</span>{' '}
                            <p className="text-stone-700 italic mt-0.5">&quot;{enq.message}&quot;</p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-stone-700">
                          Update Lead Status & Follow-up Note
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={enq.status}
                            onChange={(e) => handleUpdateEnquiryStatus(enq.id, e.target.value as EnquiryStatus)}
                            className="py-1.5 px-3 bg-stone-50 border border-stone-300 rounded-lg text-xs font-semibold outline-hidden"
                          >
                            <option value="NEW">NEW</option>
                            <option value="CONTACTED">CONTACTED</option>
                            <option value="QUOTE_SENT">QUOTE SENT</option>
                            <option value="COMPLETED">COMPLETED</option>
                            <option value="ARCHIVED">ARCHIVED</option>
                          </select>

                          <button
                            onClick={() => handleDeleteEnquiry(enq.id, enq.customerName)}
                            className="px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold flex items-center gap-1 ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredEnquiries.length === 0 && (
                <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 text-stone-500 text-xs">
                  No enquiries found under this filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 5. EXPORT CATLOG SETTING TAB */}
        {/* ========================================== */}
        {activeTab === 'export-catlog' && (
          <div className="space-y-6 max-w-5xl">
            {/* Header Banner */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg text-[11px] font-bold text-amber-800 uppercase tracking-wide">
                  <Sliders className="w-3.5 h-3.5 text-amber-600" />
                  <span>Wholesale Catalogue Controller</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                  Export Catlog Setting
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 max-w-2xl">
                  Control which product details and columns are included when customers download or save the wholesale PDF catalogue.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewCatalogueOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl transition-colors border border-stone-200 shadow-2xs"
                >
                  <Eye className="w-4 h-4 text-stone-600" />
                  <span>Preview PDF Catalogue</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveExportSettings}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Settings</span>
                </button>
              </div>
            </div>

            {/* Toggle Cards Grid */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs space-y-6">
              <div>
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <span>Product Columns & Attributes</span>
                  <span className="text-xs font-medium text-stone-500">
                    (Click toggle switches to enable/disable columns in export & download)
                  </span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Product Image */}
                <div
                  onClick={() => handleToggleExportField('showImage')}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    currentExportConfig.showImage
                      ? 'border-amber-500 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/60 opacity-80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm">Product Image (Photo)</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                        Active
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Renders product photo thumbnail in PDF / print view and includes full image URL in CSV downloads.
                    </p>
                  </div>
                  <div className="pt-0.5 text-amber-600">
                    {currentExportConfig.showImage ? (
                      <ToggleRight className="w-7 h-7 text-amber-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                </div>

                {/* 2. Product Price */}
                <div
                  onClick={() => handleToggleExportField('showPrice')}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    currentExportConfig.showPrice
                      ? 'border-amber-500 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/60 opacity-80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm">Product Price (Wholesale Rate)</span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.5 rounded">
                        Wholesale Rate
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Displays wholesale booking rates (e.g. ₹3,850 / 50Kg Bag, ₹1,950 / 15L Tin) in both PDF and CSV exports.
                    </p>
                  </div>
                  <div className="pt-0.5 text-amber-600">
                    {currentExportConfig.showPrice ? (
                      <ToggleRight className="w-7 h-7 text-amber-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                </div>

                {/* 3. Product Quantity / Pack Size */}
                <div
                  onClick={() => handleToggleExportField('showQuantity')}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    currentExportConfig.showQuantity
                      ? 'border-amber-500 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/60 opacity-80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm">Product Quantity (Pack Size)</span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Displays bulk packing specifications (e.g. 50 kg Bag, 15 Liter Tin, 30 kg Bori).
                    </p>
                  </div>
                  <div className="pt-0.5 text-amber-600">
                    {currentExportConfig.showQuantity ? (
                      <ToggleRight className="w-7 h-7 text-amber-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                </div>

                {/* 4. Min Order Quantity */}
                <div
                  onClick={() => handleToggleExportField('showMinOrder')}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    currentExportConfig.showMinOrder
                      ? 'border-amber-500 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/60 opacity-80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm">Min Wholesale Order (MOQ)</span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Displays minimum bulk ordering limits (e.g. 10 Bags, 20 Tins) required for wholesale billing.
                    </p>
                  </div>
                  <div className="pt-0.5 text-amber-600">
                    {currentExportConfig.showMinOrder ? (
                      <ToggleRight className="w-7 h-7 text-amber-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                </div>

                {/* 5. Brand / Mill Name (Disabled by default per request) */}
                <div
                  onClick={() => handleToggleExportField('showBrand')}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    currentExportConfig.showBrand
                      ? 'border-amber-500 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/60'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm">Brand / Mill Name</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        currentExportConfig.showBrand ? 'bg-amber-100 text-amber-800' : 'bg-stone-200 text-stone-600'
                      }`}>
                        {currentExportConfig.showBrand ? 'ENABLED' : 'REMOVED (Default)'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Brand / mill names are removed from the default catalogue per your request. Toggle ON only if you wish to display brand names again.
                    </p>
                  </div>
                  <div className="pt-0.5 text-amber-600">
                    {currentExportConfig.showBrand ? (
                      <ToggleRight className="w-7 h-7 text-amber-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                </div>

                {/* 6. Product Description & Specifications */}
                <div
                  onClick={() => handleToggleExportField('showDescription')}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    currentExportConfig.showDescription
                      ? 'border-amber-500 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/60 opacity-80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm">Product Specifications</span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Shows grain grade, moisture level, purity, and commercial packaging specifications under product name.
                    </p>
                  </div>
                  <div className="pt-0.5 text-amber-600">
                    {currentExportConfig.showDescription ? (
                      <ToggleRight className="w-7 h-7 text-amber-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                </div>

                {/* 7. Stock Availability Status */}
                <div
                  onClick={() => handleToggleExportField('showAvailability')}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    currentExportConfig.showAvailability
                      ? 'border-amber-500 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/60 opacity-80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm">Stock Availability Badges</span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Displays real-time stock badges (In Stock, Limited Stock, Bulk Order Only) in the export.
                    </p>
                  </div>
                  <div className="pt-0.5 text-amber-600">
                    {currentExportConfig.showAvailability ? (
                      <ToggleRight className="w-7 h-7 text-amber-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-stone-400" />
                    )}
                  </div>
                </div>
              </div>

              {/* Title & Price Note Settings */}
              <div className="pt-6 border-t border-stone-200 space-y-4">
                <h4 className="text-sm font-bold text-stone-900 uppercase tracking-wider">
                  Catalogue Header & Market Rate Notice
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Custom Catalogue Header Title
                    </label>
                    <input
                      type="text"
                      value={currentExportConfig.customHeaderTitle || ''}
                      placeholder="WHOLESALE PRODUCT CATALOGUE"
                      onChange={(e) => handleUpdateExportText('customHeaderTitle', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Wholesale Price / Mandi Notice
                    </label>
                    <input
                      type="text"
                      value={currentExportConfig.priceNote || ''}
                      placeholder="Wholesale rates fluctuate with daily market arrivals."
                      onChange={(e) => handleUpdateExportText('priceNote', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview Box */}
              <div className="pt-6 border-t border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                    <Info className="w-4 h-4 text-amber-600" />
                    <span>Live Export Preview (Customer Catalogue Format)</span>
                  </h4>
                  <span className="text-[11px] text-stone-500 font-medium">
                    This preview reflects your current toggles in real-time
                  </span>
                </div>

                <div className="rounded-xl border border-stone-300 overflow-x-auto bg-stone-50/50">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-100 text-stone-700 font-bold border-b border-stone-200">
                      <tr>
                        <th className="py-2.5 px-3 w-10 text-center">#</th>
                        {currentExportConfig.showImage && (
                          <th className="py-2.5 px-3 w-16 text-center">Photo</th>
                        )}
                        <th className="py-2.5 px-3 min-w-[180px]">
                          Product Name {currentExportConfig.showDescription && '& Specification'}
                        </th>
                        {currentExportConfig.showBrand && (
                          <th className="py-2.5 px-3 min-w-[120px]">Brand / Mill</th>
                        )}
                        {currentExportConfig.showQuantity && (
                          <th className="py-2.5 px-3 min-w-[120px]">Pack Size / Qty</th>
                        )}
                        {currentExportConfig.showPrice && (
                          <th className="py-2.5 px-3 min-w-[130px]">Wholesale Rate</th>
                        )}
                        {currentExportConfig.showMinOrder && (
                          <th className="py-2.5 px-3 min-w-[110px]">Min Wholesale Order</th>
                        )}
                        {currentExportConfig.showAvailability && (
                          <th className="py-2.5 px-3 w-24 text-center">Availability</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-stone-100">
                      <tr>
                        <td className="py-2.5 px-3 text-center text-stone-400 font-mono">1</td>
                        {currentExportConfig.showImage && (
                          <td className="py-2.5 px-3 text-center">
                            <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden mx-auto flex items-center justify-center">
                              <img
                                src="https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=100&q=80"
                                alt="Sample"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </td>
                        )}
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-stone-900">Refined Sugar Grade M-30</div>
                          {currentExportConfig.showDescription && (
                            <div className="text-[11px] text-stone-500">
                              Sparkling white crystal sugar, moisture-free commercial mill packaging.
                            </div>
                          )}
                        </td>
                        {currentExportConfig.showBrand && (
                          <td className="py-2.5 px-3 font-semibold text-indigo-900">Dhampur Mill</td>
                        )}
                        {currentExportConfig.showQuantity && (
                          <td className="py-2.5 px-3 font-semibold text-stone-800">50 Kg HDPE Bag</td>
                        )}
                        {currentExportConfig.showPrice && (
                          <td className="py-2.5 px-3">
                            <span className="inline-block px-2 py-0.5 bg-amber-50 text-amber-950 border border-amber-300 rounded font-mono font-bold text-xs">
                              ₹3,850 / 50Kg Bag
                            </span>
                          </td>
                        )}
                        {currentExportConfig.showMinOrder && (
                          <td className="py-2.5 px-3 text-stone-600 font-medium">20 Bags (10 Qtl)</td>
                        )}
                        {currentExportConfig.showAvailability && (
                          <td className="py-2.5 px-3 text-center">
                            <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              In Stock
                            </span>
                          </td>
                        )}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bottom Action Submit Button */}
              <div className="pt-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-stone-500">
                  Settings are automatically synced across the client download modal and server CSV generator.
                </div>
                <button
                  type="button"
                  onClick={handleSaveExportSettings}
                  className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm rounded-xl shadow-md transition-colors flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Export Catlog Settings</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* AD POPUP MANAGEMENT TAB */}
        {/* ========================================== */}
        {activeTab === 'ad-popup' && settingsData && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg text-[11px] font-bold text-amber-800 uppercase tracking-wide">
                  <Megaphone className="w-3.5 h-3.5 text-amber-600" />
                  <span>First-Load Storefront Announcement</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                  Advertisement Popup Control
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 max-w-xl">
                  Display a full-impact centered advertisement banner on every page load and refresh. Works on mobile, tablet, laptop, and desktop with zero database schema changes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAdPopupPreviewOpen(true)}
                  disabled={!currentAdPopupConfig.imageUrl}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl transition-colors border border-stone-200 disabled:opacity-50"
                >
                  <Eye className="w-4 h-4 text-stone-600" />
                  <span>Test Live Popup</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveAdPopupSettings()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Ad Popup Settings</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveAdPopupSettings} className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs space-y-6">
              {/* Master ON / OFF Switch */}
              <div
                onClick={handleToggleAdPopupEnabled}
                className={`p-5 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between gap-4 ${
                  currentAdPopupConfig.enabled
                    ? 'border-amber-500 bg-amber-50/40'
                    : 'border-stone-200 bg-stone-50/70'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-stone-900 text-sm">
                      First-Load Website Advertisement Popup
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                        currentAdPopupConfig.enabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-300 text-stone-700'
                      }`}
                    >
                      {currentAdPopupConfig.enabled ? 'POPUP ON' : 'POPUP OFF'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500">
                    When turned ON, visitors see the uploaded advertisement image centered across more than half the screen on every page load and refresh, with a close (×) button.
                  </p>
                </div>

                <div>
                  {currentAdPopupConfig.enabled ? (
                    <ToggleRight className="w-8 h-8 text-amber-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-stone-400" />
                  )}
                </div>
              </div>

              {/* Image Upload & URL */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                  Advertisement Banner Image (Upload or Paste URL)
                </label>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-xs shrink-0">
                    <Upload className="w-4 h-4 text-amber-400" />
                    <span>{adPopupUploading ? 'Uploading Image...' : 'Upload Advertisement Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAdPopupImageUpload}
                      disabled={adPopupUploading}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="text"
                    placeholder="Or paste image URL (https://... or /assets/...)"
                    value={currentAdPopupConfig.imageUrl || ''}
                    onChange={(e) => handleUpdateAdPopupField('imageUrl', e.target.value)}
                    className="flex-1 px-3.5 py-2.5 text-xs border border-stone-300 rounded-xl outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Classic Top Text Section Controls */}
                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-3 mt-3">
                  <div>
                    <div className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                      Classic Text Section Above Popup Image
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Appears centered in classic serif styling right above the popup banner to draw customer attention. Leave blank to show image only.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Popup Top Headline (Classic Serif Display)
                    </label>
                    <input
                      id="ad-popup-header-text-input"
                      type="text"
                      placeholder="e.g. Special Festive Wholesale Rates — Book Now!"
                      value={currentAdPopupConfig.headerText ?? ''}
                      onChange={(e) => handleUpdateAdPopupField('headerText', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-xl outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Supporting Sub-Line (Optional)
                    </label>
                    <input
                      id="ad-popup-header-subtext-input"
                      type="text"
                      placeholder="e.g. Limited-Time Mandi Dispatch Benefits Across Gohad & Bhind"
                      value={currentAdPopupConfig.headerSubtext ?? ''}
                      onChange={(e) => handleUpdateAdPopupField('headerSubtext', e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-white border border-stone-300 rounded-xl outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1 mt-3">
                    Banner Accessibility Label / Title (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Festive Mandi Rate & Bulk Booking Offer"
                    value={currentAdPopupConfig.altText || ''}
                    onChange={(e) => handleUpdateAdPopupField('altText', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-xl outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Preview Box */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                    Uploaded Popup Preview (Text + Image)
                  </span>
                  {currentAdPopupConfig.imageUrl && (
                    <button
                      type="button"
                      onClick={() => handleUpdateAdPopupField('imageUrl', '')}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Remove Image
                    </button>
                  )}
                </div>

                {currentAdPopupConfig.imageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-amber-500/40 bg-stone-950 flex flex-col">
                    {(currentAdPopupConfig.headerText?.trim() || currentAdPopupConfig.headerSubtext?.trim()) && (
                      <div className="px-6 py-3.5 bg-gradient-to-b from-stone-900 to-stone-950 border-b border-amber-500/30 text-center">
                        <div className="flex items-center justify-center gap-2 mb-1.5" aria-hidden="true">
                          <span className="w-8 h-px bg-gradient-to-r from-transparent to-amber-400/80" />
                          <span className="w-1.5 h-1.5 rotate-45 bg-amber-400" />
                          <span className="w-8 h-px bg-gradient-to-l from-transparent to-amber-400/80" />
                        </div>
                        {currentAdPopupConfig.headerText?.trim() && (
                          <div
                            style={{ fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif" }}
                            className="text-lg font-bold tracking-wide text-amber-100"
                          >
                            {currentAdPopupConfig.headerText}
                          </div>
                        )}
                        {currentAdPopupConfig.headerSubtext?.trim() && (
                          <div className="mt-1 text-[11px] font-semibold tracking-wider uppercase text-amber-300/90">
                            {currentAdPopupConfig.headerSubtext}
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex items-center justify-center max-h-80 p-2">
                      <img
                        src={currentAdPopupConfig.imageUrl}
                        alt={currentAdPopupConfig.altText || 'Advertisement preview'}
                        className="max-h-72 w-auto object-contain rounded-lg"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center border-2 border-dashed border-stone-300 rounded-xl bg-white">
                    <Megaphone className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                    <p className="text-xs text-stone-500">
                      No advertisement image uploaded yet. Upload a promotional banner above to enable the popup.
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-3">
                <span className="text-xs text-stone-500">
                  Stored inside existing settings configuration — no SQL migration required.
                </span>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Ad Popup Settings</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ========================================== */}
        {/* PARTNER BRANDS TAB (FRONT PAGE SHOWCASE) */}
        {/* ========================================== */}
        {activeTab === 'partner-brands' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-stone-900">Partner Brands & Companies Showcase</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    Front Page Section
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  Upload logos of partner mills, brands, and FMCG companies we work with. These appear in the front page carousel/showcase.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddBrand}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Partner Brand</span>
              </button>
            </div>

            {partnerBrands.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-2xl border border-stone-200">
                <Award className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-stone-700">No partner brands uploaded yet</h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1 mb-4">
                  Add the brands, mills, or oil refineries Goyal Agencies partners with to build buyer confidence.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddBrand}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg text-xs font-bold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Upload First Brand</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {partnerBrands.map((b) => (
                  <div
                    key={b.id}
                    className={`bg-white rounded-2xl border p-5 transition-shadow shadow-xs flex flex-col justify-between ${
                      b.isActive !== false ? 'border-stone-200' : 'border-stone-200 bg-stone-50/50 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="w-16 h-16 rounded-xl border border-stone-200 bg-stone-50 p-2 flex items-center justify-center shrink-0">
                          {b.logo ? (
                            <img
                              src={b.logo}
                              alt={b.name}
                              className="max-h-full max-w-full object-contain"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <Award className="w-8 h-8 text-stone-300" />
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleBrandActive(b)}
                            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
                            title={b.isActive !== false ? 'Hide from Front Page' : 'Show on Front Page'}
                          >
                            {b.isActive !== false ? (
                              <Eye className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <EyeOff className="w-4 h-4 text-stone-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditBrand(b)}
                            className="p-1.5 text-stone-400 hover:text-amber-600 rounded-lg hover:bg-stone-100 transition-colors"
                            title="Edit Brand"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBrand(b)}
                            className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-stone-100 transition-colors"
                            title="Delete Brand"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-stone-900 text-sm">{b.name}</h4>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            b.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-200 text-stone-600'
                          }`}>
                            {b.isActive !== false ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                        {b.category && (
                          <div className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
                            {b.category}
                          </div>
                        )}
                        {b.description && (
                          <p className="text-xs text-stone-500 line-clamp-2 mt-1">
                            {b.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400">
                      <span>Order priority: #{b.order || 1}</span>
                      {b.website && (
                        <a
                          href={b.website.startsWith('http') ? b.website : `https://${b.website}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-amber-700 hover:underline flex items-center gap-1 font-medium"
                        >
                          Website <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* QR CODES TAB (DOWNLOADED WITH CATALOGUE) */}
        {/* ========================================== */}
        {activeTab === 'qr-codes' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-stone-900">Wholesale QR Codes Manager</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                    Included in Catalogue PDF
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  Upload official QR codes (Direct UPI Payment, WhatsApp Mandi Desk, GST Verification) with descriptions. All active QR codes are downloaded on the last page of the wholesale catalogue.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddQR}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Upload New QR Code</span>
              </button>
            </div>

            {/* Catalogue PDF Notice Banner */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <QrCode className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 space-y-1">
                <div className="font-bold">Automatic PDF Catalogue Inclusion:</div>
                <p className="text-amber-800">
                  Every active QR code listed below is rendered onto a dedicated final page in the downloadable PDF catalogue complete with high-resolution scan image, verified title, and your custom description.
                </p>
              </div>
            </div>

            {qrCodes.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-2xl border border-stone-200">
                <QrCode className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-stone-700">No QR codes uploaded yet</h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1 mb-4">
                  Upload a UPI payment QR, WhatsApp desk QR, or GST verification code to include in customer catalogues.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddQR}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg text-xs font-bold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Upload First QR Code</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {qrCodes.map((qr) => (
                  <div
                    key={qr.id}
                    className={`bg-white rounded-2xl border p-5 transition-shadow shadow-xs flex flex-col justify-between ${
                      qr.isActive !== false ? 'border-stone-200' : 'border-stone-200 bg-stone-50/50 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="w-24 h-24 rounded-xl border border-stone-200 bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xs">
                          {qr.image ? (
                            <img
                              src={qr.image}
                              alt={qr.title}
                              className="w-full h-full object-contain rounded"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <QrCode className="w-10 h-10 text-stone-300" />
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleQRActive(qr)}
                            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
                            title={qr.isActive !== false ? 'Deactivate (Exclude from Catalogue)' : 'Activate (Include in Catalogue)'}
                          >
                            {qr.isActive !== false ? (
                              <Eye className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <EyeOff className="w-4 h-4 text-stone-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditQR(qr)}
                            className="p-1.5 text-stone-400 hover:text-amber-600 rounded-lg hover:bg-stone-100 transition-colors"
                            title="Edit QR Code & Description"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQR(qr)}
                            className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-stone-100 transition-colors"
                            title="Delete QR Code"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-stone-900 text-sm">{qr.title}</h4>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 uppercase tracking-wider">
                            {qr.category || 'GENERAL'}
                          </span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            qr.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-200 text-stone-600'
                          }`}>
                            {qr.isActive !== false ? 'In Catalogue PDF' : 'Inactive'}
                          </span>
                        </div>

                        <p className="text-xs text-stone-600 mt-2 bg-stone-50 p-2.5 rounded-lg border border-stone-200/80 leading-relaxed">
                          {qr.description || 'No description provided'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400">
                      <span>Display Order: #{qr.order || 1}</span>
                      <span className="text-amber-700 font-medium">Rendered on PDF Page</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* 6. BUSINESS SETTINGS TAB */}
        {/* ========================================== */}
        {activeTab === 'settings' && settingsData && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs space-y-6 max-w-4xl">
            <div>
              <h2 className="text-xl font-bold text-stone-900">Wholesale Business Settings</h2>
              <p className="text-xs text-stone-500">
                Update phone numbers, WhatsApp click-to-chat digits, address, and trading details displayed on public catalogue.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Business Name
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsData.businessName}
                    onChange={(e) => setSettingsData({ ...settingsData, businessName: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Business Tagline
                  </label>
                  <input
                    type="text"
                    value={settingsData.tagline}
                    onChange={(e) => setSettingsData({ ...settingsData, tagline: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Calling Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsData.phone}
                    onChange={(e) => setSettingsData({ ...settingsData, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    WhatsApp Number (with Country Code)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+919826254321"
                    value={settingsData.whatsapp}
                    onChange={(e) => setSettingsData({ ...settingsData, whatsapp: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Business Email
                  </label>
                  <input
                    type="email"
                    required
                    value={settingsData.email}
                    onChange={(e) => setSettingsData({ ...settingsData, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    City / Town
                  </label>
                  <input
                    type="text"
                    value={settingsData.city}
                    onChange={(e) => setSettingsData({ ...settingsData, city: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    District
                  </label>
                  <input
                    type="text"
                    value={settingsData.district}
                    onChange={(e) => setSettingsData({ ...settingsData, district: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    GSTIN
                  </label>
                  <input
                    type="text"
                    value={settingsData.gstin}
                    onChange={(e) => setSettingsData({ ...settingsData, gstin: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Full Physical Address
                </label>
                <input
                  type="text"
                  value={settingsData.address}
                  onChange={(e) => setSettingsData({ ...settingsData, address: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Service Area & Regional Supply Network
                </label>
                <input
                  type="text"
                  value={settingsData.serviceArea}
                  onChange={(e) => setSettingsData({ ...settingsData, serviceArea: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Trading / Market Hours
                </label>
                <input
                  type="text"
                  value={settingsData.businessHours}
                  onChange={(e) => setSettingsData({ ...settingsData, businessHours: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  About Goyal Agencies Description
                </label>
                <textarea
                  rows={3}
                  value={settingsData.aboutUs}
                  onChange={(e) => setSettingsData({ ...settingsData, aboutUs: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden resize-none"
                />
              </div>

              <div className="pt-3 border-t border-stone-100">
                <button
                  type="submit"
                  className="px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm rounded-xl shadow-md transition-colors"
                >
                  Save Business Settings
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ========================================== */}
        {/* 6. ADMIN SECURITY TAB */}
        {/* ========================================== */}
        {activeTab === 'security' && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs space-y-6 max-w-xl">
            <div>
              <h2 className="text-xl font-bold text-stone-900">Admin Security & Credentials</h2>
              <p className="text-xs text-stone-500">
                Update your admin email or password, or set a secret code for an alternate sign-in method.
              </p>
            </div>

            {securityError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
                {securityError}
              </div>
            )}

            {securitySuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold">
                {securitySuccess}
              </div>
            )}

            <form onSubmit={handleChangeCredentials} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Current Admin Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter current password to verify"
                  value={securityForm.currentPassword}
                  onChange={(e) => setSecurityForm({ ...securityForm, currentPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div className="pt-2 border-t border-stone-100">
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Update Admin Email
                </label>
                <input
                  type="email"
                  placeholder="admin@goyalagencies.com"
                  value={securityForm.newEmail}
                  onChange={(e) => setSecurityForm({ ...securityForm, newEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  New Password (leave empty to keep current)
                </label>
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={securityForm.newPassword}
                  onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              {securityForm.newPassword && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    value={securityForm.confirmPassword}
                    onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>
              )}

              <div className="pt-2 border-t border-stone-100">
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  New Secret Code (leave empty to keep current)
                </label>
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={securityForm.newSecretCode}
                  onChange={(e) => setSecurityForm({ ...securityForm, newSecretCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              {securityForm.newSecretCode && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Confirm New Secret Code
                  </label>
                  <input
                    type="password"
                    placeholder="Confirm new secret code"
                    value={securityForm.confirmSecretCode}
                    onChange={(e) => setSecurityForm({ ...securityForm, confirmSecretCode: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>
              )}

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={securityLoading}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm rounded-xl transition-colors disabled:opacity-50"
                >
                  {securityLoading ? 'Updating Credentials...' : 'Save New Credentials'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* ========================================== */}
      {/* PRODUCT CREATE / EDIT MODAL */}
      {/* ========================================== */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-stone-200 my-6">
            <div className="bg-stone-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingProduct ? 'Edit Product' : 'Add New Wholesale Product'}
              </h3>
              <button
                onClick={() => setProductModalOpen(false)}
                className="text-stone-400 hover:text-white"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Premium Crystal Sugar (M-30 Grade)"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Brand / Manufacturer
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Uttam / Goyal Select"
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Pack Size <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 50 kg Bag / 15L Tin"
                    value={productForm.packSize}
                    onChange={(e) => setProductForm({ ...productForm, packSize: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Wholesale Price / Rate
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹3,850 / 50Kg Bag"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Min. Wholesale Order
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5 Bags / 10 Tins"
                    value={productForm.minQuantity}
                    onChange={(e) => setProductForm({ ...productForm, minQuantity: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>
              </div>

              {/* Product Image Section (Upload & URL) */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                  Product Image
                </label>
                <div className="flex items-center gap-3">
                  {productForm.image ? (
                    <img
                      src={productForm.image}
                      alt="Preview"
                      className="w-14 h-14 rounded-lg object-cover border border-stone-300 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-stone-200 flex items-center justify-center text-stone-400 shrink-0">
                      <Package className="w-6 h-6" />
                    </div>
                  )}

                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 rounded-lg text-xs font-semibold cursor-pointer shadow-2xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{imageUploading ? 'Uploading...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="url"
                      placeholder="Or paste image URL (e.g. https://...)"
                      value={productForm.image}
                      onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                      className="w-full px-2.5 py-1 text-xs border border-stone-300 rounded bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Product Description & Specifications
                </label>
                <textarea
                  rows={2}
                  placeholder="Grain grade, moisture, purity, packing specs..."
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Availability Status
                  </label>
                  <select
                    value={productForm.availability}
                    onChange={(e) =>
                      setProductForm({ ...productForm, availability: e.target.value as ProductAvailability })
                    }
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  >
                    <option value="IN_STOCK">In Stock</option>
                    <option value="LOW_STOCK">Limited Stock</option>
                    <option value="BULK_ORDER_ONLY">Bulk Order / Advance Booking Only</option>
                    <option value="OUT_OF_STOCK">Out of Stock</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Sugar, Wholesale, M-30"
                    value={productForm.tags}
                    onChange={(e) => setProductForm({ ...productForm, tags: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-6 pt-2 border-t border-stone-100 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })}
                    className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                  />
                  <span>Mark as Featured Product</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.whatsappEnabled}
                    onChange={(e) => setProductForm({ ...productForm, whatsappEnabled: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span>Enable WhatsApp Enquiry Button</span>
                </label>
              </div>

              {/* Per-Product Offer Tag & Details */}
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-stone-900">
                    <input
                      type="checkbox"
                      checked={productForm.offerEnabled}
                      onChange={(e) => setProductForm({ ...productForm, offerEnabled: e.target.checked })}
                      className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                    />
                    <Tag className="w-3.5 h-3.5 text-amber-600" />
                    <span>Enable &quot;OFFER&quot; Tag on Product Card</span>
                  </label>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      productForm.offerEnabled
                        ? 'bg-amber-600 text-white'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {productForm.offerEnabled ? 'ON' : 'OFF'}
                  </span>
                </div>

                {productForm.offerEnabled && (
                  <div className="space-y-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                        Offer Tag Label (shown on card)
                      </label>
                      <input
                        type="text"
                        placeholder="OFFER (or e.g. 5% OFF, SPECIAL OFFER)"
                        value={productForm.offerTitle}
                        onChange={(e) => setProductForm({ ...productForm, offerTitle: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white outline-hidden focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                        Running Offer Details (shown when user clicks item or Offer tag)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="e.g. Flat ₹50/bag discount on orders of 20+ bags this week, or Free Gohad mandi transport on 10+ tins."
                        value={productForm.offerDetails}
                        onChange={(e) => setProductForm({ ...productForm, offerDetails: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white outline-hidden resize-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 flex gap-2 justify-end border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold"
                >
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* CATEGORY CREATE / EDIT MODAL */}
      {/* ========================================== */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-stone-200 my-6">
            <div className="bg-stone-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h3>
              <button
                onClick={() => setCategoryModalOpen(false)}
                className="text-stone-400 hover:text-white"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Category Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Edible Oils & Ghee"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Display Order Number
                </label>
                <input
                  type="number"
                  value={categoryForm.order}
                  onChange={(e) => setCategoryForm({ ...categoryForm, order: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief description for public catalogue"
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg outline-hidden resize-none"
                />
              </div>

              <div className="pt-3 flex gap-2 justify-end border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold"
                >
                  {editingCategory ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* PARTNER BRAND ADD / EDIT MODAL */}
      {/* ========================================== */}
      {brandModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Award className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-base text-stone-900">
                  {editingBrand ? 'Edit Partner Brand' : 'Add New Partner Brand'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBrandModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold p-1 rounded-lg hover:bg-stone-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBrand} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Brand / Company Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fortune (Adani Wilmar)"
                  value={brandForm.name}
                  onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Brand Category / Type
                </label>
                <input
                  type="text"
                  placeholder="e.g. Edible Oils & FMCG, Sugar Mills, Pulses"
                  value={brandForm.category}
                  onChange={(e) => setBrandForm({ ...brandForm, category: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Brand Logo * (Upload Image or Paste URL)
                </label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg border border-stone-300 text-xs font-semibold">
                    <Upload className="w-4 h-4 text-amber-600" />
                    <span>{brandImageUploading ? 'Uploading...' : 'Upload Logo File'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBrandLogoUpload}
                      disabled={brandImageUploading}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-stone-400">or URL:</span>
                  <input
                    type="text"
                    placeholder="https://... or /assets/brands/logo.png"
                    value={brandForm.logo}
                    onChange={(e) => setBrandForm({ ...brandForm, logo: e.target.value })}
                    className="flex-1 px-3 py-2 text-xs border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {brandForm.logo && (
                  <div className="mt-2 p-2 bg-stone-50 border border-stone-200 rounded-lg flex items-center gap-3">
                    <div className="w-12 h-12 bg-white rounded border border-stone-200 p-1 flex items-center justify-center">
                      <img
                        src={brandForm.logo}
                        alt="Logo preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <span className="text-xs text-stone-600">Logo preview ready for front page</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Description / Partnership Note
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Authorized mandi distributor for premium refined and mustard cooking oils."
                  value={brandForm.description}
                  onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Website (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="https://adaniwilmar.com"
                    value={brandForm.website}
                    onChange={(e) => setBrandForm({ ...brandForm, website: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Display Priority Order
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={brandForm.order}
                    onChange={(e) => setBrandForm({ ...brandForm, order: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="brand-active-toggle"
                  checked={brandForm.isActive}
                  onChange={(e) => setBrandForm({ ...brandForm, isActive: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded border-stone-300 focus:ring-amber-500"
                />
                <label htmlFor="brand-active-toggle" className="text-xs font-medium text-stone-700">
                  Show this brand on the front page showcase
                </label>
              </div>

              <div className="pt-3 flex gap-2 justify-end border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setBrandModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold"
                >
                  {editingBrand ? 'Save Changes' : 'Add Brand to Showcase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* CUSTOM QR CODE ADD / EDIT MODAL */}
      {/* ========================================== */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
                  <QrCode className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-base text-stone-900">
                  {editingQR ? 'Edit Wholesale QR Code' : 'Upload Wholesale QR Code'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold p-1 rounded-lg hover:bg-stone-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveQR} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  QR Code Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Goyal Agencies Official UPI Payment"
                  value={qrForm.title}
                  onChange={(e) => setQrForm({ ...qrForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Category Type
                  </label>
                  <select
                    value={qrForm.category}
                    onChange={(e) => setQrForm({ ...qrForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500 bg-white"
                  >
                    <option value="PAYMENT">Direct UPI Payment</option>
                    <option value="WHATSAPP">WhatsApp Support / Rates</option>
                    <option value="GST">GST Verification</option>
                    <option value="OTHER">Other / Document Verification</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Display Priority Order
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={qrForm.order}
                    onChange={(e) => setQrForm({ ...qrForm, order: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  Description * (Downloaded with QR in Catalogue PDF)
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Scan using PhonePe / GooglePay / Paytm to transfer wholesale advance directly to Goyal Agencies Current Account."
                  value={qrForm.description}
                  onChange={(e) => setQrForm({ ...qrForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500 resize-none"
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  This description will be formatted directly underneath the QR code on the final page of customer catalogues.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                  QR Code Image * (Upload PNG/JPG or Paste URL)
                </label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg border border-stone-300 text-xs font-semibold">
                    <Upload className="w-4 h-4 text-amber-600" />
                    <span>{qrImageUploading ? 'Uploading...' : 'Upload QR Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQRImageUpload}
                      disabled={qrImageUploading}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-stone-400">or URL:</span>
                  <input
                    type="text"
                    placeholder="https://... or /assets/qr/code.png"
                    value={qrForm.image}
                    onChange={(e) => setQrForm({ ...qrForm, image: e.target.value })}
                    className="flex-1 px-3 py-2 text-xs border border-stone-300 rounded-lg outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {qrForm.image && (
                  <div className="mt-2 p-3 bg-stone-50 border border-stone-200 rounded-lg flex items-center gap-4">
                    <div className="w-16 h-16 bg-white rounded border border-stone-200 p-1 flex items-center justify-center">
                      <img
                        src={qrForm.image}
                        alt="QR preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="text-xs text-stone-600">
                      <div className="font-bold text-stone-800">QR Code Loaded</div>
                      <div className="text-[11px] text-stone-500">Will be included in high resolution on the final PDF page.</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="qr-active-toggle"
                  checked={qrForm.isActive}
                  onChange={(e) => setQrForm({ ...qrForm, isActive: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded border-stone-300 focus:ring-amber-500"
                />
                <label htmlFor="qr-active-toggle" className="text-xs font-medium text-stone-700">
                  Include this QR code and description on the last page of PDF catalogues
                </label>
              </div>

              <div className="pt-3 flex gap-2 justify-end border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setQrModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold"
                >
                  {editingQR ? 'Save QR Code' : 'Add to Catalogue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Catalogue Preview Modal */}
      <DownloadCatalogueModal
        isOpen={previewCatalogueOpen}
        onClose={() => setPreviewCatalogueOpen(false)}
      />

      {/* Live Ad Popup Preview Modal (Admin Test) */}
      <AdPopupModal
        previewConfig={{
          isOpen: adPopupPreviewOpen,
          imageUrl: currentAdPopupConfig.imageUrl || '',
          altText: currentAdPopupConfig.altText || 'Advertisement Popup Preview',
          headerText: currentAdPopupConfig.headerText || '',
          headerSubtext: currentAdPopupConfig.headerSubtext || '',
          onClose: () => setAdPopupPreviewOpen(false)
        }}
      />
    </div>
  );
};
