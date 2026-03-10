import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Payment } from '../types';
import { format } from 'date-fns';

export const generatePDF = (payments: Payment[], filters: { store?: string; method?: string; startDate?: string; endDate?: string }) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.text('Reporte de Cobros - Red de Tiendas', 14, 20);
  
  doc.setFontSize(10);
  doc.text(`Fecha de generación: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 30);
  
  // Filters info
  let filterText = 'Filtros aplicados: ';
  if (filters.store) filterText += `Tienda: ${filters.store} | `;
  if (filters.method) filterText += `Método: ${filters.method} | `;
  if (filters.startDate) filterText += `Desde: ${filters.startDate} | `;
  if (filters.endDate) filterText += `Hasta: ${filters.endDate}`;
  doc.text(filterText, 14, 38);

  const tableData = payments.map(p => [
    format(new Date(p.date), 'dd/MM/yyyy'),
    p.storeName,
    p.paymentMethod,
    p.amountUSD.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
    p.amountVES.toLocaleString('es-VE', { style: 'currency', currency: 'VES' }),
    p.exchangeRate.toFixed(2)
  ]);

  (doc as any).autoTable({
    startY: 45,
    head: [['Fecha', 'Tienda', 'Método', 'Monto USD', 'Monto VES', 'Tasa']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: [41, 128, 185] }
  });

  const totalUSD = payments.reduce((sum, p) => sum + p.amountUSD, 0);
  const finalY = (doc as any).lastAutoTable.finalY || 45;
  
  doc.setFontSize(12);
  doc.text(`Total General (USD): ${totalUSD.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}`, 14, finalY + 10);

  doc.save(`reporte_cobros_${format(new Date(), 'yyyyMMdd_HHmm')}.pdf`);
};
