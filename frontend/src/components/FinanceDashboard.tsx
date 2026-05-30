import React, { useState, useEffect } from 'react';
import { Key, CheckCircle, AlertCircle, RefreshCw, HelpCircle, Coins } from 'lucide-react';

interface Transaction {
  id: string;
  emailId?: string;
  amount: number;
  date: string;
  concept: string;
  sender: string;
}

interface Goal {
  id: string;
  title: string;
  type: string;
  targetAmount: number;
  currentAmount: number;
  createdAt: string;
}

interface GmailStatus {
  isConfigured: boolean;
  isAuthorized: boolean;
  clientId: string;
}

export default function FinanceDashboard() {
  const [status, setStatus] = useState<GmailStatus>({ isConfigured: false, isAuthorized: false, clientId: '' });
  const [clientIdInput, setClientIdInput] = useState('');
  const [clientSecretInput, setClientSecretInput] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [financialGoals, setFinancialGoals] = useState<Goal[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const BACKEND_URL = import.meta.env.VITE_API_URL || (window.location.port ? `${window.location.protocol}//${window.location.hostname}:3001` : 'https://nachoapp-backend.onrender.com');
  const API_URL = BACKEND_URL + '/api';

  useEffect(() => {
    fetchGmailStatus();
    fetchTransactions();
    fetchFinancialGoals();
  }, []);

  const fetchGmailStatus = async () => {
    try {
      const res = await fetch(`${API_URL}/gmail/status`);
      const data = await res.json();
      setStatus(data);
      if (data.clientId) {
        setClientIdInput(data.clientId);
      }
    } catch (err) {
      console.error('Error fetching Gmail status:', err);
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch(`${API_URL}/transactions`);
      const data = await res.json();
      setTransactions(data);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    }
  };

  const fetchFinancialGoals = async () => {
    try {
      const res = await fetch(`${API_URL}/goals`);
      const data = await res.json();
      setFinancialGoals(data.filter((g: Goal) => g.type === 'financial'));
    } catch (err) {
      console.error('Error fetching financial goals:', err);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setFeedbackMsg('');
    try {
      const res = await fetch(`${API_URL}/gmail/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: clientIdInput, clientSecret: clientSecretInput }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMsg('Configuración guardada. Procede a autorizar.');
        fetchGmailStatus();
      } else {
        setFeedbackMsg('Error: ' + data.error);
      }
    } catch (err: any) {
      setFeedbackMsg('Error guardando configuración: ' + err.message);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAuthorize = async () => {
    try {
      const res = await fetch(`${API_URL}/gmail/auth-url`);
      const data = await res.json();
      if (data.url) {
        // Open Google login popup
        const width = 600;
        const height = 600;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        
        const popup = window.open(
          data.url,
          'Google Auth',
          `width=${width},height=${height},left=${left},top=${top}`
        );

        // Check if popup closed to refresh status
        const interval = setInterval(() => {
          if (popup && popup.closed) {
            clearInterval(interval);
            fetchGmailStatus();
          }
        }, 1000);
      }
    } catch (err) {
      console.error('Error getting OAuth URL:', err);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setFeedbackMsg('');
    try {
      const res = await fetch(`${API_URL}/gmail/sync`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setFeedbackMsg(`Sincronización completa. ${data.count} nuevas transacciones detectadas.`);
        fetchTransactions();
        fetchFinancialGoals();
      } else {
        setFeedbackMsg('Error al sincronizar: ' + data.error);
      }
    } catch (err: any) {
      setFeedbackMsg('Error de red: ' + err.message);
    } finally {
      setSyncing(false);
    }
  };

  const formatCLP = (val: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(val);
  };

  const netBalance = transactions.reduce((acc, t) => acc + t.amount, 0);

  // Filter positive transactions for the 20% savings calculations
  const incomeTransactions = transactions.filter(t => t.amount > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Configuration & Status Panel */}
      <div className="lg:col-span-1 glass-panel p-6 rounded-lg relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-indigo-600 to-transparent"></div>
        <h2 className="text-lg font-bold mb-5 text-slate-800 flex items-center gap-2 font-cyber">
          <Key className="text-indigo-600" size={20} /> CONEXIÓN GMAIL
        </h2>

        {/* Connection status badges */}
        <div className="space-y-3 mb-5">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-200">
            <span className="text-xs text-slate-500 font-medium">Configuración API:</span>
            {status.isConfigured ? (
              <span className="text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                <CheckCircle size={10} /> CONFIGURADO
              </span>
            ) : (
              <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                <AlertCircle size={10} /> PENDIENTE
              </span>
            )}
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-200">
            <span className="text-xs text-slate-500 font-medium">Autorización Google:</span>
            {status.isAuthorized ? (
              <span className="text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                <CheckCircle size={10} /> CONECTADO
              </span>
            ) : (
              <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                <AlertCircle size={10} /> REQUERIDO
              </span>
            )}
          </div>
        </div>

        {/* Collapsible Credentials Form */}
        <details className="mb-5 border border-slate-200 rounded overflow-hidden">
          <summary className="text-[10px] uppercase font-bold text-slate-500 bg-slate-100 p-2 cursor-pointer select-none hover:bg-slate-200 transition">
            ⚙️ Configuración API de Google (Avanzado)
          </summary>
          <form onSubmit={handleSaveConfig} className="p-3 space-y-3 bg-white border-t border-slate-200">
            <div>
              <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Google Client ID</label>
              <input
                type="text"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                placeholder="Ej: 123456-abc.apps.googleusercontent.com"
                className="w-full text-xs border border-slate-200 rounded p-1.5 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Google Client Secret</label>
              <input
                type="password"
                value={clientSecretInput}
                onChange={(e) => setClientSecretInput(e.target.value)}
                placeholder="••••••••••••••••••••••••"
                className="w-full text-xs border border-slate-200 rounded p-1.5 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingConfig}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white text-[10px] font-bold py-1.5 rounded transition uppercase tracking-wider"
            >
              {savingConfig ? 'Guardando...' : 'Guardar Credenciales'}
            </button>
          </form>
        </details>

        <div className="space-y-2">
          {status.isConfigured && !status.isAuthorized && (
            <button
              onClick={handleAuthorize}
              className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-bold font-cyber border border-indigo-200 py-2 rounded transition btn-elastic uppercase tracking-wider flex items-center justify-center gap-1.5 animate-pulse-cyan"
            >
              🔐 Autorizar Cuenta Gmail
            </button>
          )}

          {status.isAuthorized && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-600 text-xs font-bold font-cyber border border-emerald-200 py-2 rounded transition btn-elastic flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              {syncing ? (
                <>
                  <RefreshCw className="animate-spin" size={14} /> Sincronizando...
                </>
              ) : (
                <>
                  🔄 Sincronizar Gmail
                </>
              )}
            </button>
          )}
          
          {feedbackMsg && (
            <div className="p-3 bg-slate-50 rounded border border-slate-200 text-xs text-indigo-600 font-mono text-center">
              {feedbackMsg}
            </div>
          )}
        </div>
      </div>

      {/* Main Budget & Transaction Ledger */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Net Flow Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel p-5 rounded-lg relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-emerald-500"></div>
            <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Balance Neto Sincronizado</span>
            <span className={`text-2xl font-bold font-cyber mt-2 tracking-tight ${netBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCLP(netBalance)}
            </span>
            <span className="text-[9px] text-slate-400 font-mono mt-1">Calculado a partir de correos de transferencias</span>
          </div>

          <div className="glass-panel p-5 rounded-lg relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-500"></div>
            <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Metas Financieras Activas</span>
            <span className="text-2xl font-bold text-slate-800 font-cyber mt-2 tracking-tight">
              {financialGoals.length} <span className="text-xs text-slate-400 font-normal">Objetivo(s)</span>
            </span>
            <span className="text-[9px] text-slate-400 font-mono mt-1">Financiado mediante transacciones detectadas</span>
          </div>
        </div>

        {/* Dynamic Financial Advice Widget */}
        <div className="glass-panel p-5 rounded-lg border border-slate-200 bg-gradient-to-br from-white to-slate-50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-500"></div>
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3.5 flex items-center gap-1.5 font-cyber">
            <Coins className="text-indigo-600" size={16} /> 💡 Consejos de Ahorro (Regla del 20%)
          </h3>
          
          <div className="space-y-2.5">
            {incomeTransactions.length === 0 ? (
              <div className="p-4 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-400">
                <HelpCircle className="mx-auto text-slate-300 mb-1" size={20} />
                <span>No se han detectado ingresos en tus correos sincronizados.</span>
                <p className="text-[10px] text-slate-400 mt-0.5">Sincroniza tu cuenta de Gmail para calcular los montos sugeridos de ahorro.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-600 mb-3">
                  Hemos analizado tus ingresos detectados vía Gmail. Basado en la **Regla del 20% de ahorro**, aquí tienes sugerencias concretas:
                </p>
                <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1">
                  {incomeTransactions.slice(0, 3).map((t) => {
                    const adviceAmount = Math.round(t.amount * 0.2);
                    return (
                      <div key={t.id} className="flex justify-between items-center p-2.5 bg-indigo-50/50 border border-indigo-100 rounded-lg text-xs">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-700">Deberías ahorrar {formatCLP(adviceAmount)}</p>
                          <p className="text-[10px] text-slate-400">Del ingreso de {formatCLP(t.amount)} por "{t.concept}"</p>
                        </div>
                        <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded font-mono">
                          20% Ahorro
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Goal Budget Progress Bars */}
        <div className="glass-panel p-5 rounded-lg border border-slate-200">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 font-cyber">Estado de Metas de Ahorro</h3>
          <div className="space-y-4">
            {financialGoals.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No hay metas financieras. Agrega una en la pestaña Metas.</p>
            ) : (
              financialGoals.map((goal) => {
                const percent = Math.min(100, Math.max(0, (goal.currentAmount / goal.targetAmount) * 100));
                return (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-bold">{goal.title}</span>
                      <span className="text-indigo-600 font-semibold font-mono">{formatCLP(goal.currentAmount)} / {formatCLP(goal.targetAmount)}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                      <div 
                        className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-full rounded-full transition-all duration-500 ease-out" 
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>Progreso: {percent.toFixed(1)}%</span>
                      <span>Asignación automática</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Transaction History Log */}
        <div className="glass-panel p-5 rounded-lg border border-slate-200 flex flex-col h-[280px]">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center justify-between font-cyber">
            <span>Registro de Transacciones</span>
            <span className="text-[10px] bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded font-mono font-normal">
              {transactions.length} items
            </span>
          </h3>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {transactions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-10">Ninguna transacción sincronizada en el sistema.</p>
            ) : (
              transactions.map((t) => (
                <div key={t.id} className="flex justify-between items-center p-3 bg-slate-50/60 hover:bg-slate-100/50 rounded border border-slate-200 hover:border-indigo-300 transition duration-150">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-slate-700">{t.concept}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(t.date).toLocaleDateString('es-CL')} • De: {t.sender}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-bold ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {t.amount >= 0 ? '+' : ''}{formatCLP(t.amount)}
                    </span>
                    <p className="text-[9px] text-slate-400 font-mono">CLP</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
