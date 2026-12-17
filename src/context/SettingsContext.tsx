import React, { createContext, useContext, useState, useEffect } from 'react';
import { BusinessSettings, Category } from '../types';
import { api } from '../services/api';
import { normalizeIndianPhoneNumber } from '../utils/validation';

interface SettingsContextType {
  settings: BusinessSettings;
  categories: Category[];
  loading: boolean;
  refreshSettings: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  generateWhatsAppUrl: (productName?: string, packSize?: string) => string;
}

const fallbackSettings: BusinessSettings = {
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
  aboutUs: "Goyal Agencies is a trusted wholesale distributor and bulk supplier located in Gohad, District Bhind (M.P.). With decades of trade experience, we supply genuine quality commodities, food grains, sugar, edible oils, pulses, mustard/rai, and FMCG goods to grocery retailers, caterers, hotels, and institutions with competitive wholesale pricing and reliable dispatch.",
  serviceArea: "Gohad, Bhind, Mehgaon, Gwalior, Morena, Dabra, Lahar and surrounding MP/UP border districts",
  businessHours: "Mon - Sat: 8:30 AM to 8:30 PM (Sunday: Bulk Dispatch on Prior Booking)",
  minOrderPolicy: "Wholesale bulk pack quantities only. Minimum order limits vary by commodity (Bags, Cartons, Tins).",
  dispatchInfo: "Fast dispatch and direct transport delivery across Chambal & Gwalior division. Reliable vehicle booking available for regional supply."
};

const SettingsContext = createContext<SettingsContextType>({
  settings: fallbackSettings,
  categories: [],
  loading: true,
  refreshSettings: async () => {},
  refreshCategories: async () => {},
  generateWhatsAppUrl: () => '#'
});

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<BusinessSettings>(fallbackSettings);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [fetchedSettings, fetchedCategories] = await Promise.all([
        api.getSettings().catch(() => fallbackSettings),
        api.getCategories().catch(() => [])
      ]);
      setSettings(fetchedSettings);
      setCategories(fetchedCategories);
    } catch (err) {
      console.error('Failed to load initial settings/categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const refreshSettings = async () => {
    try {
      const s = await api.getSettings();
      setSettings(s);
    } catch (e) {
      console.error(e);
    }
  };

  const refreshCategories = async () => {
    try {
      const c = await api.getCategories();
      setCategories(c);
    } catch (e) {
      console.error(e);
    }
  };

  const generateWhatsAppUrl = (productName?: string, packSize?: string): string => {
    // Clean phone number: remove non-digits
    const cleanPhone = normalizeIndianPhoneNumber(settings.whatsapp || '+919826254321');

    let text = `Hello ${settings.businessName || 'Goyal Agencies'},\nI visited your wholesale catalogue website.\n`;
    if (productName) {
      text += `I am interested in wholesale supply for: ${productName}`;
      if (packSize) text += ` (${packSize})`;
      text += `.\nPlease share the latest wholesale price, minimum order quantity, and stock availability.`;
    } else {
      text += `Please share your complete wholesale price list and catalogue terms.`;
    }

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        categories,
        loading,
        refreshSettings,
        refreshCategories,
        generateWhatsAppUrl
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
