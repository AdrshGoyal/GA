import React, { useState, useEffect } from 'react';
import {
  X,
  FileDown,
  Copy,
  Check,
  MessageSquare,
  Package,
  Search,
  Phone,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  QrCode,
  ExternalLink
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { CategorizedCatalogueResponse, CategorizedGroup, Product, CustomQRCode } from '../types';

interface DownloadCatalogueModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategoryId?: string;
}

// Helper to safely load image as Base64 data URL for PDF without crashing on CORS
async function getBase64Image(url: string, targetSize = 120): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:image')) return url;

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timeout = setTimeout(() => {
        resolve(null);
      }, 1800);

      img.onload = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0, targetSize, targetSize);
          const dataUrl = canvas.toDataURL('image/png');
          resolve(dataUrl);
        } catch {
          resolve(null);
        }
      };

      img.onerror = () => {
        clearTimeout(timeout);
        resolve(null);
      };

      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

export const DownloadCatalogueModal: React.FC<DownloadCatalogueModalProps> = ({
  isOpen,
  onClose,
  defaultCategoryId
}) => {
  const { settings, generateWhatsAppUrl } = useSettings();
  const [catalogueData, setCatalogueData] = useState<CategorizedCatalogueResponse | null>(null);
  const [qrCodes, setQrCodes] = useState<CustomQRCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [copiedText, setCopiedText] = useState(false);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);

  // PDF Generation State
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfProgressMsg, setPdfProgressMsg] = useState<string>('');
  const [pdfSuccess, setPdfSuccess] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultCategoryId) {
      setSelectedCategoryFilter(defaultCategoryId);
    }
  }, [defaultCategoryId]);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchCatalogue = async () => {
      try {
        setLoading(true);
        setError(null);
        const [catData, qrData] = await Promise.all([
          api.getCategorizedCatalogue(),
          api.getQRCodes().catch(() => [])
        ]);
        if (isMounted) {
          setCatalogueData(catData);
          setQrCodes(qrData);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err?.message || 'Failed to load catalogue data');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCatalogue();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Filter groups and products
  const filteredGroups: CategorizedGroup[] = (catalogueData?.catalogue || []).map((group) => {
    if (selectedCategoryFilter !== 'ALL' && group.categoryId !== selectedCategoryFilter) {
      return { ...group, products: [] };
    }

    const q = searchTerm.trim().toLowerCase();
    if (!q) return group;

    const matchedProducts = group.products.filter(p =>
      (p.name || '').toLowerCase().includes(q) ||
      (p.brand || '').toLowerCase().includes(q) ||
      (p.packSize || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.tags && p.tags.some(t => (t || '').toLowerCase().includes(q)))
    );

    return {
      ...group,
      products: matchedProducts
    };
  }).filter(group => group.products.length > 0 || (selectedCategoryFilter === group.categoryId && !searchTerm));

  const totalFilteredProducts = filteredGroups.reduce((acc, g) => acc + g.products.length, 0);

  // Export settings configured in Admin
  const exportConfig = catalogueData?.settings?.catalogueExportConfig || settings.catalogueExportConfig || {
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

  // Pure Vector PDF Generation using jsPDF + autoTable (100% reliable, zero CORS/oklch bugs)
  const handleSavePdf = async () => {
    try {
      setIsGeneratingPdf(true);
      setPdfError(null);
      setPdfProgressMsg('Loading product photos, logos, and QR codes...');

      // 1. Preload thumbnail images in parallel if showImage is true
      const imageMap = new Map<string, string | null>();
      if (exportConfig.showImage) {
        const imagePromises: Promise<void>[] = [];
        filteredGroups.forEach((group) => {
          group.products.forEach((prod) => {
            if (prod.image && !imageMap.has(prod.id)) {
              imagePromises.push(
                getBase64Image(prod.image, 140).then((b64) => {
                  imageMap.set(prod.id, b64);
                })
              );
            }
          });
        });
        await Promise.all(imagePromises);
      }

      // Preload Web Logo
      const logoB64 = await getBase64Image('/logo.png', 160);

      // Preload QR Codes images
      const qrImageMap = new Map<string, string | null>();
      if (qrCodes.length > 0) {
        const qrPromises = qrCodes.map(async (qr) => {
          if (qr.image) {
            const b64 = await getBase64Image(qr.image, 240);
            qrImageMap.set(qr.id, b64);
          }
        });
        await Promise.all(qrPromises);
      }

      setPdfProgressMsg('Creating high-resolution PDF document...');

      // 2. Initialize jsPDF instance
      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;

      // Color Palette
      const primaryNavy: [number, number, number] = [15, 23, 42]; // #0f172a
      const accentIndigo: [number, number, number] = [67, 56, 202]; // #4338ca
      const mutedSlate: [number, number, number] = [100, 116, 139]; // #64748b
      const borderSlate: [number, number, number] = [203, 213, 225]; // #cbd5e1

      let cursorY = 16;

      // Draw Top Business Letterhead
      doc.setFillColor(...primaryNavy);
      doc.roundedRect(margin, cursorY, pageWidth - (margin * 2), 26, 2, 2, 'F');

      // Logo container on left if logoB64 available
      let titleLeftX = margin + 6;
      if (logoB64) {
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(margin + 4, cursorY + 3, 20, 20, 2, 2, 'F');
        try {
          doc.addImage(logoB64, 'PNG', margin + 5, cursorY + 4, 18, 18);
          titleLeftX = margin + 28;
        } catch {
          titleLeftX = margin + 6;
        }
      }

      // Business Name & Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(255, 255, 255);
      doc.text(settings.businessName.toUpperCase(), titleLeftX, cursorY + 8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(199, 210, 254); // indigo-200
      const titleText = (exportConfig.customHeaderTitle || 'WHOLESALE PRODUCT CATALOGUE').toUpperCase();
      doc.text(titleText, titleLeftX, cursorY + 14);

      doc.setFontSize(7.5);
      doc.setTextColor(226, 232, 240); // slate-200
      doc.text(settings.address || 'Gohad, District Bhind (M.P.)', titleLeftX, cursorY + 20);

      // Contact info box on right side of letterhead
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      const rightX = pageWidth - margin - 6;
      doc.text(`Phone: ${settings.phone}`, rightX, cursorY + 8, { align: 'right' });
      doc.text(`WhatsApp: ${settings.whatsapp}`, rightX, cursorY + 13, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(203, 213, 225);
      doc.text(`GSTIN: ${settings.gstin}`, rightX, cursorY + 18, { align: 'right' });
      const todayDateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      doc.text(`Date: ${todayDateStr}`, rightX, cursorY + 22, { align: 'right' });

      cursorY += 30;

      // Rate Notice Bar
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...borderSlate);
      doc.roundedRect(margin, cursorY, pageWidth - (margin * 2), 8, 1, 1, 'FD');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      const noticeStr = `* Notice: ${exportConfig.priceNote || 'Wholesale rates fluctuate with daily market arrivals. Contact desk for current booking prices.'}`;
      doc.text(noticeStr, margin + 4, cursorY + 5.5);

      cursorY += 12;

      // 3. Render Each Category Group
      for (const group of filteredGroups) {
        if (group.products.length === 0) continue;

        // Check page overflow before starting a category header
        if (cursorY > pageHeight - 45) {
          doc.addPage();
          cursorY = 16;
        }

        // Category Header Banner
        doc.setFillColor(...accentIndigo);
        doc.roundedRect(margin, cursorY, pageWidth - (margin * 2), 7.5, 1, 1, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        const catHeaderTitle = `Category ${group.categoryIndex}: ${group.categoryName.toUpperCase()}  (${group.products.length} Products)`;
        doc.text(catHeaderTitle, margin + 4, cursorY + 5.2);

        cursorY += 9;

        if (group.categoryDescription) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7);
          doc.setTextColor(...mutedSlate);
          doc.text(group.categoryDescription, margin + 2, cursorY + 3);
          cursorY += 5;
        }

        // Build Table Headers dynamically based on exportConfig
        const headers: string[] = ['#'];
        if (exportConfig.showImage) headers.push('Photo');
        headers.push('Product Name');
        if (exportConfig.showBrand) headers.push('Brand');
        if (exportConfig.showQuantity) headers.push('Pack Size');
        if (exportConfig.showPrice) headers.push('Wholesale Rate');
        if (exportConfig.showMinOrder) headers.push('Min Order');
        if (exportConfig.showAvailability) headers.push('Stock Status');

        // Build Table Body
        const bodyRows: any[] = [];
        const rowProdIds: string[] = [];
        group.products.forEach((prod, pIdx) => {
          const rowData: any[] = [(pIdx + 1).toString()];

          if (exportConfig.showImage) {
            rowData.push(''); // Will draw thumbnail via didDrawCell
          }

          let nameCol = prod.name;
          if (exportConfig.showDescription && prod.description) {
            nameCol += `\n${prod.description}`;
          }
          rowData.push(nameCol);

          if (exportConfig.showBrand) {
            rowData.push(prod.brand || '-');
          }
          if (exportConfig.showQuantity) {
            rowData.push(prod.packSize || '-');
          }
          if (exportConfig.showPrice) {
            rowData.push(prod.price || 'Rate on Call');
          }
          if (exportConfig.showMinOrder) {
            rowData.push(prod.minQuantity || 'Bulk Standard');
          }
          if (exportConfig.showAvailability) {
            const availText =
              prod.availability === 'IN_STOCK' ? 'In Stock' :
              prod.availability === 'BULK_ORDER_ONLY' ? 'Bulk Only' :
              prod.availability === 'LOW_STOCK' ? 'Low Stock' : 'Out of Stock';
            rowData.push(availText);
          }

          rowProdIds.push(prod.id);
          bodyRows.push(rowData);
        });

        // Calculate Column Widths
        const columnStyles: { [key: number]: any } = {
          0: { cellWidth: 8, halign: 'center' }
        };

        let colIdx = 1;
        let photoColIndex = -1;
        if (exportConfig.showImage) {
          photoColIndex = colIdx;
          columnStyles[colIdx] = { cellWidth: 15, halign: 'center' };
          colIdx++;
        }

        // Name column is auto flex
        colIdx++;

        if (exportConfig.showBrand) {
          columnStyles[colIdx] = { cellWidth: 24 };
          colIdx++;
        }
        if (exportConfig.showQuantity) {
          columnStyles[colIdx] = { cellWidth: 26, fontStyle: 'bold' };
          colIdx++;
        }
        if (exportConfig.showPrice) {
          columnStyles[colIdx] = { cellWidth: 32, fontStyle: 'bold', textColor: [154, 52, 18] }; // amber-800
          colIdx++;
        }
        if (exportConfig.showMinOrder) {
          columnStyles[colIdx] = { cellWidth: 22 };
          colIdx++;
        }
        if (exportConfig.showAvailability) {
          columnStyles[colIdx] = { cellWidth: 20, halign: 'center' };
          colIdx++;
        }

        // Draw Table
        autoTable(doc, {
          startY: cursorY,
          head: [headers],
          body: bodyRows,
          theme: 'striped',
          margin: { left: margin, right: margin },
          styles: {
            fontSize: 7.5,
            cellPadding: exportConfig.showImage ? 3 : 2,
            lineColor: [226, 232, 240],
            lineWidth: 0.2,
            valign: 'middle'
          },
          headStyles: {
            fillColor: [30, 41, 59], // slate-800
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5
          },
          alternateRowStyles: {
            fillColor: [248, 250, 252]
          },
          columnStyles: columnStyles,
          didDrawCell: (data) => {
            // Draw product photo in Photo column
            if (photoColIndex !== -1 && data.column.index === photoColIndex && data.cell.section === 'body') {
              const pId = rowProdIds[data.row.index];
              const imgData = pId ? imageMap.get(pId) : null;

              if (imgData) {
                try {
                  const imgFormat =
                    imgData.startsWith('data:image/jpeg') || imgData.startsWith('data:image/jpg')
                      ? 'JPEG'
                      : 'PNG';
                  doc.addImage(
                    imgData,
                    imgFormat,
                    data.cell.x + 2,
                    data.cell.y + 1.5,
                    11,
                    11,
                    undefined,
                    'FAST'
                  );
                } catch {
                  // Fallback box
                  doc.setFillColor(241, 245, 249);
                  doc.rect(data.cell.x + 2, data.cell.y + 1.5, 11, 11, 'F');
                }
              } else {
                // Placeholder box
                doc.setFillColor(241, 245, 249);
                doc.rect(data.cell.x + 2, data.cell.y + 1.5, 11, 11, 'F');
                doc.setFontSize(6);
                doc.setTextColor(148, 163, 184);
                doc.text('Photo', data.cell.x + 3.5, data.cell.y + 7.5);
              }
            }
          }
        });

        // Update cursor position after autoTable
        cursorY = (doc as any).lastAutoTable.finalY + 8;
      }

      // 4. Add Dedicated Final Page for All QR Codes & Wholesale Sourcing Policy
      doc.addPage();
      let lastPageY = 16;

      // Final Page Top Banner
      doc.setFillColor(...primaryNavy);
      doc.roundedRect(margin, lastPageY, pageWidth - (margin * 2), 22, 2, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text('OFFICIAL WHOLESALE QR CODES & INSTANT SCAN', margin + 6, lastPageY + 8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(199, 210, 254);
      doc.text('Scan with PhonePe, Google Pay, Paytm, Camera, or WhatsApp to deposit booking advances, contact dispatch & verify credentials.', margin + 6, lastPageY + 15);

      lastPageY += 28;

      // Render QR Codes Grid Cards (2 columns) with automatic page-break support
      if (qrCodes.length > 0) {
        const cardWidth = (pageWidth - (margin * 2) - 8) / 2;
        const cardHeight = 44;

        let currentCardX = margin;
        let currentCardY = lastPageY;

        qrCodes.forEach((qr, qIdx) => {
          if (qIdx > 0 && qIdx % 2 === 0) {
            currentCardX = margin;
            currentCardY += cardHeight + 6;
            if (currentCardY + cardHeight > pageHeight - 20) {
              doc.addPage();
              currentCardY = 18;
            }
          } else if (qIdx % 2 === 1) {
            currentCardX = margin + cardWidth + 8;
          }

          // Card Background
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(...borderSlate);
          doc.roundedRect(currentCardX, currentCardY, cardWidth, cardHeight, 2, 2, 'FD');

          // QR Code Image Box
          const qrImg = qrImageMap.get(qr.id);
          const qrSize = 34;
          const qrImgX = currentCardX + 5;
          const qrImgY = currentCardY + 5;

          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(226, 232, 240);
          doc.roundedRect(qrImgX - 1, qrImgY - 1, qrSize + 2, qrSize + 2, 1, 1, 'FD');

          if (qrImg) {
            try {
              const qrFmt =
                qrImg.startsWith('data:image/jpeg') || qrImg.startsWith('data:image/jpg')
                  ? 'JPEG'
                  : 'PNG';
              doc.addImage(qrImg, qrFmt, qrImgX, qrImgY, qrSize, qrSize);
            } catch {
              doc.setFillColor(241, 245, 249);
              doc.rect(qrImgX, qrImgY, qrSize, qrSize, 'F');
              doc.setFontSize(7);
              doc.setTextColor(148, 163, 184);
              doc.text('QR Code', qrImgX + 8, qrImgY + 18);
            }
          } else {
            doc.setFillColor(241, 245, 249);
            doc.rect(qrImgX, qrImgY, qrSize, qrSize, 'F');
            doc.setFontSize(7);
            doc.setTextColor(148, 163, 184);
            doc.text('QR Code', qrImgX + 8, qrImgY + 18);
          }

          // QR Details
          const textStartX = qrImgX + qrSize + 5;
          const textMaxW = cardWidth - (qrSize + 14);

          // Category Badge
          doc.setFillColor(...accentIndigo);
          const catLabel = qr.category === 'PAYMENT' ? 'UPI PAYMENT' : qr.category === 'WHATSAPP' ? 'WHATSAPP DESK' : qr.category === 'GST' ? 'GST VERIFIED' : 'OFFICIAL';
          doc.roundedRect(textStartX, currentCardY + 5, 26, 4, 0.8, 0.8, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(5.5);
          doc.setTextColor(255, 255, 255);
          doc.text(catLabel, textStartX + 13, currentCardY + 8, { align: 'center' });

          // Title
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(...primaryNavy);
          const titleLines = doc.splitTextToSize(qr.title, textMaxW);
          doc.text(titleLines, textStartX, currentCardY + 14);

          // Description
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.5);
          doc.setTextColor(71, 85, 105);
          const descY = currentCardY + 14 + (titleLines.length * 3.8);
          const descLines = doc.splitTextToSize(qr.description || '', textMaxW);
          doc.text(descLines.slice(0, 4), textStartX, descY);
        });

        lastPageY = currentCardY + cardHeight + 10;
      }

      if (lastPageY + 32 > pageHeight - 15) {
        doc.addPage();
        lastPageY = 18;
      }

      // Wholesale Sourcing & Order Policy Box at bottom of last page
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...borderSlate);
      doc.roundedRect(margin, lastPageY, pageWidth - (margin * 2), 30, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...primaryNavy);
      doc.text('WHOLESALE SOURCING & ORDER POLICY:', margin + 4, lastPageY + 6);

      const policyMaxW = pageWidth - (margin * 2) - 62;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(71, 85, 105);
      const minOrderLine = doc.splitTextToSize(`- Min Order: ${settings.minOrderPolicy}`, policyMaxW)[0] || '';
      const dispatchLine = doc.splitTextToSize(`- Dispatch: ${settings.dispatchInfo}`, policyMaxW)[0] || '';
      const gstLine = doc.splitTextToSize(`- Invoicing: B2B GST tax invoice issued (GSTIN: ${settings.gstin}).`, policyMaxW)[0] || '';
      doc.text(minOrderLine, margin + 4, lastPageY + 11.5);
      doc.text(dispatchLine, margin + 4, lastPageY + 16.5);
      doc.text(gstLine, margin + 4, lastPageY + 21.5);
      doc.text('- Payment: RTGS / NEFT / Instant UPI advance deposit as per wholesale terms.', margin + 4, lastPageY + 26.5);

      const contactBoxX = pageWidth - margin - 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...primaryNavy);
      doc.text(`Order Desk: ${settings.phone}`, contactBoxX, lastPageY + 12, { align: 'right' });
      doc.text(`WhatsApp: ${settings.whatsapp}`, contactBoxX, lastPageY + 17, { align: 'right' });
      doc.text(`${settings.city}, Dist. ${settings.district} (M.P.)`, contactBoxX, lastPageY + 22, { align: 'right' });

      // 5. Add Page Numbers & Footer to each page
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(...mutedSlate);

        // Header line on pages 2+
        if (i > 1) {
          doc.text(`${settings.businessName} - Wholesale Catalogue`, margin, 10);
          doc.text(`Issued: ${todayDateStr}`, pageWidth - margin, 10, { align: 'right' });
        }

        // Bottom footer line
        doc.text(`Page ${i} of ${totalPages} - Confidential B2B Wholesale Catalogue`, margin, pageHeight - 6);
        doc.text('Rates are subject to daily mandi booking rates', pageWidth - margin, pageHeight - 6, { align: 'right' });
      }

      // 6. Direct File Save
      const todaySlug = new Date().toISOString().slice(0, 10);
      const fileName = `Goyal_Agencies_Wholesale_Catalogue_${todaySlug}.pdf`;
      doc.save(fileName);

      setPdfSuccess(true);
      setTimeout(() => setPdfSuccess(false), 5000);
    } catch (err: any) {
      console.error('PDF generation error:', err);
      setPdfError('Failed to generate PDF. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
      setPdfProgressMsg('');
    }
  };

  // Copy categorized text for WhatsApp / SMS sharing without browser alert()
  const handleCopyText = () => {
    if (!catalogueData) return;

    const title = exportConfig.customHeaderTitle || 'WHOLESALE CATALOGUE';
    let text = `📦 *${settings.businessName.toUpperCase()} - ${title.toUpperCase()}*\n`;
    text += `📍 ${settings.city}, Dist. ${settings.district} (${settings.state})\n`;
    text += `📞 Wholesale Desk: ${settings.phone} | WhatsApp: ${settings.whatsapp}\n`;
    text += `📅 Date: ${new Date().toLocaleDateString('en-IN')}\n\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

    filteredGroups.forEach((cat) => {
      if (cat.products.length === 0) return;
      text += `📂 *CATEGORY ${cat.categoryIndex}: ${cat.categoryName.toUpperCase()}*\n`;
      if (cat.categoryDescription) {
        text += `_${cat.categoryDescription}_\n`;
      }
      cat.products.forEach((p, idx) => {
        text += `${idx + 1}. *${p.name}*\n`;
        if (exportConfig.showBrand && p.brand) {
          text += `   • Brand: ${p.brand}\n`;
        }
        if (exportConfig.showQuantity && p.packSize) {
          text += `   • Quantity / Pack: ${p.packSize}\n`;
        }
        if (exportConfig.showPrice) {
          text += `   • Wholesale Rate: ${p.price || 'Rate on Booking'}\n`;
        }
        if (exportConfig.showMinOrder && p.minQuantity) {
          text += `   • Min Order: ${p.minQuantity}\n`;
        }
        if (exportConfig.showAvailability) {
          text += `   • Stock: ${p.availability === 'IN_STOCK' ? 'Available' : p.availability}\n`;
        }
      });
      text += `\n`;
    });

    text += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    if (exportConfig.priceNote) {
      text += `*Rate Notice:* ${exportConfig.priceNote}\n`;
    }
    text += `*Wholesale Order Policy:* ${settings.minOrderPolicy}\n`;
    text += `*Dispatch:* ${settings.dispatchInfo}\n`;
    text += `📲 Reply on this WhatsApp number to place wholesale orders or confirm booking rates!`;

    navigator.clipboard.writeText(text).then(() => {
      setCopiedText(true);
      setCopyNotice('Catalogue formatted text copied to clipboard!');
      setTimeout(() => {
        setCopiedText(false);
        setCopyNotice(null);
      }, 3500);
    }).catch(() => {
      setCopyNotice('Please copy manually.');
      setTimeout(() => setCopyNotice(null), 3500);
    });
  };

  const getAvailabilityBadge = (status: Product['availability']) => {
    switch (status) {
      case 'IN_STOCK':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            In Stock
          </span>
        );
      case 'BULK_ORDER_ONLY':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            Bulk Order Only
          </span>
        );
      case 'LOW_STOCK':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
            Low Stock
          </span>
        );
      case 'OUT_OF_STOCK':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Out of Stock
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Header */}
        <div className="bg-slate-900 text-white px-5 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Logo"
              className="w-10 h-10 rounded-xl object-contain bg-white p-1 border border-slate-700 shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-white uppercase">
                  Wholesale Product Catalogue
                </h2>
                <span className="text-[10px] bg-indigo-500/30 text-indigo-200 font-bold px-2 py-0.5 rounded border border-indigo-400/30 uppercase">
                  Category-Wise B2B
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {settings.businessName} &bull; {settings.city}, Dist. {settings.district} (M.P.)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar: Only Save PDF, Copy Text, and WhatsApp Rates */}
        <div className="bg-slate-50 border-b border-slate-200 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Quick Filter & Search */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-1 min-w-[240px]">
            <div className="relative flex-1 min-w-[160px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Filter items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Category Dropdown */}
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="text-xs py-1.5 px-3 rounded-lg border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">All Categories ({catalogueData?.totalProducts || 0} Products)</option>
              {(catalogueData?.catalogue || []).map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  Category {cat.categoryIndex}: {cat.categoryName} ({cat.totalProducts})
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons: ONLY Save PDF, Copy Text, and WhatsApp */}
          <div className="flex flex-wrap items-center gap-2">
            {/* PRIMARY: Save PDF */}
            <button
              id="btn-save-pdf"
              onClick={handleSavePdf}
              disabled={isGeneratingPdf || loading}
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors shadow-xs cursor-pointer"
              title="Download catalogue as a PDF document"
            >
              {isGeneratingPdf ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Saving PDF...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4" />
                  <span>Save PDF</span>
                </>
              )}
            </button>

            {/* Copy text for WhatsApp */}
            <button
              id="btn-copy-catalogue-text"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
              title="Copy formatted text to send on WhatsApp or SMS"
            >
              {copiedText ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-600" />
                  <span>Copy Text</span>
                </>
              )}
            </button>

            {/* Ask Rates on WhatsApp */}
            <a
              href={generateWhatsAppUrl('Namaste Goyal Agencies, please send today\'s updated wholesale price rate list for the complete product catalogue.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-colors shadow-xs"
            >
              <MessageSquare className="w-4 h-4 fill-current" />
              <span className="hidden sm:inline">Ask Rates on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Generating Feedback Banners */}
        {isGeneratingPdf && (
          <div className="bg-indigo-50 border-b border-indigo-200 px-4 py-2.5 flex items-center justify-between text-xs text-indigo-900 animate-pulse">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
              <span className="font-semibold">{pdfProgressMsg || 'Generating PDF catalogue file...'}</span>
            </div>
            <span className="text-[11px] text-indigo-600 font-bold">Please wait</span>
          </div>
        )}

        {pdfSuccess && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2.5 flex items-center gap-2 text-xs text-emerald-800">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">Catalogue PDF has been downloaded successfully to your device!</span>
          </div>
        )}

        {pdfError && (
          <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 flex items-center justify-between text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{pdfError}</span>
            </div>
            <button
              onClick={() => setPdfError(null)}
              className="text-rose-600 hover:text-rose-800 font-bold text-sm"
            >
              &times;
            </button>
          </div>
        )}

        {copyNotice && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center gap-2 text-xs text-amber-900">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>{copyNotice}</span>
          </div>
        )}

        {/* Scrollable Catalogue Content View */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100">
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-600">Loading wholesale catalogue...</p>
            </div>
          ) : error ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-xs font-bold text-rose-600">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg font-bold"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="space-y-6 bg-white p-6 sm:p-8 rounded-xl shadow-xs border border-slate-200">
              {/* Formal Letterhead Banner */}
              <div className="border-b-2 border-indigo-700 pb-5 mb-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold tracking-widest text-indigo-700 uppercase bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 mb-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Authorised Wholesale Commodity Supply</span>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight">
                      {settings.businessName} &bull; {exportConfig.customHeaderTitle || 'WHOLESALE PRODUCT CATALOGUE'}
                    </h1>
                    <p className="text-xs font-medium text-slate-600 mt-0.5">
                      {settings.address}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      <span className="font-semibold text-slate-700">Service Area:</span> {settings.serviceArea}
                    </p>
                  </div>

                  <div className="text-left sm:text-right text-xs space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200 shrink-0">
                    <div className="font-bold text-slate-800 flex items-center sm:justify-end gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Wholesale Desk: {settings.phone}</span>
                    </div>
                    <div className="text-slate-600 flex items-center sm:justify-end gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-green-600" />
                      <span>WhatsApp: {settings.whatsapp}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      GSTIN: {settings.gstin}
                    </div>
                    <div className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider pt-1">
                      Catalogue Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span className="font-bold text-slate-800">
                    Catalogue Index: {catalogueData?.totalCategories || 0} Commodity Categories &bull; {catalogueData?.totalProducts || 0} Standard Wholesale Lines
                  </span>
                  <span className="italic text-slate-600 font-medium">
                    * {exportConfig.priceNote || 'Wholesale rates fluctuate with daily market arrivals. Contact desk for current net booking prices.'}
                  </span>
                </div>
              </div>

              {/* Categorized Products List */}
              {filteredGroups.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  No products matched your search or category filter.
                </div>
              ) : (
                <div className="space-y-8">
                  {filteredGroups.map((group) => {
                    if (group.products.length === 0) return null;

                    return (
                      <div key={group.categoryId} className="space-y-3 pt-2">
                        {/* Category Header */}
                        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-1 shadow-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                              {group.categoryIndex}
                            </span>
                            <h2 className="text-sm sm:text-base font-bold uppercase tracking-wide">
                              Category {group.categoryIndex}: {group.categoryName}
                            </h2>
                          </div>
                          <div className="text-[11px] text-indigo-300 font-medium">
                            {group.products.length} Products Listed
                          </div>
                        </div>

                        {group.categoryDescription && (
                          <p className="text-xs text-slate-600 px-1 italic">
                            {group.categoryDescription}
                          </p>
                        )}

                        {/* Products Table for this Category */}
                        <div className="overflow-x-auto rounded-lg border border-slate-200">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                                <th className="py-2.5 px-3 w-10 text-center">#</th>
                                {exportConfig.showImage && (
                                  <th className="py-2.5 px-3 w-16 text-center">Photo</th>
                                )}
                                <th className="py-2.5 px-3 min-w-[200px]">
                                  Product Name {exportConfig.showDescription && '& Specification'}
                                </th>
                                {exportConfig.showBrand && (
                                  <th className="py-2.5 px-3 min-w-[130px]">Brand / Mill</th>
                                )}
                                {exportConfig.showQuantity && (
                                  <th className="py-2.5 px-3 min-w-[130px]">Pack Size / Qty</th>
                                )}
                                {exportConfig.showPrice && (
                                  <th className="py-2.5 px-3 min-w-[140px]">Wholesale Rate</th>
                                )}
                                {exportConfig.showMinOrder && (
                                  <th className="py-2.5 px-3 min-w-[120px]">Min Wholesale Order</th>
                                )}
                                {exportConfig.showAvailability && (
                                  <th className="py-2.5 px-3 w-28 text-center">Availability</th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                              {group.products.map((prod, pIdx) => (
                                <tr
                                  key={prod.id}
                                  className="hover:bg-indigo-50/30 transition-colors"
                                >
                                  <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                                    {pIdx + 1}
                                  </td>
                                  {exportConfig.showImage && (
                                    <td className="py-2.5 px-3 text-center">
                                      <div className="w-12 h-12 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden mx-auto flex items-center justify-center shrink-0 shadow-2xs">
                                        {prod.image ? (
                                          <img
                                            src={prod.image}
                                            alt={prod.name}
                                            crossOrigin="anonymous"
                                            className="w-full h-full object-cover"
                                            loading="eager"
                                            onError={(e) => {
                                              (e.currentTarget as HTMLElement).style.display = 'none';
                                            }}
                                          />
                                        ) : (
                                          <Package className="w-5 h-5 text-slate-400" />
                                        )}
                                      </div>
                                    </td>
                                  )}
                                  <td className="py-2.5 px-3">
                                    <div className="font-bold text-slate-900 text-xs">
                                      {prod.name}
                                    </div>
                                    {exportConfig.showDescription && prod.description && (
                                      <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                                        {prod.description}
                                      </div>
                                    )}
                                  </td>
                                  {exportConfig.showBrand && (
                                    <td className="py-2.5 px-3 font-semibold text-indigo-900">
                                      {prod.brand || 'Wholesale Mill'}
                                    </td>
                                  )}
                                  {exportConfig.showQuantity && (
                                    <td className="py-2.5 px-3 text-slate-800 font-semibold">
                                      {prod.packSize}
                                    </td>
                                  )}
                                  {exportConfig.showPrice && (
                                    <td className="py-2.5 px-3">
                                      {prod.price ? (
                                        <span className="inline-block px-2.5 py-1 bg-amber-50 text-amber-950 border border-amber-300 rounded font-mono font-bold text-xs tracking-tight shadow-2xs">
                                          {prod.price}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400 italic text-[11px]">Daily Rate on Call</span>
                                      )}
                                    </td>
                                  )}
                                  {exportConfig.showMinOrder && (
                                    <td className="py-2.5 px-3 text-slate-600 font-medium">
                                      {prod.minQuantity || 'Bulk Standard'}
                                    </td>
                                  )}
                                  {exportConfig.showAvailability && (
                                    <td className="py-2.5 px-3 text-center">
                                      {getAvailabilityBadge(prod.availability)}
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Official Wholesale QR Codes Showcase */}
              {qrCodes.length > 0 && (
                <div className="mt-8 bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                        <QrCode className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                          Official Wholesale QR Codes (Scan to Pay &amp; Connect)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          These verified QR codes are also included on the last page of your downloaded wholesale PDF catalogue.
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded self-start sm:self-auto">
                      Included in PDF Download
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    {qrCodes.map((qr) => (
                      <div
                        key={qr.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center text-center space-y-2.5 hover:border-indigo-300 transition-colors"
                      >
                        <div className="w-28 h-28 bg-white p-2 rounded-lg border border-slate-200 shadow-2xs flex items-center justify-center">
                          <img
                            src={qr.image}
                            alt={qr.title}
                            className="max-h-full max-w-full object-contain"
                            onError={(e) => {
                              (e.currentTarget as HTMLElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                          {qr.category === 'PAYMENT' ? 'UPI PAYMENT' : qr.category === 'WHATSAPP' ? 'WHATSAPP DESK' : qr.category === 'GST' ? 'GST VERIFIED' : 'OFFICIAL'}
                        </span>
                        <h5 className="text-xs font-bold text-slate-900 leading-snug">
                          {qr.title}
                        </h5>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {qr.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Wholesale Terms Footer */}
              <div className="mt-8 pt-6 border-t-2 border-slate-200 space-y-3 bg-slate-50 p-4 rounded-xl text-xs text-slate-700">
                <h4 className="font-bold text-slate-900 uppercase tracking-wide text-xs">
                  Wholesale Sourcing & Order Fulfillment Terms:
                </h4>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-600">
                  <li className="flex items-start gap-1.5">
                    <span className="font-bold text-indigo-700">&bull;</span>
                    <span><strong>Min Order:</strong> {settings.minOrderPolicy}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="font-bold text-indigo-700">&bull;</span>
                    <span><strong>Dispatch:</strong> {settings.dispatchInfo}</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="font-bold text-indigo-700">&bull;</span>
                    <span><strong>Invoicing:</strong> B2B GST tax invoice issued with every consignment.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="font-bold text-indigo-700">&bull;</span>
                    <span><strong>Payment:</strong> RTGS / NEFT / Cash deposit as per standard wholesale terms.</span>
                  </li>
                </ul>
                <div className="text-center pt-2 text-[10px] text-slate-500 border-t border-slate-200">
                  Goyal Agencies &bull; Gohad, District Bhind (M.P.) &bull; Call: {settings.phone} &bull; WhatsApp: {settings.whatsapp}
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Bottom Footer: ONLY Close and Save PDF */}
        <div className="bg-white border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            Showing <strong>{totalFilteredProducts}</strong> products divided across categories.
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors border border-slate-300 cursor-pointer"
            >
              Close
            </button>

            {/* Save PDF in Footer */}
            <button
              onClick={handleSavePdf}
              disabled={isGeneratingPdf || loading}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              {isGeneratingPdf ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Saving PDF...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4" />
                  <span>Save PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
