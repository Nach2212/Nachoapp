import React, { useState, useEffect } from 'react';
import { Target, Compass, Circle, CheckCircle, Plus, Trash2, Edit2, Loader, Save } from 'lucide-react';

interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

interface Goal {
  id: string;
  title: string;
  description: string;
  type: 'financial' | 'sports';
  targetAmount: number;
  currentAmount: number;
  checklist: ChecklistItem[];
  createdAt: string;
}

export default function GoalsManager() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<'financial' | 'sports'>('financial');
  const [newTarget, setNewTarget] = useState('');

  // Editing current funding state
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editingAmount, setEditingAmount] = useState('');

  const BACKEND_URL = import.meta.env.VITE_API_URL || (window.location.port ? `${window.location.protocol}//${window.location.hostname}:3001` : 'https://nachoapp-backend.onrender.com');
  const API_URL = BACKEND_URL + '/api';

  useEffect(() => {
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/goals`);
      const data = await res.json();
      setGoals(data);
    } catch (err) {
      console.error('Error fetching goals:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChecklist = async (goalId: string, itemId: string) => {
    try {
      const res = await fetch(`${API_URL}/goals/${goalId}/checklist/${itemId}/toggle`, {
        method: 'POST'
      });
      const updatedGoal = await res.json();
      setGoals(goals.map(g => g.id === goalId ? updatedGoal : g));
    } catch (err) {
      console.error('Error toggling checklist item:', err);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCreating(true);
    try {
      const res = await fetch(`${API_URL}/goals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          description: newDesc,
          type: newType,
          targetAmount: newType === 'financial' ? Number(newTarget) || 0 : 0
        })
      });
      const data = await res.json();
      setGoals([...goals, data]);
      
      // Reset Form
      setNewTitle('');
      setNewDesc('');
      setNewType('financial');
      setNewTarget('');
      setShowForm(false);
    } catch (err) {
      console.error('Error creating goal:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta meta y todo su plan de acción?')) return;
    try {
      await fetch(`${API_URL}/goals/${id}`, { method: 'DELETE' });
      setGoals(goals.filter(g => g.id !== id));
    } catch (err) {
      console.error('Error deleting goal:', err);
    }
  };

  const handleStartEditAmount = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setEditingAmount(String(goal.currentAmount));
  };

  const handleSaveAmount = async (goalId: string) => {
    try {
      const res = await fetch(`${API_URL}/goals/${goalId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentAmount: Number(editingAmount) || 0 })
      });
      const updatedGoal = await res.json();
      setGoals(goals.map(g => g.id === goalId ? updatedGoal : g));
      setEditingGoalId(null);
    } catch (err) {
      console.error('Error updating amount:', err);
    }
  };

  const formatCLP = (val: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header action bar */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-800 font-cyber flex items-center gap-2">
            <Target className="text-indigo-600" size={20} /> METAS & PLANES CON IA
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-1">
            Desglosa tus objetivos financieros o deportivos en planes automáticos por Gemini.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-bold border border-indigo-200 px-4 py-2 rounded font-cyber transition btn-elastic flex items-center gap-2 uppercase tracking-wider animate-pulse-cyan"
        >
          <Plus size={14} /> Nueva Meta
        </button>
      </div>

      {/* Goal creation Form */}
      {showForm && (
        <div className="glass-panel p-6 rounded-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-500"></div>
          <h3 className="text-xs font-bold text-slate-800 uppercase font-cyber mb-4">Configurar Meta Inteligente</h3>
          
          <form onSubmit={handleCreateGoal} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Nombre de la Meta</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Maratón de Viña o Viaje a Alto Biobío"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Tipo de Meta</label>
                <select
                  value={newType}
                  onChange={(e: any) => setNewType(e.target.value)}
                  className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="financial">Financiera (Ahorro)</option>
                  <option value="sports">Deportiva (Físico/Salud)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Descripción / Contexto</label>
              <textarea
                rows={2}
                placeholder="Añade detalles para que la IA arme un plan de acción a tu medida..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            {newType === 'financial' && (
              <div>
                <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Monto Objetivo ($ CLP)</label>
                <input
                  type="number"
                  placeholder="450000"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-slate-200 text-slate-500 text-xs font-cyber rounded hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold font-cyber rounded transition btn-elastic flex items-center gap-2 uppercase tracking-wider shadow-sm"
              >
                {creating ? (
                  <>
                    <Loader className="animate-spin" size={14} /> Creando Plan con IA...
                  </>
                ) : (
                  'Crear Meta con Gemini'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex justify-center items-center py-20">
          <Loader className="animate-spin text-indigo-600" size={32} />
        </div>
      )}

      {/* Goals grid display */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.length === 0 ? (
            <div className="col-span-2 glass-panel p-10 text-center rounded-lg">
              <Compass className="mx-auto text-slate-300 mb-2" size={28} />
              <p className="text-xs font-mono text-slate-500">No hay metas activas cargadas en NachoApp.</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Haz clic en "Nueva Meta" para configurar una con sugerencias de IA.</p>
            </div>
          ) : (
            goals.map((goal) => {
              const completedCount = goal.checklist.filter((c) => c.completed).length;
              const totalCount = goal.checklist.length;
              const percent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
              const isFinancial = goal.type === 'financial';

              return (
                <div 
                  key={goal.id} 
                  className={`glass-panel p-5 rounded-lg transition-all duration-300 relative overflow-hidden flex flex-col justify-between hover:shadow-md border ${
                    isFinancial ? 'hover:border-indigo-300' : 'hover:border-emerald-300'
                  }`}
                >
                  {/* Accent top border */}
                  <div className={`absolute top-0 left-0 w-full h-[2px] ${
                    isFinancial ? 'bg-indigo-500' : 'bg-emerald-500'
                  }`}></div>

                  <div>
                    {/* Title and delete action */}
                    <div className="flex justify-between items-start mb-3">
                      <div className="space-y-1">
                        <span className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                          isFinancial ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {isFinancial ? 'Ahorro' : 'Entrenamiento'}
                        </span>
                        <h3 className="text-base font-bold text-slate-800 font-cyber mt-1.5">
                          {goal.title}
                        </h3>
                      </div>
                      <button 
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="text-slate-400 hover:text-rose-600 transition p-1.5 rounded hover:bg-slate-100"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <p className="text-xs text-slate-500 mb-4 leading-relaxed line-clamp-3">
                      {goal.description || 'Sin notas descriptivas.'}
                    </p>

                    {/* Financial details editing */}
                    {isFinancial && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Ahorro Actual:</span>
                          {editingGoalId === goal.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={editingAmount}
                                onChange={(e) => setEditingAmount(e.target.value)}
                                className="border border-indigo-500 text-xs font-mono text-indigo-600 rounded p-1 w-24 text-right bg-white"
                              />
                              <button 
                                onClick={() => handleSaveAmount(goal.id)}
                                className="bg-indigo-50 border border-indigo-200 text-indigo-600 rounded p-1"
                              >
                                <Save size={10} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold font-mono text-slate-800">
                                {formatCLP(goal.currentAmount)}
                              </span>
                              <button 
                                onClick={() => handleStartEditAmount(goal)}
                                className="text-slate-400 hover:text-indigo-600 transition"
                              >
                                <Edit2 size={10} />
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                          <span>Monto Objetivo:</span>
                          <span>{formatCLP(goal.targetAmount)}</span>
                        </div>
                      </div>
                    )}

                    {/* AI checklist display */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] uppercase font-cyber text-slate-400 tracking-wider">
                        Plan de Acción IA
                      </h4>
                      <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                        {goal.checklist.map((item) => (
                          <div 
                            key={item.id} 
                            onClick={() => handleToggleChecklist(goal.id, item.id)}
                            className="flex items-start gap-2.5 p-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:border-slate-400 hover:bg-slate-100 transition duration-150"
                          >
                            <span className="mt-0.5 flex-shrink-0">
                              {item.completed ? (
                                <CheckCircle size={14} className={isFinancial ? 'text-indigo-600' : 'text-emerald-600'} />
                              ) : (
                                <Circle size={14} className="text-slate-400" />
                              )}
                            </span>
                            <span className={`text-xs ${
                              item.completed ? 'line-through text-slate-400' : 'text-slate-700 font-medium'
                            }`}>
                              {item.text}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Checklist progress bar */}
                  <div className="mt-5 pt-3 border-t border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>Progreso: {completedCount}/{totalCount} completado</span>
                      <span>{percent.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          isFinancial ? 'bg-indigo-600' : 'bg-emerald-600'
                        }`} 
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
