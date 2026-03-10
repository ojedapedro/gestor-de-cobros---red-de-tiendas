import React, { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { Store, ExchangeRate, PaymentMethod } from '../types';
import { Save, Loader2 } from 'lucide-react';

interface Props {
  stores: Store[];
  onSuccess: () => void;
}

export const PaymentForm: React.FC<Props> = ({ stores, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [exchangeRate, setExchangeRate] = useState<number>(0);
  const [formData, setFormData] = useState({
    storeId: '',
    amount: '',
    currency: 'USD' as 'USD' | 'VES',
    paymentMethod: 'USD' as PaymentMethod,
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const fetchLatestRate = async () => {
      const q = query(collection(db, 'exchangeRates'), orderBy('date', 'desc'), limit(1));
      const snap = await getDocs(q);
      if (!snap.empty) {
        setExchangeRate(snap.docs[0].data().rate);
      }
    };
    fetchLatestRate();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.storeId || !formData.amount || !auth.currentUser) return;

    setLoading(true);
    const path = 'payments';
    try {
      const amount = parseFloat(formData.amount);
      const store = stores.find(s => s.id === formData.storeId);
      
      let amountUSD = 0;
      let amountVES = 0;

      if (formData.currency === 'USD') {
        amountUSD = amount;
        amountVES = amount * exchangeRate;
      } else {
        amountVES = amount;
        amountUSD = exchangeRate > 0 ? amount / exchangeRate : 0;
      }

      await addDoc(collection(db, path), {
        storeId: formData.storeId,
        storeName: store?.name || 'Unknown',
        amountUSD,
        amountVES,
        exchangeRate,
        paymentMethod: formData.paymentMethod,
        description: formData.description,
        date: new Date(formData.date).toISOString(),
        createdBy: auth.currentUser.uid
      });

      setFormData({
        storeId: '',
        amount: '',
        currency: 'USD',
        paymentMethod: 'USD',
        description: '',
        date: new Date().toISOString().split('T')[0]
      });
      onSuccess();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
      <h3 className="text-lg font-semibold text-slate-800 mb-4">Registrar Nuevo Cobro</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600">Tienda</label>
          <select 
            required
            className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            value={formData.storeId}
            onChange={e => setFormData({...formData, storeId: e.target.value})}
          >
            <option value="">Seleccionar tienda...</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600">Fecha</label>
          <input 
            type="date"
            required
            className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            value={formData.date}
            onChange={e => setFormData({...formData, date: e.target.value})}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600">Monto</label>
          <div className="flex gap-2">
            <input 
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              value={formData.amount}
              onChange={e => setFormData({...formData, amount: e.target.value})}
            />
            <select 
              className="w-24 px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
              value={formData.currency}
              onChange={e => setFormData({...formData, currency: e.target.value as 'USD' | 'VES'})}
            >
              <option value="USD">$</option>
              <option value="VES">Bs</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-600">Método de Pago</label>
          <select 
            required
            className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            value={formData.paymentMethod}
            onChange={e => setFormData({...formData, paymentMethod: e.target.value as PaymentMethod})}
          >
            <option value="USD">Efectivo $</option>
            <option value="Bolivares">Efectivo Bs</option>
            <option value="Zelle">Zelle</option>
            <option value="Transferencia">Transferencia</option>
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-slate-600">Descripción / Referencia</label>
        <textarea 
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
          rows={2}
          value={formData.description}
          onChange={e => setFormData({...formData, description: e.target.value})}
        />
      </div>

      <div className="flex items-center justify-between pt-4">
        <div className="text-sm text-slate-500">
          Tasa del día: <span className="font-semibold">Bs {exchangeRate.toFixed(2)}</span>
        </div>
        <button 
          disabled={loading}
          className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Guardar Registro
        </button>
      </div>
    </form>
  );
};
