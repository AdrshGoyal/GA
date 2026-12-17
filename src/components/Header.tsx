import React, { useState } from 'react';
import { Phone, MessageSquare, MapPin, Menu, X, Package, ShieldCheck, Search, Download } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

interface HeaderProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  onOpenDownloadCatalogue: () => void;
}

export const Header: React.FC<HeaderProps> = ({ currentRoute, onNavigate, onOpenDownloadCatalogue }) => {
  const { settings, generateWhatsAppUrl } = useSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  const navLinks = [
    { id: 'home', label: 'All Products', path: '/' },
    { id: 'products', label: 'Wholesale Catalogue', path: '/products' },
    { id: 'contact', label: 'Contact & Enquiry', path: '/contact' },
  ];

  const handleNav = (path: string) => {
    onNavigate(path);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      onNavigate(`/products?search=${encodeURIComponent(quickSearch.trim())}`);
      setQuickSearch('');
    } else {
      onNavigate('/products');
    }
  };

  const cleanPhoneTel = (settings.phone || '+919826254321').replace(/\s+/g, '');

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        {/* Brand Block */}
        <div
          onClick={() => handleNav('/')}
          className="flex items-center gap-3.5 cursor-pointer select-none group"
          id="brand-logo-container"
        >
          <img
            src="/logo.png"
            alt={settings.businessName || 'Goyal Agencies'}
            className="w-10 h-10 sm:w-11 sm:h-11 object-contain rounded-lg shadow-xs group-hover:scale-105 transition-transform bg-white p-0.5 border border-slate-200"
          />
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 uppercase leading-none">
              {settings.businessName || 'GOYAL AGENCIES'}
            </h1>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-1">
              {settings.city || 'Gohad'}, {settings.district || 'Bhind'} &bull; Wholesale Distribution
            </p>
          </div>
        </div>

        {/* Right Action Contacts */}
        <div className="hidden sm:flex items-center gap-4 lg:gap-5">
          <button
            id="header-download-catalogue-btn"
            onClick={onOpenDownloadCatalogue}
            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-md flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors shadow-xs cursor-pointer"
            title="Download Wholesale Catalogue (Save PDF)"
          >
            <Download className="w-4 h-4 text-indigo-600" />
            <span>Save PDF Catalogue</span>
          </button>

          <div className="text-right">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Wholesale Supply Desk
            </p>
            <a
              href={`tel:${cleanPhoneTel}`}
              className="text-sm font-bold text-slate-800 hover:text-indigo-700 transition-colors"
            >
              {settings.phone}
            </a>
          </div>

          <a
            id="header-whatsapp-btn"
            href={generateWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-green-600 hover:bg-green-700 text-white px-3.5 py-2 rounded-md flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors shadow-xs"
          >
            <MessageSquare className="w-4 h-4 fill-current" />
            <span>WhatsApp Enquiry</span>
          </a>
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex sm:hidden items-center gap-1.5">
          <button
            onClick={onOpenDownloadCatalogue}
            className="bg-indigo-50 text-indigo-700 border border-indigo-200 p-2 rounded-md flex items-center gap-1 text-xs font-bold"
            aria-label="Download Catalogue"
            title="Download Catalogue"
          >
            <Download className="w-4 h-4" />
          </button>

          <a
            href={generateWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-green-600 text-white p-2 rounded-md"
            aria-label="WhatsApp Enquiry"
          >
            <MessageSquare className="w-4 h-4 fill-current" />
          </a>

          <button
            id="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-md text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* High Density Sub-Navigation Bar */}
      <div className="bg-slate-800 text-white px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <nav className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm font-medium overflow-x-auto scrollbar-none py-0.5">
            {navLinks.map((link) => {
              const isActive =
                currentRoute === link.path ||
                (link.path === '/products' && currentRoute.startsWith('/products'));
              return (
                <button
                  key={link.id}
                  id={`nav-${link.id}`}
                  onClick={() => handleNav(link.path)}
                  className={`pb-1 whitespace-nowrap transition-colors border-b-2 font-semibold ${
                    isActive
                      ? 'text-white border-indigo-400'
                      : 'border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Quick Search inside Nav Bar */}
          <form onSubmit={handleSearchSubmit} className="relative hidden md:flex items-center">
            <input
              type="text"
              placeholder="Search product or brand..."
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              className="bg-slate-700 text-slate-100 text-xs px-3.5 py-1.5 pr-8 rounded-md w-56 lg:w-64 focus:outline-none focus:ring-1 focus:ring-indigo-400 border border-slate-600 placeholder-slate-400"
            />
            <button type="submit" className="absolute right-2.5 text-slate-400 hover:text-white">
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-200 bg-slate-50 px-4 py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              placeholder="Search products..."
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              className="w-full bg-white text-slate-900 text-xs px-3 py-2 pr-8 rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button type="submit" className="absolute right-2.5 text-slate-400">
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-1 pt-1">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDownloadCatalogue();
              }}
              className="w-full text-left px-3 py-2.5 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-2 mb-2"
            >
              <Download className="w-4 h-4 text-indigo-600" />
              <span>Download Catalogue (Category-Wise)</span>
            </button>

            {navLinks.map((link) => {
              const isActive = currentRoute === link.path;
              return (
                <button
                  key={link.id}
                  onClick={() => handleNav(link.path)}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs font-bold ${
                    isActive ? 'bg-indigo-700 text-white' : 'text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200 text-xs space-y-2">
            <a
              href={`tel:${cleanPhoneTel}`}
              className="flex items-center gap-2 p-2 bg-white rounded-md border border-slate-200 text-slate-800 font-bold"
            >
              <Phone className="w-4 h-4 text-indigo-600" />
              <span>Call: {settings.phone}</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
