import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  db,
  verifyPassword,
  hashPassword,
  Product,
  Category,
  BusinessSettings,
  Enquiry
} from './server/db.js';
import {
  requireAdminAuth,
  createSessionToken,
  destroySession,
  verifySessionToken,
  checkLoginRateLimit,
  recordFailedLogin,
  resetLoginAttempts,
  getClientIp,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_MS
} from './server/auth.js';
import { sendEnquiryEmailNotification } from './server/email.js';
import { uploadToSupabaseStorage } from './server/supabase.js';

const PORT = 3000;
const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use((req: Request, res: Response, next) => {
  if (req.is('application/json') && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
    res.status(400).json({ error: 'Request body must be a JSON object' });
    return;
  }
  next();
});

// Serve static uploads
const uploadsPath = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));

// Configure multer for product image uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsPath);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const uniqueName = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|avif|svg/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    const mime = file.mimetype.toLowerCase();
    if (allowedTypes.test(ext) || allowedTypes.test(mime)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG, WEBP) are allowed'));
    }
  }
});

// ==========================================
// 1. PUBLIC API ROUTES
// ==========================================

// GET /api/settings - Public business info
app.get('/api/settings', (_req: Request, res: Response) => {
  try {
    const settings = db.getSettings();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch business settings' });
  }
});

// GET /api/qr-codes - Public active wholesale QR codes for payment, WhatsApp, and catalogue download
app.get('/api/qr-codes', (_req: Request, res: Response) => {
  try {
    const list = db.getQRCodes(true);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch QR codes' });
  }
});

// GET /api/partner-brands - Public active partner brands and mills we work with
app.get('/api/partner-brands', (_req: Request, res: Response) => {
  try {
    const list = db.getPartnerBrands(true);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch partner brands' });
  }
});

// GET /api/categories - Public categories with active product counts
app.get('/api/categories', (_req: Request, res: Response) => {
  try {
    const categories = db.getCategories();
    const products = db.getProducts();

    const categoriesWithCount = categories.map(cat => ({
      ...cat,
      productCount: products.filter(p => p.categoryId === cat.id).length
    }));

    res.json(categoriesWithCount);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET /api/catalogue/category-wise - Public categorized catalogue for download & print
app.get('/api/catalogue/category-wise', (_req: Request, res: Response) => {
  try {
    const settings = db.getSettings();
    const categories = db.getCategories();
    const allProducts = db.getProducts();

    const categorizedData = categories.map((cat, idx) => {
      const catProducts = allProducts.filter(p => p.categoryId === cat.id);
      return {
        categoryIndex: idx + 1,
        categoryId: cat.id,
        categoryName: cat.name,
        categoryDescription: cat.description,
        totalProducts: catProducts.length,
        products: catProducts
      };
    });

    res.json({
      settings,
      totalCategories: categories.length,
      totalProducts: allProducts.length,
      generatedAt: new Date().toISOString(),
      catalogue: categorizedData
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate category-wise catalogue' });
  }
});

// GET /api/catalogue/download-csv - Downloadable CSV format structured by categories respecting catalogueExportConfig
app.get('/api/catalogue/download-csv', (_req: Request, res: Response) => {
  try {
    const settings = db.getSettings();
    const categories = db.getCategories();
    const allProducts = db.getProducts();

    const config = settings.catalogueExportConfig || {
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

    const escapeCsv = (str: string | undefined | null) => {
      const raw = str == null ? '' : String(str);
      const formulaSafe = /^[\t\r ]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
      const clean = formulaSafe.replace(/"/g, '""');
      return `"${clean}"`;
    };

    const headerTitle = config.customHeaderTitle || 'WHOLESALE PRODUCT CATALOGUE';
    let csvContent = '\uFEFF'; // UTF-8 BOM for Microsoft Excel compatibility
    csvContent += `${escapeCsv(settings.businessName)} - ${escapeCsv(headerTitle)}\n`;
    csvContent += `Location: ${escapeCsv(settings.city + ', ' + settings.district + ' (' + settings.state + ')')}, Wholesale Desk: ${escapeCsv(settings.phone)}, WhatsApp: ${escapeCsv(settings.whatsapp)}\n`;
    csvContent += `GSTIN: ${escapeCsv(settings.gstin)}, Generated Date: ${escapeCsv(new Date().toLocaleDateString('en-IN'))}\n\n`;

    // Dynamic headers based on admin export settings
    const colHeaders: string[] = ['S.No.', 'Product Name'];
    if (config.showImage) colHeaders.push('Product Image URL');
    if (config.showBrand) colHeaders.push('Brand / Mill');
    if (config.showQuantity) colHeaders.push('Pack Size / Quantity');
    if (config.showPrice) colHeaders.push('Wholesale Price / Rate');
    if (config.showMinOrder) colHeaders.push('Min Wholesale Order');
    if (config.showAvailability) colHeaders.push('Stock Availability');
    if (config.showDescription) colHeaders.push('Product Specification');

    categories.forEach((cat, index) => {
      const catProducts = allProducts.filter(p => p.categoryId === cat.id);
      csvContent += `${escapeCsv(`CATEGORY ${index + 1}: ${cat.name.toUpperCase()} (${cat.description || 'Wholesale Commodity'})`)}\n`;
      csvContent += colHeaders.join(',') + '\n';

      if (catProducts.length === 0) {
        csvContent += `-,No products listed currently under this category` + (colHeaders.length > 2 ? ','.repeat(colHeaders.length - 2) : '') + '\n';
      } else {
        catProducts.forEach((p, pIdx) => {
          const availText = p.availability === 'IN_STOCK' ? 'IN STOCK' : p.availability === 'BULK_ORDER_ONLY' ? 'BULK ORDER ONLY' : p.availability === 'LOW_STOCK' ? 'LOW STOCK' : 'OUT OF STOCK';
          const rowData: string[] = [
            String(pIdx + 1),
            escapeCsv(p.name)
          ];
          if (config.showImage) rowData.push(escapeCsv(p.image));
          if (config.showBrand) rowData.push(escapeCsv(p.brand || 'Wholesale'));
          if (config.showQuantity) rowData.push(escapeCsv(p.packSize));
          if (config.showPrice) rowData.push(escapeCsv(p.price || 'Rate on Booking'));
          if (config.showMinOrder) rowData.push(escapeCsv(p.minQuantity || 'Standard Wholesale Pack'));
          if (config.showAvailability) rowData.push(escapeCsv(availText));
          if (config.showDescription) rowData.push(escapeCsv(p.description));

          csvContent += rowData.join(',') + '\n';
        });
      }
      csvContent += '\n';
    });

    if (config.priceNote) {
      csvContent += `Wholesale Rate Notice: ${escapeCsv(config.priceNote)}\n`;
    }
    csvContent += `Wholesale Order Policy: ${escapeCsv(settings.minOrderPolicy)}\n`;
    csvContent += `Dispatch Information: ${escapeCsv(settings.dispatchInfo)}\n`;
    csvContent += `For Daily Rates & Fast Dispatch, Contact: ${escapeCsv(settings.phone)} or WhatsApp: ${escapeCsv(settings.whatsapp)}\n`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Goyal_Agencies_Wholesale_Catalogue.csv"');
    res.send(csvContent);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate CSV catalogue' });
  }
});

// GET /api/products - Public product catalogue with search, filter, and sorting
app.get('/api/products', (req: Request, res: Response) => {
  try {
    const { category, search, availability, featured, sort } = req.query;
    let products = db.getProducts();

    // Category filter
    if (category && typeof category === 'string' && category !== 'ALL') {
      products = products.filter(p => p.categoryId === category);
    }

    // Search filter
    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      products = products.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.packSize || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.tags && p.tags.some(t => (t || '').toLowerCase().includes(q)))
      );
    }

    // Availability filter
    if (availability && typeof availability === 'string' && availability !== 'ALL') {
      products = products.filter(p => p.availability === availability);
    }

    // Featured filter
    if (featured === 'true') {
      products = products.filter(p => p.isFeatured);
    }

    // Sorting
    if (sort === 'name-asc') {
      products.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'name-desc') {
      products.sort((a, b) => b.name.localeCompare(a.name));
    } else if (sort === 'oldest') {
      products.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      // Default: newest first, featured prioritized
      products.sort((a, b) => {
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/:id - Single product detail
app.get('/api/products/:id', (req: Request, res: Response) => {
  try {
    const product = db.getProductById(req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const category = db.getCategoryById(product.categoryId);
    res.json({ ...product, categoryName: category ? category.name : 'General' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// POST /api/enquiries - Customer wholesale enquiry submission
app.post('/api/enquiries', async (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Enquiry details are required' });
      return;
    }

    const { customerName, businessName, mobileNumber, cityArea, productInterest, requiredQuantity, message } = req.body;

    const optionalFields = [businessName, cityArea, productInterest, requiredQuantity, message];
    if (optionalFields.some(value => value !== undefined && value !== null && typeof value !== 'string')) {
      res.status(400).json({ error: 'Optional enquiry fields must be text' });
      return;
    }

    if (typeof customerName !== 'string' || !customerName.trim()) {
      res.status(400).json({ error: 'Customer name is required' });
      return;
    }

    const trimmedMobileNumber = typeof mobileNumber === 'string' ? mobileNumber.trim() : '';
    const mobileDigitCount = trimmedMobileNumber.replace(/\D/g, '').length;
    if (!/^\+?[\d\s()-]+$/.test(trimmedMobileNumber) || mobileDigitCount < 10 || mobileDigitCount > 15) {
      res.status(400).json({ error: 'Valid mobile number is required' });
      return;
    }

    const newEnquiry = await db.createEnquiry({
      customerName,
      businessName: businessName || '',
      mobileNumber: trimmedMobileNumber,
      cityArea: cityArea || '',
      productInterest: productInterest || 'General Wholesale Catalogue Enquiry',
      requiredQuantity: requiredQuantity || '',
      message: message || ''
    });

    // Asynchronously dispatch notification if configured
    sendEnquiryEmailNotification(newEnquiry).catch(e => console.error('Enquiry email error:', e));

    res.status(201).json({
      success: true,
      message: 'Wholesale enquiry submitted successfully. Our team at Goyal Agencies will contact you shortly.',
      enquiryId: newEnquiry.id
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit enquiry. Please call or WhatsApp us directly.' });
  }
});

// ==========================================
// 2. ADMIN AUTHENTICATION ROUTES
// ==========================================

// POST /api/admin/auth/login
app.post('/api/admin/auth/login', (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const rateLimit = checkLoginRateLimit(ip);

  if (!rateLimit.allowed) {
    res.status(429).json({
      error: 'TooManyAttempts',
      message: `Too many failed login attempts. Please try again after ${rateLimit.retryAfterSeconds} seconds.`
    });
    return;
  }

  const { email, password, secretCode } = req.body;
  const useSecretCode = typeof secretCode === 'string' && secretCode.trim().length > 0;

  if (!useSecretCode && (!email || !password)) {
    res.status(400).json({ error: 'Email and password or a secret code are required' });
    return;
  }

  const admin = db.getAdminUser();

  const isEmailMatch = !useSecretCode && email.trim().toLowerCase() === admin.email.toLowerCase();
  const isPassMatch = isEmailMatch && verifyPassword(password, admin.passwordHash, admin.salt);
  const isSecretCodeMatch = useSecretCode
    && Boolean(admin.secretCodeHash && admin.secretCodeSalt)
    && verifyPassword(secretCode.trim(), admin.secretCodeHash!, admin.secretCodeSalt!);

  if (!(isEmailMatch && isPassMatch) && !isSecretCodeMatch) {
    recordFailedLogin(ip);
    res.status(401).json({
      error: 'InvalidCredentials',
      message: 'Invalid admin credentials or secret code. Access is restricted to authorized personnel only.'
    });
    return;
  }

  // Successful login
  resetLoginAttempts(ip);
  const token = createSessionToken(admin.email);

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE_MS,
    path: '/'
  });

  res.json({
    success: true,
    message: 'Admin authenticated successfully',
    email: admin.email,
    token // also provide token in response for optional client authorization header usage
  });
});

// POST /api/admin/auth/logout
app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME] || req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    const { sessionId } = verifySessionToken(token);
    if (sessionId) {
      destroySession(sessionId);
    }
  }

  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });

  res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/admin/auth/me - Verify session
app.get('/api/admin/auth/me', requireAdminAuth, (req: Request, res: Response) => {
  const adminInfo = (req as any).adminUser;
  res.json({
    authenticated: true,
    email: adminInfo.email
  });
});

// POST /api/admin/auth/change-credentials
app.post('/api/admin/auth/change-credentials', requireAdminAuth, async (req: Request, res: Response) => {
  const { currentPassword, newEmail, newPassword, newSecretCode } = req.body;
  const admin = db.getAdminUser();

  if (!currentPassword) {
    res.status(400).json({ error: 'Current password is required to update credentials' });
    return;
  }

  if (!verifyPassword(currentPassword, admin.passwordHash, admin.salt)) {
    res.status(401).json({ error: 'Incorrect current password' });
    return;
  }

  if (newPassword && newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters long' });
    return;
  }

  if (newSecretCode && newSecretCode.trim().length < 6) {
    res.status(400).json({ error: 'Secret code must be at least 6 characters long' });
    return;
  }

  try {
    const result = await db.updateAdminCredentials(newEmail || admin.email, newPassword, newSecretCode);
    res.json({
      success: true,
      message: 'Admin credentials updated successfully',
      email: result.email
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save admin credentials'
    });
  }
});

// ==========================================
// 3. ADMIN PROTECTED DATA & MANAGEMENT ROUTES
// ==========================================

// GET /api/admin/dashboard-stats
app.get('/api/admin/dashboard-stats', requireAdminAuth, async (_req: Request, res: Response) => {
  try {
    const products = db.getProducts();
    const categories = db.getCategories();
    const enquiries = db.getEnquiries();
    const databaseStatus = await db.getDatabaseStatus();

    const inStockCount = products.filter(p => p.availability === 'IN_STOCK').length;
    const featuredCount = products.filter(p => p.isFeatured).length;
    const newEnquiriesCount = enquiries.filter(e => e.status === 'NEW').length;

    res.json({
      totalProducts: products.length,
      inStockProducts: inStockCount,
      outOfStockProducts: products.filter(p => p.availability === 'OUT_OF_STOCK').length,
      featuredProducts: featuredCount,
      totalCategories: categories.length,
      totalEnquiries: enquiries.length,
      newEnquiries: newEnquiriesCount,
      recentEnquiries: enquiries.slice(0, 5),
      databaseStatus
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load dashboard statistics' });
  }
});

// POST /api/admin/upload - Upload product, QR, or brand image (Supabase Storage + local fallback)
app.post('/api/admin/upload', requireAdminAuth, upload.single('image'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No image file uploaded' });
      return;
    }

    let publicUrl = `/uploads/${req.file.filename}`;
    try {
      const buffer = fs.readFileSync(req.file.path);
      const supabaseUrl = await uploadToSupabaseStorage(
        buffer,
        req.file.filename,
        req.file.mimetype || 'image/jpeg'
      );
      if (supabaseUrl) {
        publicUrl = supabaseUrl;
      }
    } catch (storageErr) {
      console.warn('Supabase Storage upload skipped, using local upload:', storageErr);
    }

    res.json({
      success: true,
      url: publicUrl,
      filename: req.file.filename
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'File upload failed' });
  }
});

// --- Product CRUD ---
app.post('/api/admin/products', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const {
      name,
      brand,
      categoryId,
      packSize,
      price,
      description,
      image,
      availability,
      isFeatured,
      whatsappEnabled,
      minQuantity,
      tags,
      offerEnabled,
      offerTitle,
      offerDetails
    } = req.body;

    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Product name is required' });
      return;
    }
    if (!categoryId) {
      res.status(400).json({ error: 'Category is required' });
      return;
    }
    if (!packSize || !packSize.trim()) {
      res.status(400).json({ error: 'Pack size is required (e.g. 50 kg Bag, 15L Tin)' });
      return;
    }

    const created = await db.createProduct({
      name,
      brand: brand || 'Wholesale',
      categoryId,
      packSize,
      price: price || '',
      description: description || '',
      image: image || '',
      availability: availability || 'IN_STOCK',
      isFeatured: Boolean(isFeatured),
      whatsappEnabled: whatsappEnabled !== undefined ? Boolean(whatsappEnabled) : true,
      minQuantity: minQuantity || '',
      tags: Array.isArray(tags) ? tags : [],
      offerEnabled: Boolean(offerEnabled),
      offerTitle: typeof offerTitle === 'string' ? offerTitle : '',
      offerDetails: typeof offerDetails === 'string' ? offerDetails : ''
    });

    res.status(201).json({ success: true, product: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create product' });
  }
});

app.put('/api/admin/products/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.updateProduct(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ success: true, product: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

app.delete('/api/admin/products/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.deleteProduct(req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// --- Category CRUD ---
app.post('/api/admin/categories', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { name, description, order, iconName } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Category name is required' });
      return;
    }
    const created = await db.createCategory({ name, description, order, iconName });
    res.status(201).json({ success: true, category: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create category' });
  }
});

app.put('/api/admin/categories/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.updateCategory(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    res.json({ success: true, category: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update category' });
  }
});

app.delete('/api/admin/categories/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const result = await db.deleteCategory(req.params.id);
    if (!result.success) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    res.json({
      success: true,
      message: 'Category deleted successfully',
      affectedProductsCount: result.affectedProductsCount
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// --- Enquiries Management ---
app.get('/api/admin/enquiries', requireAdminAuth, (_req: Request, res: Response) => {
  try {
    const enquiries = db.getEnquiries();
    res.json(enquiries);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch enquiries' });
  }
});

app.patch('/api/admin/enquiries/:id/status', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { status, notes } = req.body;
    const updated = await db.updateEnquiryStatus(req.params.id, status, notes);
    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found' });
      return;
    }
    res.json({ success: true, enquiry: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update enquiry' });
  }
});

app.delete('/api/admin/enquiries/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.deleteEnquiry(req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Enquiry not found' });
      return;
    }
    res.json({ success: true, message: 'Enquiry deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete enquiry' });
  }
});

// --- Settings Management ---
app.put('/api/admin/settings', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.updateSettings(req.body);
    res.json({ success: true, settings: updated, message: 'Business settings updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update business settings' });
  }
});

// --- QR Codes Management Routes ---
app.get('/api/admin/qr-codes', requireAdminAuth, (_req: Request, res: Response) => {
  try {
    const list = db.getQRCodes(false);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch QR codes' });
  }
});

app.post('/api/admin/qr-codes', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { title, description, image, category, order, isActive } = req.body;
    if (!title || !title.trim()) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }
    if (!image || !image.trim()) {
      res.status(400).json({ error: 'QR Code image is required' });
      return;
    }
    const created = await db.createQRCode({
      title,
      description: description || '',
      image,
      category: category || 'PAYMENT',
      order: Number(order) || 1,
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });
    res.json({ success: true, qrCode: created, message: 'QR Code created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create QR code' });
  }
});

app.put('/api/admin/qr-codes/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.updateQRCode(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'QR Code not found' });
      return;
    }
    res.json({ success: true, qrCode: updated, message: 'QR Code updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to update QR code' });
  }
});

app.delete('/api/admin/qr-codes/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.deleteQRCode(req.params.id);
    if (!success) {
      res.status(404).json({ error: 'QR Code not found' });
      return;
    }
    res.json({ success: true, message: 'QR Code deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to delete QR code' });
  }
});

// --- Partner Brands & Companies Management Routes ---
app.get('/api/admin/partner-brands', requireAdminAuth, (_req: Request, res: Response) => {
  try {
    const list = db.getPartnerBrands(false);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch partner brands' });
  }
});

app.post('/api/admin/partner-brands', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const { name, logo, description, website, category, order, isActive } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Brand/Company name is required' });
      return;
    }
    if (!logo || !logo.trim()) {
      res.status(400).json({ error: 'Brand logo is required' });
      return;
    }
    const created = await db.createPartnerBrand({
      name,
      logo,
      description: description || '',
      website: website || '',
      category: category || 'Wholesale Partner',
      order: Number(order) || 1,
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });
    res.json({ success: true, brand: created, message: 'Partner brand created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create partner brand' });
  }
});

app.put('/api/admin/partner-brands/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const updated = await db.updatePartnerBrand(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Partner brand not found' });
      return;
    }
    res.json({ success: true, brand: updated, message: 'Partner brand updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to update partner brand' });
  }
});

app.delete('/api/admin/partner-brands/:id', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.deletePartnerBrand(req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Partner brand not found' });
      return;
    }
    res.json({ success: true, message: 'Partner brand deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to delete partner brand' });
  }
});

// --- Updated SQL Schema Viewer for Admin Panel ---
app.get('/api/admin/sql-schema', requireAdminAuth, (_req: Request, res: Response) => {
  const migrationSql = `-- Run this in Supabase Dashboard -> SQL Editor to enable Product Offer and secret-code login columns:
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS offer_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS offer_title TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS offer_details TEXT DEFAULT '';

ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS secret_code_hash TEXT,
  ADD COLUMN IF NOT EXISTS secret_code_salt TEXT;`;

  try {
    const schemaPath = path.join(process.cwd(), 'supabase', 'schema.sql');
    const fullSchemaSql = fs.existsSync(schemaPath)
      ? fs.readFileSync(schemaPath, 'utf-8')
      : migrationSql;
    res.json({ migrationSql, fullSchemaSql });
  } catch {
    res.json({ migrationSql, fullSchemaSql: migrationSql });
  }
});

// ==========================================
// 4. SEO: ROBOTS.TXT & SITEMAP.XML
// ==========================================
app.get('/robots.txt', (_req: Request, res: Response) => {
  const robots = `User-agent: *
Disallow: /admin
Disallow: /api/admin
Disallow: /uploads/temp
Allow: /
Allow: /products
Allow: /contact

Sitemap: ${process.env.APP_URL || 'https://goyalagencies.com'}/sitemap.xml
`;
  res.type('text/plain').send(robots);
});

app.get('/sitemap.xml', (_req: Request, res: Response) => {
  const baseUrl = process.env.APP_URL || 'https://goyalagencies.com';
  const products = db.getProducts();
  const categories = db.getCategories();
  const now = new Date().toISOString().split('T')[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/products</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${baseUrl}/contact</loc>
    <lastmod>${now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`;

  products.forEach(p => {
    xml += `
  <url>
    <loc>${baseUrl}/products?id=${p.id}</loc>
    <lastmod>${p.updatedAt ? p.updatedAt.split('T')[0] : now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
  });

  xml += `\n</urlset>`;
  res.type('application/xml').send(xml);
});

// ==========================================
// 5. VITE INTEGRATION / PRODUCTION SPA SERVING
// ==========================================
async function startServer() {
  await db.initFromSupabase();

  const server = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server,
        },
        allowedHosts: true,
        watch: {
          ignored: ['**/data/**', '**/public/uploads/**', '**/supabase/**', '**/.env*'],
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(` Goyal Agencies Wholesale Catalogue Server Running `);
    console.log(` Port: ${PORT} | Host: 0.0.0.0 `);
    console.log(` Mode: ${process.env.NODE_ENV || 'development'} `);
    console.log(`=======================================================`);
  });
}

startServer();
