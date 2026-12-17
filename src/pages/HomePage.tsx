import React, { useState, useEffect } from 'react';
import {
  Package,
  MessageSquare,
  Phone,
  Truck,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Send,
  FileText,
  BadgeCheck,
  Download
} from 'lucide-react';
import { Product, PartnerBrand } from '../types';
import { api } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { EnquiryModal } from '../components/EnquiryModal';
import { isValidMobileNumber } from '../utils/validation';

interface HomePageProps {
  onNavigate: (route: string) => void;
  onOpenDownloadCatalogue?: (categoryId?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenDownloadCatalogue }) => {
  const { settings, generateWhatsAppUrl } = useSettings();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [partnerBrands, setPartnerBrands] = useState<PartnerBrand[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Enquiry Form State on Homepage
  const [quickName, setQuickName] = useState('');
  const [quickShop, setQuickShop] = useState('');
  const [quickMobile, setQuickMobile] = useState('');
  const [quickArea, setQuickArea] = useState('Gohad to Malanpur Route');
  const [quickReq, setQuickReq] = useState('');
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickSuccess, setQuickSuccess] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [highlightOffer, setHighlightOffer] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState<Product | null>(null);

  const cleanPhoneTel = (settings.phone || '+916266157385').replace(/\s+/g, '');

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        setLoading(true);
        const [featuredData, brandsData] = await Promise.all([
          api.getProducts({ featured: true }).catch(() => []),
          api.getPartnerBrands().catch(() => [])
        ]);
        setFeaturedProducts(featuredData.slice(0, 6));
        setPartnerBrands(brandsData);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  const handleOpenEnquiry = (prod?: Product) => {
    setEnquiryProduct(prod || null);
    setEnquiryModalOpen(true);
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError(null);
    if (!quickName.trim() || !isValidMobileNumber(quickMobile)) {
      setQuickError('Please enter your name and a valid mobile number.');
      return;
    }

    try {
      setQuickSubmitting(true);
      await api.submitEnquiry({
        customerName: quickName.trim(),
        businessName: quickShop.trim(),
        mobileNumber: quickMobile.trim(),
        cityArea: quickArea,
        productInterest: 'Wholesale Commodities (Homepage Quick Quote)',
        requiredQuantity: '',
        message: quickReq.trim()
      });
      setQuickSuccess(true);
      setQuickName('');
      setQuickShop('');
      setQuickMobile('');
      setQuickReq('');
    } catch (err: any) {
      setQuickError(err.message || 'Failed to submit enquiry');
    } finally {
      setQuickSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-100 min-h-screen text-slate-800">
      {/* High Density Authentic Hero Banner */}
      <section className="bg-slate-900 text-white py-8 sm:py-12 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-widest text-indigo-400 uppercase bg-slate-800 px-2.5 py-1 rounded border border-slate-700/60">
                <BadgeCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span>Authorised Wholesale Distribution &bull; {settings.city}, Dist. {settings.district} (M.P.)</span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
                Bulk Wholesale Commodities & <span className="text-indigo-400">Direct Sourcing Supply</span>
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                Trusted primary wholesale supplier for retails, caterers, sweet makers, hotels & traders across Gohad, Malanpur to Mehgaon. Authentic and Trusted FMCG Products.
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  id="hero-browse-catalogue-btn"
                  onClick={() => onNavigate('/products')}
                  className="bg-indigo-700 hover:bg-indigo-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-md flex items-center gap-2 transition-colors shadow-xs"
                >
                  <Package className="w-4 h-4" />
                  <span>Wholesale Catalogue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {onOpenDownloadCatalogue && (
                  <button
                    id="hero-download-catalogue-btn"
                    onClick={() => onOpenDownloadCatalogue()}
                    className="bg-slate-800 hover:bg-slate-700 text-indigo-300 hover:text-white border border-indigo-500/40 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-md flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-indigo-400" />
                    <span>Download Catalogue</span>
                  </button>
                )}

                <a
                  id="hero-whatsapp-btn"
                  href={generateWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-md flex items-center gap-2 transition-colors shadow-xs"
                >
                  <MessageSquare className="w-4 h-4 fill-current" />
                  <span>WhatsApp Enquiry </span>
                </a>

                <a
                  id="hero-call-btn"
                  href={`tel:${cleanPhoneTel}`}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-md border border-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{settings.phone}</span>
                </a>
              </div>

              {/* Trust Tagline Pill */}
              <div className="pt-1 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  Verified GST Invoices
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  100% Genuine Products
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  Direct Brand Sourcing
                </span>
              </div>
            </div>

            {/* Quick Trust & Reliability Metrics (High Density) */}
            <div className="grid grid-cols-2 gap-3 lg:w-72 shrink-0">
              <div className="bg-slate-800/95 border border-slate-700 p-3 rounded-lg">
                <div className="text-indigo-400 text-lg font-black leading-none">100%</div>
                <div className="text-[11px] font-bold text-slate-200 mt-1">Genuine Product</div>
                <div className="text-[10px] text-slate-400">Certified Brand packing</div>
              </div>
              <div className="bg-slate-800/95 border border-slate-700 p-3 rounded-lg">
                <div className="text-green-400 text-lg font-black leading-none">Wholesale</div>
                <div className="text-[11px] font-bold text-slate-200 mt-1">Daily Rates</div>
                <div className="text-[10px] text-slate-400">Competitive Prices</div>
              </div>
              <div className="bg-slate-800/95 border border-slate-700 p-3 rounded-lg">
                <div className="text-indigo-400 text-lg font-black leading-none">Fast</div>
                <div className="text-[11px] font-bold text-slate-200 mt-1">Fast Dispatch</div>
                <div className="text-[10px] text-slate-400">Malanpur, Gohad & Mahgaon</div>
              </div>
              <div className="bg-slate-800/95 border border-slate-700 p-3 rounded-lg">
                <div className="text-green-400 text-lg font-black leading-none">GST</div>
                <div className="text-[11px] font-bold text-slate-200 mt-1">Tax Invoiced</div>
                <div className="text-[10px] text-slate-400">B2B Compliant Billing</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main High Density Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left / Main Content Area */}
          <div className="lg:col-span-8 space-y-6">

            {/* Featured Products Showcase */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Featured Offers/Sales Products
                  </h2>
                  <p className="text-xs text-slate-500">
                    High-demand Products with exclusive deals and Offers.
                  </p>
                </div>

                <button
                  onClick={() => onNavigate('/products')}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0"
                >
                  <span>Full Catalogue</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div key={n} className="bg-white rounded-xl border border-slate-200 h-64 animate-pulse p-4" />
                  ))}
                </div>
              ) : featuredProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {featuredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onViewDetails={(p, focusOffer) => {
                        setSelectedProduct(p);
                        setHighlightOffer(Boolean(focusOffer));
                      }}
                      onOpenEnquiry={(p) => handleOpenEnquiry(p)}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3 shadow-xs">
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-700 rounded-full flex items-center justify-center mx-auto">
                    <Package className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Wholesale Product Catalogue Ready</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    Aapne default products hata diye hain. Custom wholesale products add karne ke liye Admin Panel me login karein ya turant quote ke liye WhatsApp karein.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2.5 justify-center">
                    <a
                      href={generateWhatsAppUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-bold shadow-xs uppercase tracking-wider"
                    >
                      <MessageSquare className="w-3.5 h-3.5 fill-current" />
                      <span>WhatsApp Wholesale Desk</span>
                    </a>
                    <button
                      onClick={() => onNavigate('/admin')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white rounded text-xs font-bold shadow-xs uppercase tracking-wider"
                    >
                      <span>Admin Login / Add Products</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Wholesale Category-Wise Catalogue Download Showcase Card */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-xl p-5 sm:p-6 shadow-md border border-indigo-800/40 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-xl">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-indigo-300 uppercase tracking-widest bg-indigo-900/80 px-2 py-0.5 rounded border border-indigo-700/50">
                    <Download className="w-3 h-3" />
                    <span>Products Catalogue with Official B2B Price</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    Download Category-Wise Wholesale Catalogue
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Complete item list divided by product categories. FMCG Products with verified brands and bulk packing sizes.
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0">
                  {onOpenDownloadCatalogue && (
                    <button
                      id="home-download-cat-pdf-btn"
                      onClick={() => onOpenDownloadCatalogue()}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Save PDF Catalogue</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Brands & Companies We Work With Section */}
            {partnerBrands.length > 0 && (
              <section
                id="home-partner-brands-section"
                className="bg-gradient-to-b from-white via-white to-slate-50/90 border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-sm space-y-5"
              >
                <div className="flex flex-col items-center text-center space-y-2 pb-3 border-b border-slate-100">
                  <h3
                    style={{ fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif" }}
                    className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
                  >
                    || Brands &amp; Companies We Work With ||
                  </h3>
                  <div className="flex items-center justify-center gap-2" aria-hidden="true">
                    <span className="w-10 h-px bg-gradient-to-r from-transparent to-amber-500" />
                    <span className="w-1.5 h-1.5 rotate-45 bg-amber-500" />
                    <span className="w-10 h-px bg-gradient-to-l from-transparent to-amber-500" />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5">
                  {partnerBrands.map((brand) => (
                    <div
                      key={brand.id}
                      className="group relative rounded-2xl bg-gradient-to-b from-white to-slate-50/90 p-4 border border-slate-200/90 ring-1 ring-inset ring-white shadow-xs hover:shadow-md hover:border-amber-400/70 hover:-translate-y-0.5 transition-all duration-200 flex flex-col items-center text-center"
                    >
                      <div className="w-full h-24 sm:h-28 rounded-xl bg-gradient-to-b from-white to-slate-50/60 border border-slate-100 p-3 flex items-center justify-center shadow-inner overflow-hidden">
                        <img
                          src={brand.logo}
                          alt={brand.name}
                          className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>

                      <h4 className="mt-3 text-xs sm:text-sm font-bold text-slate-800 tracking-tight leading-snug line-clamp-2">
                        {brand.name}
                      </h4>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: High Density Quick Enquiry & Verified Trade Trust */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Business Enquiry Widget */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Send className="w-4 h-4 text-indigo-600" />
                <span>Direct Business Enquiry.</span>
              </h4>

              {quickSuccess ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center space-y-2 text-xs">
                  <CheckCircle2 className="w-6 h-6 text-green-600 mx-auto" />
                  <p className="font-bold text-green-900">Enquiry Received!</p>
                  <p className="text-green-700">Our Gohad wholesale desk will contact you shortly with rate quotes.</p>
                  <button
                    onClick={() => setQuickSuccess(false)}
                    className="text-[11px] font-bold text-indigo-700 hover:underline pt-1"
                  >
                    Send another request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleQuickSubmit} className="space-y-2.5">
                  {quickError && (
                    <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                      {quickError}
                    </div>
                  )}
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Shop / Firm Name"
                    value={quickShop}
                    onChange={(e) => setQuickShop(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Mobile Number (10 digits)"
                    value={quickMobile}
                    onChange={(e) => setQuickMobile(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none font-mono"
                  />
                  <select
                    value={quickArea}
                    onChange={(e) => setQuickArea(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none"
                  >
                    <option value="Gohad to Malanpur Route">Area: Gohad to Malanpur Route</option>
                    <option value="Gohad to Mehgaon Route">Area: Gohad to Mehgaon Route</option>
                  </select>
                  <textarea
                    placeholder="Commodities required (e.g. 10 Box of cigrates(Advance, Gold), 20 packet of zed black agarbatti...)"
                    value={quickReq}
                    onChange={(e) => setQuickReq(e.target.value)}
                    rows={2}
                    className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-slate-50 focus:ring-1 focus:ring-indigo-400 focus:bg-white outline-none resize-none"
                  />
                  <button
                    type="submit"
                    disabled={quickSubmitting}
                    className="w-full bg-indigo-700 text-white text-xs font-bold py-2.5 rounded hover:bg-indigo-800 transition-colors uppercase tracking-wider shadow-xs disabled:opacity-50"
                  >
                    {quickSubmitting ? 'SUBMITTING...' : 'SUBMIT ENQUIRY'}
                  </button>
                </form>
              )}
            </div>

            {/* Why Partner With Us? */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                Why Retailers & Traders Trust Deal with Us.
              </h4>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-tight text-slate-600">
                    <span className="font-bold text-slate-900">Genuine Branded packing:</span> Certified branded packing with authentic net weight and purity.
                  </p>
                </li>
                <li className="flex items-start gap-2">
                  <Truck className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-tight text-slate-600">
                    <span className="font-bold text-slate-900">Fast dispatch:</span> Rapid transport and vehicle loading across Malanpur toMahngao belt.
                  </p>
                </li>
                <li className="flex items-start gap-2">
                  <TrendingUp className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-tight text-slate-600">
                    <span className="font-bold text-slate-900">Transparent Bulk pricing:</span> Competitive bulk quotes providing healthy retail margins.
                  </p>
                </li>
                <li className="flex items-start gap-2">
                  <FileText className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-tight text-slate-600">
                    <span className="font-bold text-slate-900">Official B2B billing:</span> Tax invoices issued with valid GSTIN on all dispatches.
                  </p>
                </li>
              </ul>
            </div>

            {/* Warehouse Quick Contact Card */}
            <div className="bg-slate-900 text-white rounded-xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  Gohad Wholesale Desk
                </p>
                <span className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse" title="Desk Active" />
              </div>
              <div className="text-base font-black text-white font-mono">{settings.phone}</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {settings.address} &bull; Hours: {settings.businessHours}
              </p>
              <div className="pt-1 flex items-center justify-between">
                <a
                  href={generateWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-green-400 hover:text-green-300"
                >
                  <MessageSquare className="w-3.5 h-3.5 fill-current" />
                  <span>Chat on WhatsApp &rarr;</span>
                </a>
                <a
                  href={`tel:${cleanPhoneTel}`}
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300"
                >
                  Direct Call
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Modals */}
      <ProductDetailModal
        product={selectedProduct}
        highlightOffer={highlightOffer}
        onClose={() => {
          setSelectedProduct(null);
          setHighlightOffer(false);
        }}
        onOpenEnquiry={(p) => handleOpenEnquiry(p)}
      />

      <EnquiryModal
        isOpen={enquiryModalOpen}
        onClose={() => {
          setEnquiryModalOpen(false);
          setEnquiryProduct(null);
        }}
        selectedProduct={enquiryProduct}
      />
    </div>
  );
};
