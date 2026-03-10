import React from 'react';
import { loginWithGoogle } from '../firebase';
import { LogIn, ShieldCheck } from 'lucide-react';

export const Auth: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center space-y-8">
        <div className="flex justify-center">
          <div className="p-4 bg-blue-50 rounded-2xl">
            <ShieldCheck className="w-12 h-12 text-blue-600" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">Gestor de Cobros</h1>
          <p className="text-slate-500">Red de Tiendas - Acceso Administrativo</p>
        </div>

        <div className="space-y-4 pt-4">
          <button 
            onClick={loginWithGoogle}
            className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-2xl transition-all shadow-sm"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            Continuar con Google
          </button>
          
          <p className="text-xs text-slate-400">
            Al ingresar, aceptas los términos de uso y privacidad del sistema.
          </p>
        </div>
      </div>
    </div>
  );
};
