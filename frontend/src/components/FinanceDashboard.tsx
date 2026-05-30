import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Scan, 
  UploadCloud, 
  Check, 
  X, 
  RefreshCw, 
  HelpCircle, 
  Coins, 
  Plus, 
  Sparkles 
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface Transaction {
  id: string;
  emailId?: string;
  amount: number;
  date: string;
  concept: string;
  sender: string; // Used for Category compatibility
}

interface Goal {
  id: string;
  title: string;
  type: string;
  targetAmount: number;
  currentAmount: number;
  createdAt: string;
}

const CATEGORIES = [
  'Comida',
  'Cuentas',
  'Deporte',
  'Ropa',
  'Ahorro',
  'Ocio',
  'Salud',
  'Transporte',
  'Otros'
];

const CATEGORY_COLORS: Record<string, string> = {
  'Comida': '#4f46e5',     // Indigo
  'Cuentas': '#06b6d4',    // Cyan
  'Deporte': '#10b981',    // Emerald
  'Ropa': '#f59e0b',       // Amber
  'Ahorro': '#ec4899',     // Pink
  'Ocio': '#8b5cf6',       // Purple
  'Salud': '#ef4444',       // Red
  'Transporte': '#14b8a6',   // Teal
  'Otros': '#64748b'        // Slate
};

export default function FinanceDashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [financialGoals, setFinancialGoals] = useState<Goal[]>([]);
  
  // OCR Scanner states
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{
    amount: number;
    concept: string;
    date: string;
    category: string;
    isAmbiguous: boolean;
  } | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Manual / Confirm transaction input states
  const [amountInput, setAmountInput] = useState('');
  const [conceptInput, setConceptInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('Otros');
  const [dateInput, setDateInput] = useState(new Date().toISOString().split('T')[0]);

  const [savingTx, setSavingTx] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const BACKEND_URL = import.meta.env.VITE_API_URL || (window.location.port ? `${window.location.protocol}//${window.location.hostname}:3001` : 'https://nachoapp-backend.onrender.com');
  const API_URL = BACKEND_URL + '/api';

  useEffect(() => {
    fetchTransactions();
    fetchFinancialGoals();
  }, []);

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

  // Trigger screenshot OCR upload
  const handleUploadScreenshot = async (file: File) => {
    setScanning(true);
    setFeedbackMsg('');
    setScanResult(null);

    const formData = new FormData();
    formData.append('screenshot', file);

    try {
      const res = await fetch(`${API_URL}/finance/upload-screenshot`, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        throw new Error('Error al procesar la captura con IA.');
      }

      const data = await res.json();
      setScanResult(data);
      
      // Populate fields for confirmation
      setAmountInput(String(Math.abs(data.amount))); // Keep absolute in inputs
      setConceptInput(data.concept);
      setCategoryInput(data.category || 'Otros');
      setDateInput(data.date ? data.date.split('T')[0] : new Date().toISOString().split('T')[0]);
      
      setShowConfirmModal(true);
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error al escanear archivo.');
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUploadScreenshot(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUploadScreenshot(e.dataTransfer.files[0]);
    }
  };

  // Submit confirmed transaction (gasto is negative, ingreso is positive)
  const handleConfirmTransaction = async (e: React.FormEvent, forceExpense: boolean = true) => {
    e.preventDefault();
    setSavingTx(true);
    setFeedbackMsg('');

    // Let's decide sign based on whether it is an expense (gasto) or income (ingreso)
    // If saving manual or confirming, verify if the user set a minus sign, otherwise force negative for expense
    let finalAmount = parseFloat(amountInput);
    if (isNaN(finalAmount)) {
      setFeedbackMsg('Monto inválido.');
      setSavingTx(false);
      return;
    }

    if (forceExpense && finalAmount > 0) {
      finalAmount = -finalAmount;
    }

    try {
      const res = await fetch(`${API_URL}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: finalAmount,
          concept: conceptInput,
          category: categoryInput,
          date: new Date(dateInput).toISOString()
        })
      });

      if (!res.ok) {
        throw new Error('Error al registrar la transacción.');
      }

      setFeedbackMsg('✅ Transacción registrada con éxito.');
      setShowConfirmModal(false);
      setScanResult(null);
      
      // Clear forms
      setAmountInput('');
      setConceptInput('');
      setCategoryInput('Otros');

      // Fetch fresh data
      fetchTransactions();
      fetchFinancialGoals();

      // Trigger global profile balance update in header
      window.dispatchEvent(new Event('profile-updated'));
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error de red.');
    } finally {
      setSavingTx(false);
    }
  };

  const formatCLP = (val: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Group transaction expenses for category breakdown donut chart
  const expenseTransactions = transactions.filter(t => t.amount < 0);
  const incomeTransactions = transactions.filter(t => t.amount > 0);
  
  const categoryDataMap = expenseTransactions.reduce<Record<string, number>>((acc, t) => {
    const cat = t.sender || 'Otros'; // sender stores category
    acc[cat] = (acc[cat] || 0) + Math.abs(t.amount);
    return acc;
  }, {});

  const chartData = Object.entries(categoryDataMap).map(([name, value]) => ({
    name,
    value
  }));

  const netBalance = transactions.reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* OCR Screenshot Scanner & Manual Registration */}
      <div className="lg:col-span-1 space-y-6">
        
        {/* Scanner Panel */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden flex flex-col min-h-[300px] justify-between">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-indigo-600 to-transparent"></div>
          
          <div>
            <h2 className="text-lg font-bold mb-1 text-slate-800 flex items-center gap-2 font-cyber">
              <Scan className="text-indigo-600" size={20} /> ESCÁNER DE BOLETAS
            </h2>
            <p className="text-[10px] text-slate-400 font-medium mb-4 uppercase tracking-wider">
              CARGA CAPTURA DE MERCADO PAGO / BANCO
            </p>
          </div>

          {/* Upload Drop Zone */}
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition relative overflow-hidden ${
              isDragOver 
                ? 'border-indigo-500 bg-indigo-50/40' 
                : 'border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50'
            }`}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            {scanning ? (
              <div className="space-y-3 relative w-full h-full flex flex-col items-center justify-center py-4">
                {/* Laser animation bar */}
                <motion.div
                  initial={{ y: -30 }}
                  animate={{ y: [ -20, 80, -20] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  className="absolute left-4 right-4 h-[2px] bg-indigo-500 shadow-[0_0_10px_#4f46e5] z-10"
                />
                <RefreshCw className="animate-spin text-indigo-600 mb-1" size={32} />
                <span className="text-xs font-semibold text-slate-600 font-cyber">Escaneando con IA...</span>
                <p className="text-[9px] text-slate-400">Analizando montos, concepto y comercio</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto border border-indigo-100 shadow-sm">
                  <UploadCloud size={20} />
                </div>
                <span className="text-xs font-bold text-slate-700 block">Selecciona o arrastra una imagen</span>
                <p className="text-[9px] text-slate-400 max-w-[180px] mx-auto">Soporta PNG, JPG de Mercado Pago o transferencias</p>
              </div>
            )}
          </div>

          {feedbackMsg && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[10px] text-indigo-600 font-mono mt-4 text-center">
              {feedbackMsg}
            </div>
          )}
        </div>

        {/* Quick Manual Entry Form */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-slate-400 to-transparent"></div>
          
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-1.5 font-cyber">
            <Plus className="text-slate-500" size={16} /> Registrar Gasto Manual
          </h3>

          <form onSubmit={(e) => handleConfirmTransaction(e, true)} className="space-y-3.5">
            <div>
              <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Monto en CLP</label>
              <input
                type="number"
                placeholder="Monto"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                required
              />
            </div>
            
            <div>
              <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Concepto / Comercio</label>
              <input
                type="text"
                placeholder="Ej: Almuerzo Juan"
                value={conceptInput}
                onChange={(e) => setConceptInput(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Categoría</label>
                <select
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Fecha</label>
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingTx}
              className="w-full mt-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2 rounded-lg transition uppercase tracking-wider btn-elastic flex items-center justify-center gap-1.5"
            >
              <Check size={12} /> Registrar Gasto
            </button>
          </form>
        </div>

      </div>

      {/* Main Budget & Transaction Ledger */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Net Flow Overview & Category Donut Chart */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="md:col-span-1 space-y-4">
            <div className="glass-panel p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between h-[115px]">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-500"></div>
              <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Flujo Financiero Neto</span>
              <span className={`text-xl font-bold font-cyber mt-2 tracking-tight ${netBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {formatCLP(netBalance)}
              </span>
              <span className="text-[8px] text-slate-400 font-mono mt-1">Suma de ingresos y egresos</span>
            </div>

            <div className="glass-panel p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between h-[115px]">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-emerald-500"></div>
              <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Metas Financieras</span>
              <span className="text-xl font-bold text-slate-800 font-cyber mt-2 tracking-tight">
                {financialGoals.length} <span className="text-xs text-slate-400 font-normal">Objetivo(s)</span>
              </span>
              <span className="text-[8px] text-slate-400 font-mono mt-1">Metas con asignación activa</span>
            </div>
          </div>

          {/* Donut Chart */}
          <div className="md:col-span-2 glass-panel p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between h-[246px]">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-cyan-500 to-indigo-500"></div>
            <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider mb-2">Desglose de Gastos por Categoría</span>
            
            <div className="flex-1 flex items-center justify-between">
              {chartData.length === 0 ? (
                <p className="text-xs text-slate-400 text-center w-full py-8">Registra un gasto para ver el gráfico.</p>
              ) : (
                <>
                  <div className="w-[140px] h-[140px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#64748b'} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: any) => formatCLP(Number(value))}
                          contentStyle={{ fontSize: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Chart Legend */}
                  <div className="flex-1 pl-4 grid grid-cols-2 gap-x-2 gap-y-1.5 max-h-[150px] overflow-y-auto">
                    {chartData.map((entry, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-[10px]">
                        <span 
                          className="w-2.5 h-2.5 rounded-full shrink-0" 
                          style={{ backgroundColor: CATEGORY_COLORS[entry.name] || '#64748b' }}
                        ></span>
                        <span className="font-semibold text-slate-600 truncate">{entry.name}</span>
                        <span className="text-slate-400 ml-auto font-mono">{formatCLP(entry.value)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Financial Advice Widget */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-500"></div>
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3.5 flex items-center gap-1.5 font-cyber">
            <Coins className="text-indigo-600" size={16} /> 💡 Consejos de Ahorro (Regla del 20%)
          </h3>
          
          <div className="space-y-2.5">
            {incomeTransactions.length === 0 ? (
              <div className="p-4 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-400">
                <HelpCircle className="mx-auto text-slate-300 mb-1" size={20} />
                <span>No se han detectado ingresos extraordinarios.</span>
                <p className="text-[10px] text-slate-400 mt-0.5">El sistema te sugerirá ahorros en base a los depósitos que vayas registrando.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-600 mb-3">
                  Basado en la **Regla del 20% de ahorro** para tus depósitos entrantes:
                </p>
                <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1">
                  {incomeTransactions.slice(0, 3).map((t) => {
                    const adviceAmount = Math.round(t.amount * 0.2);
                    return (
                      <div key={t.id} className="flex justify-between items-center p-2.5 bg-indigo-50/50 border border-indigo-100 rounded-lg text-xs">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-700">Te sugerimos apartar {formatCLP(adviceAmount)}</p>
                          <p className="text-[10px] text-slate-400">Del ingreso de {formatCLP(t.amount)} por "{t.concept}"</p>
                        </div>
                        <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded font-mono">
                          Ahorrar 20%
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
        <div className="glass-panel p-5 rounded-2xl border border-slate-200">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 font-cyber">Estado de Metas de Ahorro</h3>
          <div className="space-y-4">
            {financialGoals.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No hay metas financieras activas. Agrega una en la pestaña Metas.</p>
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
                      <span>Asignación automática por categoría</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Transaction History Log */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 flex flex-col h-[280px]">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center justify-between font-cyber">
            <span>Historial de Transacciones</span>
            <span className="text-[10px] bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded font-mono font-normal">
              {transactions.length} items
            </span>
          </h3>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {transactions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-10">Ninguna transacción en el sistema.</p>
            ) : (
              transactions.map((t) => (
                <div key={t.id} className="flex justify-between items-center p-3 bg-slate-50/60 hover:bg-slate-100/50 rounded border border-slate-200 hover:border-indigo-300 transition duration-150">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-slate-700">{t.concept}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[9px] text-slate-400">
                        {new Date(t.date).toLocaleDateString('es-CL')}
                      </span>
                      <span 
                        className="text-[9px] px-1.5 py-0.2 rounded font-semibold"
                        style={{ 
                          backgroundColor: `${CATEGORY_COLORS[t.sender || 'Otros']}15`, // Light opacity background
                          color: CATEGORY_COLORS[t.sender || 'Otros']
                        }}
                      >
                        {t.sender || 'Otros'}
                      </span>
                    </div>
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

      {/* Confirmation & Resolving Ambiguity Dialog */}
      <AnimatePresence>
        {showConfirmModal && scanResult && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-800 font-cyber flex items-center gap-2">
                  <Sparkles className="text-indigo-600" size={16} /> 
                  {scanResult.isAmbiguous ? '❓ Resolver Gasto Detectado' : '⚡ Confirmar Transacción'}
                </h3>
                <button 
                  onClick={() => { setShowConfirmModal(false); setScanResult(null); }}
                  className="text-slate-400 hover:text-slate-600 transition"
                >
                  <X size={16} />
                </button>
              </div>

              {scanResult.isAmbiguous && (
                <div className="p-3 bg-indigo-50 border border-indigo-150 rounded-lg text-[11px] text-indigo-700 mb-4 leading-relaxed font-medium">
                  💡 <strong>Nacho</strong>, detectamos un gasto de <strong>{formatCLP(Math.abs(scanResult.amount))}</strong> en <strong>"{scanResult.concept}"</strong>, pero no estamos seguros de su categoría. ¿A cuál corresponde?
                </div>
              )}

              <form onSubmit={(e) => handleConfirmTransaction(e, true)} className="space-y-4">
                <div>
                  <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Concepto / Comercio</label>
                  <input
                    type="text"
                    value={conceptInput}
                    onChange={(e) => setConceptInput(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Monto en CLP</label>
                    <input
                      type="number"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1 tracking-wider">Fecha</label>
                    <input
                      type="date"
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase text-slate-400 font-bold mb-1.5 tracking-wider">Categoría</label>
                  
                  {/* Category Quick Tap Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((cat) => {
                      const isSelected = categoryInput === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryInput(cat)}
                          className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border transition-all duration-150 cursor-pointer ${
                            isSelected 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs' 
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => { setShowConfirmModal(false); setScanResult(null); }}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 rounded-lg transition uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <X size={12} /> Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={savingTx}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-lg transition uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5"
                  >
                    <Check size={12} /> {savingTx ? 'Confirmando...' : 'Confirmar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
