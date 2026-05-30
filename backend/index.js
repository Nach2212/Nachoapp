import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

import { 
  suggestActionPlan, 
  generatePepTalk,
  parseTransactionScreenshot
} from './services/gemini.js';

import {
  getGoals,
  saveGoal,
  updateGoal,
  deleteGoal,
  getWeights,
  saveWeight,
  deleteWeight,
  getTransactions,
  saveTransactions,
  getAppConfig,
  saveAppConfig,
  getProfile,
  saveProfile
} from './services/db.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Setup static uploads folder
const uploadsDir = path.resolve('uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Multer Config for upload progress photo
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'progress-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// ==========================================
// API ROUTES: GOALS
// ==========================================

// GET /api/goals
app.get('/api/goals', async (req, res) => {
  try {
    const goals = await getGoals();
    res.json(goals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/goals (Create Goal with AI suggestPlan)
app.post('/api/goals', async (req, res) => {
  try {
    const { title, description, type, targetAmount } = req.body;
    if (!title || !type) {
      return res.status(400).json({ error: 'Title and type are required' });
    }

    // Call Gemini API to generate the Checklist Plan
    const checklist = await suggestActionPlan(title, description || '', type);

    const newGoal = {
      id: `goal-${uuidv4()}`,
      title,
      description: description || '',
      type,
      targetAmount: type === 'financial' ? Number(targetAmount) || 0 : 0,
      currentAmount: 0,
      checklist,
      createdAt: new Date().toISOString()
    };

    const saved = await saveGoal(newGoal);
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/goals/:id (Update amounts or details)
app.put('/api/goals/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { currentAmount, title, description, targetAmount } = req.body;
    
    const fields = {};
    if (currentAmount !== undefined) fields.currentAmount = Number(currentAmount);
    if (title !== undefined) fields.title = title;
    if (description !== undefined) fields.description = description;
    if (targetAmount !== undefined) fields.targetAmount = Number(targetAmount);

    const updated = await updateGoal(id, fields);
    if (!updated) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/goals/:id/checklist/:itemId/toggle (Toggle checklist tasks)
app.post('/api/goals/:id/checklist/:itemId/toggle', async (req, res) => {
  try {
    const { id, itemId } = req.params;
    
    const goals = await getGoals();
    const goal = goals.find(g => g.id === id);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    const checkItem = goal.checklist.find(c => c.id === itemId);
    if (!checkItem) {
      return res.status(404).json({ error: 'Checklist item not found' });
    }

    checkItem.completed = !checkItem.completed;
    
    const updated = await updateGoal(id, { checklist: goal.checklist });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/goals/:id (Remove a goal)
app.delete('/api/goals/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await deleteGoal(id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// API ROUTES: NUTRITION & HEALTH
// ==========================================

// GET /api/weights
app.get('/api/weights', async (req, res) => {
  try {
    const weights = await getWeights();
    // Return sorted weights by date
    const sorted = [...weights].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/weights (Add Weight Log with optional Photo Upload)
app.post('/api/weights', upload.single('photo'), async (req, res) => {
  try {
    const { weight, date, note } = req.body;
    if (!weight || !date) {
      return res.status(400).json({ error: 'Weight and date are required' });
    }

    let photoUrl = null;
    if (req.file) {
      photoUrl = `/uploads/${req.file.filename}`;
    }

    const newWeight = {
      id: `w-${uuidv4()}`,
      weight: Number(weight),
      date,
      note: note || '',
      photoUrl,
      createdAt: new Date().toISOString()
    };

    const saved = await saveWeight(newWeight);
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/weights/:id (Remove weight entry)
app.delete('/api/weights/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // deleteWeight returns photo_url if exists
    const photoUrl = await deleteWeight(id);
    if (photoUrl) {
      const filename = photoUrl.replace('/uploads/', '');
      const filepath = path.join(uploadsDir, filename);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// API ROUTES: GMAIL & TRANSACTIONS
// ==========================================

// GET /api/transactions
app.get('/api/transactions', async (req, res) => {
  try {
    const txs = await getTransactions();
    res.json(txs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const uploadMemory = multer({ storage: multer.memoryStorage() });

// GET /api/profile
app.get('/api/profile', async (req, res) => {
  try {
    const profile = await getProfile();
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profile
app.post('/api/profile', async (req, res) => {
  try {
    const { availableMoney, savedMoney, isOnboarded } = req.body;
    const profile = {
      availableMoney: Number(availableMoney) || 0,
      savedMoney: Number(savedMoney) || 0,
      isOnboarded: isOnboarded !== undefined ? isOnboarded : true
    };
    await saveProfile(profile);
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/finance/upload-screenshot
app.post('/api/finance/upload-screenshot', uploadMemory.single('screenshot'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No screenshot file uploaded' });
    }
    const parsed = await parseTransactionScreenshot(req.file.buffer, req.file.mimetype);
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/transactions
app.post('/api/transactions', async (req, res) => {
  try {
    const { amount, concept, category, date } = req.body;
    if (amount === undefined || !concept) {
      return res.status(400).json({ error: 'Amount and concept are required' });
    }

    const tx = {
      id: `t-${uuidv4()}`,
      emailId: `manual-${uuidv4()}`,
      amount: Number(amount),
      date: date || new Date().toISOString(),
      concept,
      sender: category || 'Otros' // store category inside sender to keep DB compatibility
    };

    await saveTransactions([tx]);

    // Update Profile Balance
    const profile = await getProfile();
    profile.availableMoney += tx.amount;

    // Check if it matches a financial goal
    const goals = await getGoals();
    for (const goal of goals) {
      if (goal.type === 'financial') {
        const titleKeywords = goal.title.toLowerCase().split(' ');
        const conceptLower = tx.concept.toLowerCase();
        const categoryLower = (category || '').toLowerCase();
        
        const isMatched = titleKeywords.some(keyword => keyword.length > 3 && (conceptLower.includes(keyword) || categoryLower.includes(keyword)));
        
        if (isMatched) {
          // If transaction amount is negative (spending cash to feed saving goal)
          let fundingChange = -tx.amount;
          if (tx.amount > 0) {
            fundingChange = -tx.amount;
          }
          
          const newAmount = Math.max(0, Math.min(goal.targetAmount, goal.currentAmount + fundingChange));
          const diff = newAmount - goal.currentAmount;
          if (diff !== 0) {
            await updateGoal(goal.id, { currentAmount: newAmount });
            profile.savedMoney += diff;
          }
        }
      }
    }

    await saveProfile(profile);

    res.status(201).json({ success: true, transaction: tx, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// API ROUTES: AI COACH / PEP TALK
// ==========================================

// GET /api/peptalk
app.get('/api/peptalk', async (req, res) => {
  try {
    const talk = await generatePepTalk();
    res.json(talk);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`================================================`);
  console.log(`🤖 NachoApp backend operational on port ${PORT}`);
  console.log(`💻 Serving uploads static folder at http://localhost:${PORT}/uploads`);
  console.log(`================================================`);
});
