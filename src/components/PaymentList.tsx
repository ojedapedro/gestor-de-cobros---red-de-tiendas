import React, { useState } from 'react';
import { Payment, Store, PaymentMethod } from '../types';
import { format } from 'date-fns';
import { FileDown, Filter, Search } from 'lucide-react';
import { generatePDF } from '../services/pdfService';

interface Props {
  payments: Payment[];
  stores: Store[];
}

export const PaymentList: React.FC<Props> = ({ payments, stores }) => {
  const [filters, setFilters] = useState({
    storeId: '',
    method: '' as PaymentMethod | '',
    startDate: '',
    endDate: ''
  });

  const filteredPayments = payments.filter(p => {
    const matchStore = !filters.storeId || p.storeId === filters.storeId;
    const matchMethod = !filters.method || p.paymentMethod === filters.method;
    const pDate = new Date(p.date);
    const matchStart = !filters.startDate || pDate >= new Date(filters.startDate);
    const matchEnd = !filters.endDate || pDate <= new Date(filters.endDate + 'T23:59:59');
    return matchStore && matchMethod && matchStart && matchEnd;
  });

  const handleExport = () => {
    const storeName = stores.find(s => s.id === filters.storeId)?.name;
    generatePDF(filteredPayments, {
      store: storeName,
      method: filters.method,
      startDate: filters.startDate,
      endDate: filters.endDate
    });
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px] space-y-1">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tienda</label>
          <select 
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.storeId}
            onChange={e => setFilters({...filters, storeId: e.target.value})}
          >
            <option value="">Todas las tiendas</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div className="flex-1 min-w-[150px] space-y-1">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Método</label>
          <select 
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.method}
            onChange={e => setFilters({...filters, method: e.target.value as PaymentMethod})}
          >
            <option value="">Todos los métodos</option>
            <option value="USD">Efectivo $</option>
            <option value="Bolivares">Efectivo Bs</option>
            <option value="Zelle">Zelle</option>
            <option value="Transferencia">Transferencia</option>
          </select>
        </div>

        <div className="flex-1 min-w-[150px] space-y-1">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Desde</label>
          <input 
            type="date"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.startDate}
            onChange={e => setFilters({...filters, startDate: e.target.value})}
          />
        </div>

        <div className="flex-1 min-w-[150px] space-y-1">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Hasta</label>
          <input 
            type="date"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            value={filters.endDate}
            onChange={e => setFilters({...filters, endDate: e.target.value})}
          />
        </div>

        <button 
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <FileDown className="w-4 h-4" />
          Exportar PDF
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-bottom border-slate-100">
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Fecha</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tienda</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Método</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Monto USD</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Monto VES</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map(p => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-slate-600">{format(new Date(p.date), 'dd/MM/yyyy')}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-900">{p.storeName}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                      {p.paymentMethod}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-900 text-right font-mono">
                    ${p.amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 text-right font-mono">
                    Bs {p.amountVES.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500 truncate max-w-[150px]">{p.description}</td>
                </tr>
              ))}
              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                    No se encontraron registros con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
