import React from 'react';
import { Phone, MessageSquare, Mail, MapPin, Package, ShieldCheck, Truck, Clock, Download } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

interface FooterProps {
  onNavigate: (route: string) => void;
  onOpenDownloadCatalogue?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenDownloadCatalogue }) => {
  const { settings, categories, generateWhatsAppUrl } = useSettings();
  const currentYear = new Date().getFullYear();
  const cleanPhoneTel = (settings.phone || '+919826254321').replace(/\s+/g, '');

  const handleNav = (path: string) => {
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-900 text-slate-400 border-t border-slate-800">
      {/* Top Highlights Banner */}
      <div className="border-b border-slate-800 bg-slate-950/70 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded bg-indigo-500/10 text-indigo-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Direct Wholesale Supply</h4>
              <p className="text-slate-400 text-xs mt-0.5">
                Authentic trade quality, accurate weight, genuine mill brands & verified GST invoicing.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2 rounded bg-green-500/10 text-green-400 shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Regional Dispatch & Delivery</h4>
              <p className="text-slate-400 text-xs mt-0.5">
                {settings.serviceArea}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2 rounded bg-indigo-500/10 text-indigo-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Market Hours & Support</h4>
              <p className="text-slate-400 text-xs mt-0.5">
                {settings.businessHours}. WhatsApp enquiry desk active 7 days a week.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt={settings.businessName}
                className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shadow-xs"
              />
              <span className="text-base font-black tracking-tight text-white uppercase">
                {settings.businessName}
              </span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              {settings.aboutUs}
            </p>
            <div className="pt-1">
              <span className="inline-block text-[10px] font-bold tracking-wider text-indigo-300 bg-slate-800 px-2 py-0.5 rounded font-mono">
                GSTIN: {settings.gstin}
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-2.5">
            <h3 className="text-white font-bold text-xs uppercase tracking-wider">Quick Links</h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <button
                  onClick={() => handleNav('/')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Wholesale Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/products')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  All Products Catalogue
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/contact')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Send Direct Enquiry
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/contact')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Warehouse Location & Map
                </button>
              </li>
              {onOpenDownloadCatalogue && (
                <li>
                  <button
                    onClick={onOpenDownloadCatalogue}
                    className="text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1.5 font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Catalogue (Category-Wise)</span>
                  </button>
                </li>
              )}
              <li className="pt-1.5 border-t border-slate-800/80">
                <button
                  id="footer-admin-link"
                  onClick={() => handleNav('/admin')}
                  className="text-slate-500 hover:text-indigo-400 transition-colors flex items-center gap-1.5 font-medium"
                >
                  <span>Admin Panel / Login</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Product Categories */}
          <div className="space-y-2.5">
            <h3 className="text-white font-bold text-xs uppercase tracking-wider">Commodities</h3>
            <ul className="space-y-1.5 text-xs">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => handleNav(`/products?category=${cat.id}`)}
                    className="text-slate-400 hover:text-indigo-400 transition-colors text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-2.5">
            <h3 className="text-white font-bold text-xs uppercase tracking-wider">Gohad Wholesale Desk</h3>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <a
                  href={settings.googleMapsUrl || 'https://maps.app.goo.gl/CUMTFvVp9fQsVcz46'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-indigo-300 transition-colors"
                >
                  {settings.address}
                </a>
              </div>

              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <a href={`tel:${cleanPhoneTel}`} className="hover:text-white transition-colors font-medium">
                  {settings.phone} {settings.altPhone ? ` / ${settings.altPhone}` : ''}
                </a>
              </div>

              <div className="flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-green-400 shrink-0" />
                <a
                  href={generateWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-green-300 font-semibold text-green-400"
                >
                  WhatsApp: {settings.whatsapp}
                </a>
              </div>

              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-white transition-colors">
                  {settings.email}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* High Density Bottom Footer Bar */}
      <div className="bg-slate-950 px-4 sm:px-8 py-3 text-[10px] text-slate-400 flex flex-col sm:flex-row justify-between items-center gap-2 border-t border-slate-800">
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap justify-center">
          <span>&copy; {currentYear} {settings.businessName}</span>
          <span className="text-slate-600">|</span>
          <span>GSTIN: {settings.gstin}</span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="hidden sm:inline">Gohad, Bhind (M.P.)</span>
        </div>
        <div className="flex gap-4">
          <span className="text-slate-500">B2B Wholesale Trade Only &bull; No Retail Cart</span>
        </div>
      </div>
    </footer>
  );
};
