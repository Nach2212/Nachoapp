import { useState, useEffect } from 'react';
import { Cpu, Terminal, RefreshCw, X, MessageSquare } from 'lucide-react';

export default function PepTalkAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [typedMessage, setTypedMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [pulseColor, setPulseColor] = useState('indigo'); // 'indigo' or 'emerald'

  const BACKEND_URL = import.meta.env.VITE_API_URL || (window.location.port ? `${window.location.protocol}//${window.location.hostname}:3001` : 'https://nachoapp-backend.onrender.com');
  const API_URL = BACKEND_URL + '/api';

  useEffect(() => {
    fetchPepTalk();
  }, []);

  useEffect(() => {
    if (!message) return;
    
    // Typewriter effect
    let index = 0;
    setTypedMessage('');
    const interval = setInterval(() => {
      setTypedMessage((prev) => prev + message.charAt(index));
      index++;
      if (index >= message.length) {
        clearInterval(interval);
      }
    }, 12);

    return () => clearInterval(interval);
  }, [message]);

  const fetchPepTalk = async () => {
    setLoading(true);
    setPulseColor('emerald');
    try {
      const res = await fetch(`${API_URL}/peptalk`);
      const data = await res.json();
      setMessage(data.message || 'SISTEMA ERROR: Falló análisis de métricas.');
    } catch (err) {
      console.error('Error fetching pep talk:', err);
      setMessage('⚠️ ERROR DE ENLACE COGNITIVO. Verifica que el servidor backend esté en ejecución.');
    } finally {
      setLoading(false);
      setPulseColor('indigo');
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className={`w-14 h-14 rounded-full bg-white border-2 flex items-center justify-center cursor-pointer shadow-md hover:scale-105 active:scale-95 transition-all duration-300 relative ${
            pulseColor === 'indigo' ? 'border-indigo-600 animate-pulse-cyan' : 'border-emerald-500 animate-pulse-green'
          }`}
        >
          <Cpu className={pulseColor === 'indigo' ? 'text-indigo-600' : 'text-emerald-500'} size={24} />
          {/* Unread indicator */}
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
          </span>
        </button>
      )}

      {/* Floating Chat Console */}
      {isOpen && (
        <div className="w-80 sm:w-96 glass-panel rounded-xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-indigo-600 p-3.5 flex justify-between items-center text-white">
            <div className="flex items-center gap-2 text-xs font-bold font-cyber tracking-wider">
              <Terminal size={14} />
              <span>ASISTENTE RECOMENDADOR</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-indigo-100 hover:text-white transition p-1 hover:bg-indigo-700/50 rounded-lg"
            >
              <X size={15} />
            </button>
          </div>

          {/* Chat / Console Content Screen */}
          <div className="p-4 bg-slate-50 h-52 overflow-y-auto flex flex-col justify-between text-xs leading-relaxed text-slate-800">
            <div>
              <div className="text-slate-400 mb-2 flex justify-between font-mono text-[9px]">
                <span>[INFORME FINANCIERO Y BIOMÉTRICO]</span>
                <span>ACTIVO</span>
              </div>
              
              {loading ? (
                <div className="text-indigo-600 flex items-center gap-2 font-medium">
                  <RefreshCw className="animate-spin" size={12} />
                  <span>Escaneando correos de ingresos y bitácoras de peso...</span>
                </div>
              ) : (
                <div className="text-slate-800 font-medium whitespace-pre-line">
                  {typedMessage}
                  <span className="animate-pulse ml-0.5 text-indigo-600">|</span>
                </div>
              )}
            </div>

            <div className="text-[9px] text-slate-400 border-t border-slate-200 pt-2 mt-4 flex justify-between font-mono">
              <span>IA: Gemini-1.5-Flash</span>
              <span>Análisis de Gastos</span>
            </div>
          </div>

          {/* Actions Footer */}
          <div className="p-2.5 bg-white border-t border-slate-200 flex justify-end gap-2">
            <button
              onClick={fetchPepTalk}
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold font-cyber px-4 py-2 rounded-lg transition btn-elastic uppercase tracking-wider flex items-center gap-1.5 shadow-sm"
            >
              <MessageSquare size={12} /> Diagnosticar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
