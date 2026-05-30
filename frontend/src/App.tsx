import { useState, useEffect } from 'react';
import { CreditCard, Target, Heart } from 'lucide-react';
import FinanceDashboard from './components/FinanceDashboard';
import GoalsManager from './components/GoalsManager';
import HealthTracker from './components/HealthTracker';
import PepTalkAssistant from './components/PepTalkAssistant';
import { Onboarding } from './components/Onboarding';

type Tab = 'finance' | 'goals' | 'health';

interface Profile {
  availableMoney: number;
  savedMoney: number;
  isOnboarded: boolean;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('finance');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const BACKEND_URL = import.meta.env.VITE_API_URL || (window.location.port ? `${window.location.protocol}//${window.location.hostname}:3001` : 'https://nachoapp-backend.onrender.com');
  const API_URL = BACKEND_URL + '/api';

  useEffect(() => {
    fetchProfile();
    window.addEventListener('profile-updated', fetchProfile);
    return () => window.removeEventListener('profile-updated', fetchProfile);
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_URL}/profile`);
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoadingProfile(false);
    }
  };

  const formatCLP = (val: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] bg-grid-pattern text-slate-800 flex flex-col relative">
      {/* Onboarding blocker */}
      {!loadingProfile && profile && !profile.isOnboarded && (
        <Onboarding 
          apiUrl={API_URL} 
          onComplete={(newProfile) => setProfile(newProfile)} 
        />
      )}

      {/* Top Header */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-gradient-to-br from-indigo-500 to-emerald-500 p-[1px] flex items-center justify-center shadow-xs animate-pulse-cyan">
              <div className="w-full h-full bg-white rounded flex items-center justify-center">
                <span className="font-cyber font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-emerald-600 text-sm">N</span>
              </div>
            </div>
            <div>
              <h1 className="text-md font-bold font-cyber tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-indigo-950">
                NACHO<span className="text-emerald-600">APP</span>
              </h1>
              <p className="text-[9px] text-indigo-600 font-mono tracking-wider font-semibold">
                SISTEMA PERSONAL DE AUTOMATIZACIÓN E IA
              </p>
            </div>
          </div>

          {/* KPI Balances */}
          {profile && profile.isOnboarded && (
            <div className="flex gap-4 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl shadow-xs">
              <div className="text-right">
                <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">Disponible</span>
                <span className="font-semibold text-slate-700 text-xs font-mono">{formatCLP(profile.availableMoney)}</span>
              </div>
              <div className="border-l border-slate-200"></div>
              <div className="text-right">
                <span className="text-[8px] text-slate-400 font-bold block uppercase tracking-wider">Ahorrado</span>
                <span className="font-semibold text-emerald-600 text-xs font-mono">{formatCLP(profile.savedMoney)}</span>
              </div>
            </div>
          )}

          {/* Quick status message */}
          <div className="hidden md:flex items-center gap-4 text-xs font-mono text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="text-[10px]">SISTEMA ACTIVO</span>
            </span>
            <span className="border-l border-slate-200 h-4"></span>
            <span className="text-[10px] text-slate-400">USO PERSONAL</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Navigation Tabs Bar */}
        <div className="flex border border-slate-200 space-x-2 p-1 bg-slate-100 rounded-lg max-w-md shadow-xs">
          <button
            onClick={() => setActiveTab('finance')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded text-xs font-cyber transition duration-150 btn-elastic uppercase tracking-wider ${
              activeTab === 'finance'
                ? 'bg-white text-indigo-600 border border-slate-200 shadow-xs font-bold'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <CreditCard size={14} /> Finanzas
          </button>
          
          <button
            onClick={() => setActiveTab('goals')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded text-xs font-cyber transition duration-150 btn-elastic uppercase tracking-wider ${
              activeTab === 'goals'
                ? 'bg-white text-emerald-600 border border-slate-200 shadow-xs font-bold'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <Target size={14} /> Metas IA
          </button>

          <button
            onClick={() => setActiveTab('health')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded text-xs font-cyber transition duration-150 btn-elastic uppercase tracking-wider ${
              activeTab === 'health'
                ? 'bg-white text-indigo-600 border border-slate-200 shadow-xs font-bold'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <Heart size={14} /> Salud
          </button>
        </div>

        {/* Tab Contents View */}
        <div className="min-h-[500px]">
          {activeTab === 'finance' && <FinanceDashboard />}
          {activeTab === 'goals' && <GoalsManager />}
          {activeTab === 'health' && <HealthTracker />}
        </div>
      </main>

      {/* Floating Pep Talk Assistant */}
      <PepTalkAssistant />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-mono text-slate-400">
          <p>© {new Date().getFullYear()} NachoApp. Todos los derechos reservados.</p>
          <div className="flex gap-4">
            <span className="text-[10px]">React 19 + Tailwind v4 + Express</span>
            <span className="text-indigo-600 font-semibold">Clean Minimal Theme</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
