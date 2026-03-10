import React, { useState, useEffect, useMemo } from 'react';
import { auth, db, logout } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, onSnapshot, query, orderBy, addDoc, doc, getDoc } from 'firebase/firestore';
import { Store, Payment, ExchangeRate, DashboardStats, UserProfile } from './types';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { PaymentForm } from './components/PaymentForm';
import { PaymentList } from './components/PaymentList';
import { 
  LayoutDashboard, PlusCircle, History, Settings, LogOut, 
  Store as StoreIcon, TrendingUp, Menu, X, AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';

export default function App() {
  const [user, setUser] = useState(auth.currentUser);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'new' | 'history' | 'settings'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [stores, setStores] = useState<Store[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [rates, setRates] = useState<ExchangeRate[]>([]);

  const [newStoreName, setNewStoreName] = useState('');
  const [newRate, setNewRate] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Fetch user profile
        const userDoc = await getDoc(doc(db, 'users', u.uid));
        if (userDoc.exists()) {
          setUserProfile({ uid: u.uid, ...userDoc.data() } as UserProfile);
        } else {
          // Default role for first user or if not exists
          setUserProfile({ uid: u.uid, email: u.email || '', role: 'admin' });
        }
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubStores = onSnapshot(collection(db, 'stores'), (snap) => {
      setStores(snap.docs.map(d => ({ id: d.id, ...d.data() } as Store)));
    });

    const unsubPayments = onSnapshot(query(collection(db, 'payments'), orderBy('date', 'desc')), (snap) => {
      setPayments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Payment)));
    });

    const unsubRates = onSnapshot(query(collection(db, 'exchangeRates'), orderBy('date', 'desc')), (snap) => {
      setRates(snap.docs.map(d => ({ id: d.id, ...d.data() } as ExchangeRate)));
    });

    return () => {
      unsubStores();
      unsubPayments();
      unsubRates();
    };
  }, [user]);

  const stats = useMemo<DashboardStats>(() => {
    const totalUSD = payments.reduce((sum, p) => sum + p.amountUSD, 0);
    const totalVES = payments.reduce((sum, p) => sum + p.amountVES, 0);

    const methodMap: Record<string, number> = {};
    const storeMap: Record<string, number> = {};
    const trendMap: Record<string, number> = {};

    payments.forEach(p => {
      methodMap[p.paymentMethod] = (methodMap[p.paymentMethod] || 0) + p.amountUSD;
      storeMap[p.storeName] = (storeMap[p.storeName] || 0) + p.amountUSD;
      
      const dateStr = format(new Date(p.date), 'dd/MM');
      trendMap[dateStr] = (trendMap[dateStr] || 0) + p.amountUSD;
    });

    return {
      totalUSD,
      totalVES,
      byMethod: Object.entries(methodMap).map(([name, value]) => ({ name, value })),
      byStore: Object.entries(storeMap).map(([name, value]) => ({ name, value })),
      dailyTrend: Object.entries(trendMap).map(([date, amount]) => ({ date, amount })).reverse().slice(-7)
    };
  }, [payments]);

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoreName) return;
    await addDoc(collection(db, 'stores'), { name: newStoreName });
    setNewStoreName('');
  };

  const handleAddRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = parseFloat(newRate);
    if (isNaN(rate)) return;
    await addDoc(collection(db, 'exchangeRates'), { 
      rate, 
      date: new Date().toISOString() 
    });
    setNewRate('');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Cargando sistema...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Auth />;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-300 transition-transform duration-300 lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-10">
            <div className="p-2 bg-blue-600 rounded-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-white">Finanzas Red</h1>
          </div>

          <nav className="flex-1 space-y-2">
            <button 
              onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800'}`}
            >
              <LayoutDashboard className="w-5 h-5" />
              Dashboard
            </button>
            <button 
              onClick={() => { setActiveTab('new'); setIsSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeTab === 'new' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800'}`}
            >
              <PlusCircle className="w-5 h-5" />
              Registrar Cobro
            </button>
            <button 
              onClick={() => { setActiveTab('history'); setIsSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeTab === 'history' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800'}`}
            >
              <History className="w-5 h-5" />
              Historial / Reportes
            </button>
            <button 
              onClick={() => { setActiveTab('settings'); setIsSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeTab === 'settings' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800'}`}
            >
              <Settings className="w-5 h-5" />
              Configuración
            </button>
          </nav>

          <div className="pt-6 border-t border-slate-800">
            <div className="flex items-center gap-3 px-4 py-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
                {user.email?.[0].toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-white truncate">{user.email}</p>
                <p className="text-xs text-slate-500 capitalize">{userProfile?.role}</p>
              </div>
            </div>
            <button 
              onClick={logout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-900/20 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 hover:bg-slate-100 rounded-lg">
              <Menu className="w-6 h-6 text-slate-600" />
            </button>
            <h2 className="text-xl font-bold text-slate-800">
              {activeTab === 'dashboard' && 'Indicadores Financieros'}
              {activeTab === 'new' && 'Nuevo Registro'}
              {activeTab === 'history' && 'Historial de Cobros'}
              {activeTab === 'settings' && 'Configuración del Sistema'}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-xs font-semibold text-slate-400 uppercase">Tasa BCV</span>
              <span className="text-sm font-bold text-blue-600">Bs {rates[0]?.rate.toFixed(2) || '0.00'}</span>
            </div>
          </div>
        </header>

        <div className="p-6 max-w-7xl mx-auto">
          {activeTab === 'dashboard' && <Dashboard stats={stats} />}
          
          {activeTab === 'new' && (
            <div className="max-w-3xl mx-auto">
              {stores.length === 0 ? (
                <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-amber-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-amber-800">No hay tiendas registradas</h4>
                    <p className="text-amber-700 text-sm mt-1">
                      Debes registrar al menos una tienda en la sección de Configuración antes de poder registrar cobros.
                    </p>
                  </div>
                </div>
              ) : (
                <PaymentForm stores={stores} onSuccess={() => setActiveTab('history')} />
              )}
            </div>
          )}

          {activeTab === 'history' && <PaymentList payments={payments} stores={stores} />}

          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Stores Management */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                  <StoreIcon className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-semibold text-slate-800">Gestión de Tiendas</h3>
                </div>
                <form onSubmit={handleAddStore} className="flex gap-2 mb-6">
                  <input 
                    type="text"
                    placeholder="Nombre de la tienda"
                    className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newStoreName}
                    onChange={e => setNewStoreName(e.target.value)}
                  />
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors">
                    Añadir
                  </button>
                </form>
                <div className="space-y-2">
                  {stores.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                      <span className="font-medium text-slate-700">{s.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rates Management */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-semibold text-slate-800">Tasa de Cambio</h3>
                </div>
                <form onSubmit={handleAddRate} className="flex gap-2 mb-6">
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="Tasa (Bs/$)"
                    className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newRate}
                    onChange={e => setNewRate(e.target.value)}
                  />
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors">
                    Actualizar
                  </button>
                </form>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {rates.map(r => (
                    <div key={r.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                      <span className="font-medium text-slate-700">Bs {r.rate.toFixed(2)}</span>
                      <span className="text-xs text-slate-400">{format(new Date(r.date), 'dd/MM/yyyy')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}
