import React, { useState, useEffect } from 'react';
import { SettingsProvider } from './context/SettingsContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import { DownloadCatalogueModal } from './components/DownloadCatalogueModal';
import { AdPopupModal } from './components/AdPopupModal';

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname || '/';
  });

  const [queryCategory, setQueryCategory] = useState<string | undefined>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('category') || undefined;
  });

  const [querySearch, setQuerySearch] = useState<string | undefined>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('search') || undefined;
  });

  const [downloadCatalogueOpen, setDownloadCatalogueOpen] = useState(false);
  const [downloadCatalogueCategory, setDownloadCatalogueCategory] = useState<string | undefined>();

  // Listen to browser forward/back buttons
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname || '/';
      setCurrentPath(path);
      const params = new URLSearchParams(window.location.search);
      setQueryCategory(params.get('category') || undefined);
      setQuerySearch(params.get('search') || undefined);

      if (path === '/catalogue') {
        setDownloadCatalogueOpen(true);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (pathWithQuery: string) => {
    const [pathOnly, searchPart] = pathWithQuery.split('?');
    const normalizedPath = pathOnly || '/';

    const params = new URLSearchParams(searchPart || '');
    setQueryCategory(params.get('category') || undefined);
    setQuerySearch(params.get('search') || undefined);

    if (normalizedPath === '/catalogue') {
      setDownloadCatalogueOpen(true);
      return;
    }

    window.history.pushState({}, '', pathWithQuery);
    setCurrentPath(normalizedPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCatalogue = (catId?: string) => {
    setDownloadCatalogueCategory(catId);
    setDownloadCatalogueOpen(true);
  };

  // Dedicated Admin Route
  if (currentPath.startsWith('/admin')) {
    return (
      <SettingsProvider>
        <AdminPage onExitAdmin={() => navigateTo('/')} />
      </SettingsProvider>
    );
  }

  // Render Public Website
  return (
    <SettingsProvider>
      <div className="flex flex-col min-h-screen font-sans text-stone-900 bg-stone-50 selection:bg-amber-500 selection:text-white">
        <Header
          currentRoute={currentPath}
          onNavigate={navigateTo}
          onOpenDownloadCatalogue={() => handleOpenCatalogue(undefined)}
        />

        <main className="flex-1">
          {currentPath === '/' && (
            <HomePage
              onNavigate={navigateTo}
              onOpenDownloadCatalogue={handleOpenCatalogue}
            />
          )}
          {currentPath.startsWith('/products') && (
            <ProductsPage
              initialCategoryId={queryCategory}
              initialSearch={querySearch}
              onOpenDownloadCatalogue={handleOpenCatalogue}
            />
          )}
          {currentPath.startsWith('/contact') && <ContactPage />}
        </main>

        <Footer
          onNavigate={navigateTo}
          onOpenDownloadCatalogue={() => handleOpenCatalogue(undefined)}
        />

        {/* Global Category-Wise Download Catalogue Modal */}
        <DownloadCatalogueModal
          isOpen={downloadCatalogueOpen}
          onClose={() => setDownloadCatalogueOpen(false)}
          defaultCategoryId={downloadCatalogueCategory}
        />

        {/* First-Load Admin-Controlled Advertisement Popup */}
        <AdPopupModal />
      </div>
    </SettingsProvider>
  );
}
