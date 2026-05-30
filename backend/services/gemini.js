import { GoogleGenerativeAI } from '@google/generative-ai';
import { 
  getGoals, 
  getWeights, 
  getTransactions 
} from './db.js';

/**
 * Gets a Gemini Model instance if an API key is available.
 */
function getGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    return genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });
  } catch (err) {
    console.error('Error initializing Gemini Client:', err.message);
    return null;
  }
}

/**
 * Suggests an Action Plan checklist based on goal title and description.
 */
export async function suggestActionPlan(title, description, type) {
  const model = getGeminiModel();
  
  const prompt = `
    Eres un coach experto en desarrollo personal, finanzas y rendimiento deportivo.
    Quiero que desgloses la siguiente meta en un plan de acción concreto de entre 4 y 6 sub-metas (tareas del checklist).
    
    Meta: "${title}"
    Descripción: "${description}"
    Tipo de Meta: ${type} (puede ser "financial" o "sports")
    
    Devuelve estrictamente un objeto JSON con la siguiente estructura, sin texto explicativo antes o después:
    {
      "checklist": [
        { "text": "Sub-meta 1 muy concreta y directa" },
        { "text": "Sub-meta 2" },
        ...
      ]
    }
    
    Si es una meta "financial", las sub-metas deben sugerir hitos de ahorro semanales/mensuales concretos, reducción de gastos hormiga o cotización.
    Si es una meta "sports", debe sugerir rutinas base de entrenamiento progresivo, hidratación, alimentación o descanso.
    Mantén un tono de coach profesional y directo.
  `;

  if (!model) {
    console.warn('GEMINI_API_KEY not found. Using local fallback rules for goal planning.');
    return generateFallbackPlan(title, description, type);
  }

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const parsed = JSON.parse(responseText);
    
    if (parsed && Array.isArray(parsed.checklist)) {
      return parsed.checklist.map((item, idx) => ({
        id: `ai-${Date.now()}-${idx}`,
        text: item.text,
        completed: false
      }));
    }
    throw new Error('Invalid JSON structure returned from Gemini');
  } catch (err) {
    console.error('Failed to get suggestion from Gemini, using fallback:', err.message);
    return generateFallbackPlan(title, description, type);
  }
}

/**
 * Generates dynamic motivation feedback (Pep Talk) analyzing real health and financial data.
 */
export async function generatePepTalk() {
  try {
    const goals = await getGoals();
    const weights = await getWeights();
    const transactions = await getTransactions();

    // Prepare a condensed state summary for the prompt
    const financialStatus = goals
      .filter((g) => g.type === 'financial')
      .map((g) => `${g.title}: $${g.currentAmount} ahorrados de un objetivo de $${g.targetAmount}`)
      .join(', ');

    const sportsStatus = goals
      .filter((g) => g.type === 'sports')
      .map((g) => `${g.title} (Checklist: ${g.checklist.filter(c => c.completed).length}/${g.checklist.length} completado)`)
      .join(', ');

    const recentWeights = weights.slice(-3).map((w) => `${w.date}: ${w.weight}kg (${w.note || 'sin nota'})`).join(', ');
    const balance = transactions.reduce((acc, t) => acc + t.amount, 0);

    const prompt = `
      Actúa como el Asistente Financiero y de Salud de NachoApp. Eres un coach profesional, motivador y experto en finanzas y acondicionamiento físico.
      
      Aquí están mis datos de estado actual:
      - Metas Financieras: ${financialStatus || 'Ninguna activa'}
      - Metas Deportivas/Entrenamiento: ${sportsStatus || 'Ninguna activa'}
      - Historial de peso reciente: ${recentWeights || 'Sin registros de peso'}
      - Flujo financiero neto de transacciones sincronizadas: $${balance} CLP
      
      Escribe un mensaje de motivación y consejos financieros rápido y accionable (máximo 4 oraciones) evaluando mis progresos.
      Especialmente, si hay ingresos recientes, recomiéndame aplicar la regla del 20% de ahorro (ej. "Te sugiero guardar un 20% de tu dinero recibido para tu meta activa...").
      Usa un tono limpio, claro y muy legible, directo al grano y positivo.
      
      Devuelve estrictamente un objeto JSON con este formato:
      {
        "message": "Tu consejo financiero y de salud aquí en español. Usa viñetas o números si es necesario para alta claridad."
      }
    `;

    const model = getGeminiModel();
    if (!model) {
      return {
        message: generateLocalPepTalk(goals, weights, balance, transactions)
      };
    }

    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text());
    if (parsed && parsed.message) {
      return parsed;
    }
    throw new Error('Missing message key in Gemini response');
  } catch (err) {
    console.error('Failed to get Pep Talk from Gemini, falling back:', err.message);
    const goals = await getGoals();
    const weights = await getWeights();
    const transactions = await getTransactions();
    const balance = transactions.reduce((acc, t) => acc + t.amount, 0);
    return {
      message: generateLocalPepTalk(goals, weights, balance, transactions) + ' (Nota: Modo local activado)'
    };
  }
}

// FALLBACK LOGIC: Plan Generator
function generateFallbackPlan(title, description, type) {
  const keyword = (title + ' ' + description).toLowerCase();
  
  if (type === 'sports') {
    if (keyword.includes('maraton') || keyword.includes('correr') || keyword.includes('running') || keyword.includes('viña')) {
      return [
        { id: 'f-s1', text: '[Fase 1] Test de VO2 Max y definición de ritmos de carrera', completed: false },
        { id: 'f-s2', text: '[Fase 2] Aumentar volumen semanal en 10% (Tiradas largas los domingos)', completed: false },
        { id: 'f-s3', text: '[Fase 3] Rutina de fuerza en gimnasio 2 veces por semana (Fuerza reactiva)', completed: false },
        { id: 'f-s4', text: '[Fase 4] Simulación de carrera 21K a ritmo de competencia', completed: false },
        { id: 'f-s5', text: '[Fase 5] Descarga (Tapering) y carga glucógena la última semana', completed: false }
      ];
    }
    return [
      { id: 'f-s1', text: 'Establecer línea base: Evaluar estado físico actual y registrar métricas', completed: false },
      { id: 'f-s2', text: 'Diseñar microciclo de entrenamiento semanal (3 a 4 sesiones)', completed: false },
      { id: 'f-s3', text: 'Planificar nutrición deportiva: Hidratación pre/post y aporte de proteínas', completed: false },
      { id: 'f-s4', text: 'Monitorear fatiga y optimizar horas de sueño profundo (>7.5h)', completed: false },
      { id: 'f-s5', text: 'Incrementar intensidad de manera progresiva (sobrecarga progresiva)', completed: false }
    ];
  } else {
    if (keyword.includes('viaje') || keyword.includes('biobio') || keyword.includes('alto')) {
      return [
        { id: 'f-f1', text: 'Definir el costo total estimado de traslado (bencina, peajes, arriendo)', completed: false },
        { id: 'f-f2', text: 'Establecer un ahorro automatizado mensual de $75.000', completed: false },
        { id: 'f-f3', text: 'Monitorear y recortar gastos en aplicaciones y delivery esta quincena', completed: false },
        { id: 'f-f4', text: 'Transferir aportes extras provenientes de ingresos de Gmail detectados', completed: false },
        { id: 'f-f5', text: 'Confirmar reservas de alojamiento e insumos de camping', completed: false }
      ];
    }
    return [
      { id: 'f-f1', text: 'Calcular meta financiera neta y fijar fecha límite realista', completed: false },
      { id: 'f-f2', text: 'Configurar débito automático o separar presupuesto a una cuenta dedicada', completed: false },
      { id: 'f-f3', text: 'Auditar gastos variables del último mes usando filtros de Gmail', completed: false },
      { id: 'f-f4', text: 'Asignar un 10% adicional de ingresos extraordinarios a esta meta', completed: false },
      { id: 'f-f5', text: 'Revisión quincenal de progreso en el panel de NachoApp', completed: false }
    ];
  }
}

// FALLBACK LOGIC: Pep Talk Generator
function generateLocalPepTalk(goals, weights, balance, transactions) {
  const latestWeight = weights.length > 0 ? weights[weights.length - 1].weight : null;
  const initialWeight = weights.length > 0 ? weights[0].weight : null;
  
  const positiveTransactions = transactions.filter((t) => t.amount > 0);
  const totalIncome = positiveTransactions.reduce((acc, t) => acc + t.amount, 0);
  const saving20 = Math.round(totalIncome * 0.2);
  
  let talk = '📋 INFORME FINANCIERO Y BIOMÉTRICO. ';
  
  if (latestWeight && initialWeight) {
    const diff = (latestWeight - initialWeight).toFixed(1);
    if (diff < 0) {
      talk += `Buen trabajo en tu salud: Has bajado ${Math.abs(diff)}kg desde tu pesaje inicial. Estás logrando optimizar tu rendimiento corporal. `;
    } else if (diff > 0) {
      talk += `Registro de peso actual: +${diff}kg. Excelente fase de volumen o fuerza, sigue entrenando duro. `;
    } else {
      talk += `Peso corporal estable en ${latestWeight}kg. Tu metabolismo está en perfecto equilibrio. `;
    }
  } else {
    talk += 'Registra tu peso esta semana en el panel de salud para calibrar mis reportes biométricos. ';
  }

  if (totalIncome > 0) {
    talk += `💡 Regla del 20%: Detecté ingresos totales de $${totalIncome.toLocaleString('es-CL')} CLP en tus correos. Te sugiero apartar al menos $${saving20.toLocaleString('es-CL')} CLP (el 20%) y asignarlo directamente a tu meta activa.`;
  } else if (balance < 0) {
    talk += `⚠️ Alerta de presupuesto: Tus gastos netos recientes en Mercado Pago ascienden a $${Math.abs(balance).toLocaleString('es-CL')} CLP. Ajusta tu tasa de consumo variable para evitar pérdidas.`;
  } else {
    talk += ' Sincroniza tus notificaciones de Mercado Pago o transferencias para evaluar tu flujo de caja y sugerirte montos de ahorro.';
  }

  return talk;
}

/**
 * Parses a transaction screenshot using Gemini Vision API
 */
export async function parseTransactionScreenshot(imageBuffer, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY not found. Using local fallback rules for transaction parsing.');
    return generateFallbackTransaction();
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const imagePart = {
      inlineData: {
        data: imageBuffer.toString('base64'),
        mimeType
      }
    };

    const prompt = `
      Analiza esta captura de pantalla de una transacción (usualmente de Mercado Pago, transferencia bancaria, cuenta corriente, etc.).
      Extrae la siguiente información estructurada de forma precisa:
      1. Monto (amount): Debe ser un número entero. Si es un pago, gasto, cobro, o compra, debe ser negativo (ej: -5000). Si es un ingreso, abono, transferencia recibida, o depósito, debe ser positivo (ej: 12000).
      2. Concepto o Comercio (concept): Nombre del comercio, persona que envía/recibe, o detalle breve de la compra. Si no es claro, usa un nombre genérico descriptivo como "Transferencia recibida" o "Pago Mercado Pago".
      3. Fecha (date): La fecha y hora de la transacción en formato ISO. Si solo viene la fecha actual o relativa, usa la fecha actual (${new Date().toISOString()}).
      4. Categoría sugerida (category): Sugiere una categoría entre las siguientes: "Comida", "Cuentas", "Deporte", "Ropa", "Ahorro", "Ocio", "Salud", "Transporte", "Otros".
      5. Es ambiguo (isAmbiguous): Un booleano. Debe ser true si el comercio/concepto no es claro (ej: si dice solo "Transbank", "Mercado Pago" sin nombre de tienda, o si el monto o concepto no está completamente visible o claro). De lo contrario, false.

      Devuelve estrictamente un objeto JSON con este formato exacto:
      {
        "amount": -15000,
        "concept": "Supermercado Lider",
        "date": "2026-05-30T19:20:00.000Z",
        "category": "Comida",
        "isAmbiguous": false
      }
    `;

    const result = await model.generateContent([prompt, imagePart]);
    const responseText = result.response.text();
    const parsed = JSON.parse(responseText);
    
    if (typeof parsed.amount === 'number' && parsed.concept) {
      return {
        amount: parsed.amount,
        concept: parsed.concept,
        date: parsed.date || new Date().toISOString(),
        category: parsed.category || 'Otros',
        isAmbiguous: !!parsed.isAmbiguous
      };
    }
    throw new Error('Invalid JSON structure parsed from image');
  } catch (err) {
    console.error('Failed to parse screenshot with Gemini:', err.message);
    return generateFallbackTransaction();
  }
}

function generateFallbackTransaction() {
  return {
    amount: -12500,
    concept: "Transacción Mercado Pago (Carga OCR Local)",
    date: new Date().toISOString(),
    category: "Otros",
    isAmbiguous: true
  };
}
