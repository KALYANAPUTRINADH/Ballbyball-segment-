import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

function triggerPdfDownload(doc: jsPDF, fileNameWithExt: string) {
  try {
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileNameWithExt;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch {
    doc.save(fileNameWithExt);
  }
}

export const ExportService = {
  exportToCSV(data: any[], filename: string) {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  },

  exportToPDF(
    headers: string[],
    rows: any[][],
    filename: string,
    title: string,
    subtitle?: string
  ) {
    const doc = new jsPDF();
    
    // Add title
    doc.setFontSize(18);
    doc.setTextColor(40);
    doc.text(title, 14, 22);
    
    // Add subtitle if provided
    if (subtitle) {
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(subtitle, 14, 30);
    }
    
    // Add timestamp
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, subtitle ? 35 : 28);

    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: subtitle ? 40 : 35,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [209, 26, 42], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    triggerPdfDownload(doc, `${filename}.pdf`);
  },

  exportInvoiceToPDF(invoice: {
    invoiceNumber: string;
    dateLabel: string;
    status: string;
    currency: string;
    paymentMethod: string;
    orderId?: string;
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    lineItems: Array<{ description: string; qty: number; unitPrice: number; total: number }>;
    subtotal: number;
    discount?: number;
    shipping?: number;
    total: number;
    shippingAddress?: string;
  }) {
    const doc = new jsPDF();
    const safeCurrency = String(invoice.currency || 'USD').toUpperCase();
    const currencyPrefix = safeCurrency === 'INR' ? 'INR ' : safeCurrency === 'EUR' ? 'EUR ' : safeCurrency === 'GBP' ? 'GBP ' : '$';

    // Header band
    doc.setFillColor(209, 26, 42);
    doc.rect(0, 0, 210, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('STREAMLIFY', 14, 15);
    doc.setFontSize(10);
    doc.text('OFFICIAL PAYMENT INVOICE & RECEIPT', 14, 23);

    doc.setFontSize(12);
    doc.text(String(invoice.invoiceNumber || 'INV-STREAMLIFY'), 196, 15, { align: 'right' });
    doc.setFontSize(9);
    doc.text(`Status: ${String(invoice.status || 'PAID').toUpperCase()}`, 196, 23, { align: 'right' });

    // Metadata & Billed To
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.text('Billed To:', 14, 44);
    doc.setFontSize(11);
    doc.text(String(invoice.customerName || 'Streamlify Customer'), 14, 50);
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    let yCursor = 56;
    if (invoice.customerEmail) {
      doc.text(`Email: ${invoice.customerEmail}`, 14, yCursor);
      yCursor += 5;
    }
    if (invoice.customerPhone) {
      doc.text(`Phone: ${invoice.customerPhone}`, 14, yCursor);
      yCursor += 5;
    }
    if (invoice.shippingAddress) {
      doc.text(`Shipping: ${String(invoice.shippingAddress).slice(0, 75)}`, 14, yCursor);
      yCursor += 5;
    }

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9);
    doc.text(`Invoice Date: ${invoice.dateLabel || 'Recent'}`, 196, 44, { align: 'right' });
    doc.text(`Payment Method: ${invoice.paymentMethod || 'Online Payment'}`, 196, 50, { align: 'right' });
    if (invoice.orderId) {
      doc.text(`Reference / Order ID: ${invoice.orderId}`, 196, 56, { align: 'right' });
    }
    doc.text(`Currency: ${safeCurrency}`, 196, 62, { align: 'right' });

    const tableStartY = Math.max(yCursor + 6, 72);
    const safeItems = Array.isArray(invoice.lineItems) && invoice.lineItems.length > 0
      ? invoice.lineItems
      : [{ description: 'Streamlify Pro Subscription', qty: 1, unitPrice: Number(invoice.total || 0), total: Number(invoice.total || 0) }];

    const rows = safeItems.map((item) => [
      String(item.description || 'Item'),
      String(item.qty || 1),
      `${currencyPrefix}${Number(item.unitPrice || 0).toFixed(2)}`,
      `${currencyPrefix}${Number(item.total || 0).toFixed(2)}`
    ]);

    autoTable(doc, {
      head: [['Description', 'Qty', 'Unit Price', 'Amount']],
      body: rows,
      startY: tableStartY,
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      columnStyles: {
        1: { halign: 'center' },
        2: { halign: 'right' },
        3: { halign: 'right' }
      }
    });

    const finalY = ((doc as any).lastAutoTable?.finalY || tableStartY + 25) + 10;
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Subtotal: ${currencyPrefix}${Number(invoice.subtotal || 0).toFixed(2)}`, 196, finalY, { align: 'right' });
    let summaryY = finalY + 6;
    if ((invoice.discount || 0) > 0) {
      doc.text(`Discount: -${currencyPrefix}${Number(invoice.discount || 0).toFixed(2)}`, 196, summaryY, { align: 'right' });
      summaryY += 6;
    }
    if ((invoice.shipping || 0) > 0) {
      doc.text(`Shipping: ${currencyPrefix}${Number(invoice.shipping || 0).toFixed(2)}`, 196, summaryY, { align: 'right' });
      summaryY += 6;
    }
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`Total Paid: ${currencyPrefix}${Number(invoice.total || 0).toFixed(2)}`, 196, summaryY + 2, { align: 'right' });

    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Generated by Streamlify Billing. Keep this invoice for your records.', 14, summaryY + 18);

    const safeFileName = String(invoice.invoiceNumber || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
    triggerPdfDownload(doc, `Streamlify_Invoice_${safeFileName}.pdf`);
  }
};
