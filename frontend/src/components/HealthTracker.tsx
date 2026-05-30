import React, { useState, useEffect, useRef } from 'react';
import { Activity, Camera, Calendar, Trash2, Scale, Image as ImageIcon, X } from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface WeightLog {
  id: string;
  weight: number;
  date: string;
  note: string;
  photoUrl: string | null;
  createdAt: string;
}

export default function HealthTracker() {
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [activePhotoUrl, setActivePhotoUrl] = useState<string | null>(null);
  const BACKEND_URL = import.meta.env.VITE_API_URL || (window.location.port ? `${window.location.protocol}//${window.location.hostname}:3001` : 'https://nachoapp-backend.onrender.com');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const API_URL = BACKEND_URL + '/api';

  useEffect(() => {
    fetchWeights();
  }, []);

  const fetchWeights = async () => {
    try {
      const res = await fetch(`${API_URL}/weights`);
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error('Error fetching weights:', err);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleClearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weight || !date) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('weight', weight);
      formData.append('date', date);
      formData.append('note', note);
      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const res = await fetch(`${API_URL}/weights`, {
        method: 'POST',
        body: formData,
      });

      const newLog = await res.json();
      setLogs([...logs, newLog].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      
      // Reset Form
      setWeight('');
      setNote('');
      handleClearPhoto();
    } catch (err) {
      console.error('Error logging weight:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    if (!confirm('¿Eliminar este registro de peso permanentemente?')) return;
    try {
      await fetch(`${API_URL}/weights/${id}`, { method: 'DELETE' });
      setLogs(logs.filter((log) => log.id !== id));
    } catch (err) {
      console.error('Error deleting log:', err);
    }
  };

  // Recharts Chart custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-slate-200 p-3 rounded-lg shadow-md text-xs text-slate-700">
          <p className="text-indigo-600 font-bold font-cyber mb-1">{data.date}</p>
          <p className="text-slate-800 font-medium"><span className="text-slate-400 font-normal">Peso:</span> {data.weight} kg</p>
          {data.note && (
            <p className="text-slate-500 text-[10px] mt-1 leading-snug truncate max-w-[180px] italic">
              "{data.note}"
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Logger Form */}
      <div className="lg:col-span-1 glass-panel p-6 rounded-lg relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-indigo-600 to-transparent"></div>
        
        <h2 className="text-lg font-bold mb-6 text-slate-800 flex items-center gap-2 font-cyber">
          <Scale className="text-indigo-600" size={20} /> REGISTRO DE PESO
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Peso Corporal (kg)</label>
            <input
              type="number"
              step="0.05"
              required
              placeholder="79.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full border border-slate-200 rounded p-2.5 text-xs focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Fecha</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-slate-200 rounded p-2.5 text-xs focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Notas / Comentarios</label>
            <textarea
              rows={2}
              placeholder="Ej. Ayuno prolongado, post entrenamiento..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full border border-slate-200 rounded p-2.5 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Photo upload container */}
          <div>
            <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Foto de Progreso</label>
            
            {!photoPreview ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-lg p-5 text-center cursor-pointer bg-slate-50/50 hover:bg-slate-100/50 transition duration-150 flex flex-col items-center justify-center gap-2"
              >
                <Camera className="text-slate-400 hover:text-indigo-600" size={24} />
                <span className="text-xs text-slate-500">Seleccionar Imagen</span>
                <span className="text-[10px] text-slate-400">PNG, JPG de progreso físico</span>
              </div>
            ) : (
              <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 p-2">
                <img 
                  src={photoPreview} 
                  alt="Vista previa" 
                  className="w-full h-36 object-cover rounded-md"
                />
                <button
                  type="button"
                  onClick={handleClearPhoto}
                  className="absolute top-3 right-3 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md transition duration-100"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoChange}
              accept="image/*"
              className="hidden"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold font-cyber py-2.5 rounded transition btn-elastic uppercase tracking-wider"
          >
            {submitting ? 'Guardando...' : 'Guardar Pesaje'}
          </button>
        </form>
      </div>

      {/* Interactive Graph & Timeline */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Interactive Line Chart */}
        <div className="glass-panel p-6 rounded-lg">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-5 font-cyber flex items-center gap-2">
            <Activity size={15} className="text-indigo-600" /> Gráfico de Tendencia
          </h3>
          
          <div className="w-full h-[220px] font-mono text-xs">
            {logs.length < 2 ? (
              <div className="w-full h-full flex justify-center items-center text-slate-400">
                Agrega al menos 2 registros de peso para trazar la tendencia.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={logs} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#94a3b8" 
                    tickFormatter={(tick) => tick.substring(5)} 
                  />
                  <YAxis 
                    stroke="#94a3b8" 
                    domain={['dataMin - 1', 'dataMax + 1']} 
                    tickSize={5}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="#4f46e5" 
                    strokeWidth={2}
                    activeDot={{ r: 5, fill: '#4f46e5', stroke: '#ffffff', strokeWidth: 2 }}
                    dot={{ r: 4, fill: '#ffffff', stroke: '#4f46e5', strokeWidth: 1.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Timeline Log History */}
        <div className="glass-panel p-6 rounded-lg">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 font-cyber">
            Historial de Progreso
          </h3>
          
          <div className="space-y-3.5 max-h-[260px] overflow-y-auto pr-1">
            {logs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-10 font-mono">Historial vacío. Registra tu primer pesaje.</p>
            ) : (
              [...logs].reverse().map((log) => (
                <div 
                  key={log.id} 
                  className="flex gap-4 p-3 bg-slate-50/50 rounded-lg border border-slate-200 hover:border-indigo-300 transition duration-150 items-center justify-between"
                >
                  <div className="flex gap-4 items-center">
                    {/* Weight Metric Badge */}
                    <div className="bg-slate-100 border border-slate-200 rounded-lg p-2 text-center min-w-[70px]">
                      <span className="block text-sm font-bold font-mono text-indigo-600">
                        {log.weight}
                      </span>
                      <span className="block text-[8px] text-slate-400 font-mono font-bold uppercase">kg</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Calendar size={10} className="text-slate-400" />
                        <span className="text-xs font-mono text-slate-700 font-semibold">{log.date}</span>
                      </div>
                      <p className="text-xs text-slate-500 italic">
                        {log.note ? `"${log.note}"` : 'Sin comentarios'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Thumbnail picture */}
                    {log.photoUrl && (
                      <button 
                        onClick={() => setActivePhotoUrl(`${BACKEND_URL}${log.photoUrl}`)}
                        className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 hover:border-indigo-500 transition flex-shrink-0 relative group"
                      >
                        <img 
                          src={`${BACKEND_URL}${log.photoUrl}`} 
                          alt="Progreso" 
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-100">
                          <ImageIcon size={12} className="text-white" />
                        </div>
                      </button>
                    )}

                    <button 
                      onClick={() => handleDeleteLog(log.id)}
                      className="text-slate-400 hover:text-rose-600 transition p-1.5 rounded hover:bg-slate-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {activePhotoUrl && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="relative glass-panel max-w-lg w-full rounded-lg border border-slate-200 overflow-hidden shadow-xl">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-500"></div>
            
            <div className="p-3.5 bg-slate-50 flex justify-between items-center border-b border-slate-200">
              <span className="text-xs font-cyber text-slate-700 tracking-wide">FOTO DE PROGRESO</span>
              <button 
                onClick={() => setActivePhotoUrl(null)}
                className="text-slate-400 hover:text-slate-700 transition p-1 hover:bg-slate-200 rounded"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-2 bg-slate-100 flex items-center justify-center">
              <img 
                src={activePhotoUrl} 
                alt="Progreso en pantalla completa" 
                className="max-h-[70vh] w-auto object-contain rounded-md"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
