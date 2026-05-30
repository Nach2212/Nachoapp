import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Scale, Compass, CheckCircle } from 'lucide-react';

interface OnboardingProps {
  onComplete: (profile: { availableMoney: number; savedMoney: number; isOnboarded: boolean }) => void;
  apiUrl: string;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete, apiUrl }) => {
  const [availableMoney, setAvailableMoney] = useState('');
  const [savedMoney, setSavedMoney] = useState('');
  const [weight, setWeight] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const currentCash = parseFloat(availableMoney);
    const savings = parseFloat(savedMoney);
    const initialWeight = parseFloat(weight);

    if (isNaN(currentCash) || currentCash < 0) {
      setErrorMsg('Por favor, ingresa un monto válido de dinero disponible.');
      return;
    }
    if (isNaN(savings) || savings < 0) {
      setErrorMsg('Por favor, ingresa un monto válido de ahorros.');
      return;
    }
    if (isNaN(initialWeight) || initialWeight <= 0) {
      setErrorMsg('Por favor, ingresa tu peso corporal actual en kg.');
      return;
    }

    setLoading(true);
    try {
      // 1. Post to Profile
      const profileRes = await fetch(`${apiUrl}/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          availableMoney: currentCash,
          savedMoney: savings,
          isOnboarded: true
        })
      });

      if (!profileRes.ok) {
        throw new Error('Error al guardar el perfil de inicio.');
      }

      const savedProfile = await profileRes.json();

      // 2. Post to Weight Log
      const weightRes = await fetch(`${apiUrl}/weights`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight: initialWeight,
          date: new Date().toISOString().split('T')[0],
          note: 'Pesaje base de registro inicial'
        })
      });

      if (!weightRes.ok) {
        throw new Error('Error al guardar el pesaje base.');
      }

      onComplete(savedProfile);
    } catch (err: any) {
      setErrorMsg(err.message || 'Ocurrió un error inesperado. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 md:p-8"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-12 w-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 mb-3 border border-indigo-100 shadow-sm animate-pulse-cyan">
            <Compass size={24} />
          </div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight font-cyber">Configuración Inicial</h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-sm">
            ¡Hola, Nacho! Bienvenido a tu panel personal de control. Ingresa tus saldos base y peso actual para inicializar tus indicadores de rendimiento.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-600 text-xs font-semibold mb-4 leading-relaxed">
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Dinero Disponible Actual (CLP)</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-medium">$</span>
              <input
                type="number"
                placeholder="Ej: 150000"
                value={availableMoney}
                onChange={(e) => setAvailableMoney(e.target.value)}
                className="w-full text-sm border border-slate-200 rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-indigo-500 transition shadow-inner bg-slate-50/50"
              />
            </div>
            <span className="text-[9px] text-slate-400 mt-1 block">Saldo actual de cuenta corriente o billeteras virtuales.</span>
          </div>

          <div>
            <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Dinero Total Ahorrado (CLP)</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-medium">$</span>
              <input
                type="number"
                placeholder="Ej: 500000"
                value={savedMoney}
                onChange={(e) => setSavedMoney(e.target.value)}
                className="w-full text-sm border border-slate-200 rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-indigo-500 transition shadow-inner bg-slate-50/50"
              />
            </div>
            <span className="text-[9px] text-slate-400 mt-1 block">Fondos guardados en depósitos a plazo o pozos de inversión.</span>
          </div>

          <div>
            <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Peso Corporal (kg)</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 text-sm"><Scale size={14} /></span>
              <input
                type="number"
                step="0.1"
                placeholder="Ej: 80.5"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full text-sm border border-slate-200 rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-indigo-500 transition shadow-inner bg-slate-50/50"
              />
            </div>
            <span className="text-[9px] text-slate-400 mt-1 block">Peso base para calibración de tendencias en atletismo.</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 bg-slate-800 hover:bg-slate-900 text-white font-bold py-2.5 rounded-lg transition btn-elastic uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 shadow-md disabled:bg-slate-300 disabled:cursor-not-allowed"
          >
            {loading ? (
              'Guardando Configuración...'
            ) : (
              <>
                <CheckCircle size={14} /> Inicializar NachoApp
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};
