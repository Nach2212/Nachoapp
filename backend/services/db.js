import fs from 'fs';
import path from 'path';
import pg from 'pg';

const dbJsonPath = path.resolve('database.json');
const isProduction = !!process.env.DATABASE_URL;

let pgPool = null;

if (isProduction) {
  console.log('🔌 Cloud database detected. Initializing PostgreSQL pool...');
  pgPool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    }
  });

  // Run migrations to ensure tables exist
  initializePostgresSchema();
}

/**
 * Initializes Postgres Tables if they do not exist.
 */
async function initializePostgresSchema() {
  const client = await pgPool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS config (
        key VARCHAR(50) PRIMARY KEY,
        value TEXT
      );
      CREATE TABLE IF NOT EXISTS goals (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        type VARCHAR(50) NOT NULL,
        target_amount NUMERIC DEFAULT 0,
        current_amount NUMERIC DEFAULT 0,
        checklist JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS weights (
        id VARCHAR(100) PRIMARY KEY,
        weight NUMERIC NOT NULL,
        date DATE NOT NULL,
        note TEXT,
        photo_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS transactions (
        id VARCHAR(100) PRIMARY KEY,
        email_id VARCHAR(100) UNIQUE,
        amount NUMERIC NOT NULL,
        date TIMESTAMP WITH TIME ZONE NOT NULL,
        concept VARCHAR(255),
        sender VARCHAR(255)
      );
    `);
    console.log('✅ PostgreSQL schemas checked/created successfully.');
  } catch (err) {
    console.error('❌ Error executing database migrations:', err.message);
  } finally {
    client.release();
  }
}

// Helper to read local JSON DB
function readJsonDB() {
  if (!fs.existsSync(dbJsonPath)) {
    fs.writeFileSync(dbJsonPath, JSON.stringify({ goals: [], weights: [], transactions: [], config: {} }, null, 2));
  }
  return JSON.parse(fs.readFileSync(dbJsonPath, 'utf8'));
}

// Helper to write local JSON DB
function writeJsonDB(data) {
  fs.writeFileSync(dbJsonPath, JSON.stringify(data, null, 2), 'utf8');
}

// =========================================================
// INTERFACE METHODS
// =========================================================

export async function getGoals() {
  if (isProduction) {
    const res = await pgPool.query('SELECT * FROM goals ORDER BY created_at ASC');
    return res.rows.map(r => ({
      id: r.id,
      title: r.title,
      description: r.description,
      type: r.type,
      targetAmount: Number(r.target_amount),
      currentAmount: Number(r.current_amount),
      checklist: typeof r.checklist === 'string' ? JSON.parse(r.checklist) : r.checklist,
      createdAt: r.created_at
    }));
  } else {
    return readJsonDB().goals || [];
  }
}

export async function saveGoal(goal) {
  if (isProduction) {
    await pgPool.query(
      `INSERT INTO goals (id, title, description, type, target_amount, current_amount, checklist, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [goal.id, goal.title, goal.description, goal.type, goal.targetAmount, goal.currentAmount, JSON.stringify(goal.checklist), goal.createdAt]
    );
    return goal;
  } else {
    const db = readJsonDB();
    db.goals.push(goal);
    writeJsonDB(db);
    return goal;
  }
}

export async function updateGoal(id, fields) {
  if (isProduction) {
    const setClauses = [];
    const values = [];
    let idx = 1;

    if (fields.currentAmount !== undefined) {
      setClauses.push(`current_amount = $${idx++}`);
      values.push(fields.currentAmount);
    }
    if (fields.title !== undefined) {
      setClauses.push(`title = $${idx++}`);
      values.push(fields.title);
    }
    if (fields.description !== undefined) {
      setClauses.push(`description = $${idx++}`);
      values.push(fields.description);
    }
    if (fields.targetAmount !== undefined) {
      setClauses.push(`target_amount = $${idx++}`);
      values.push(fields.targetAmount);
    }
    if (fields.checklist !== undefined) {
      setClauses.push(`checklist = $${idx++}`);
      values.push(JSON.stringify(fields.checklist));
    }

    if (setClauses.length === 0) return null;
    values.push(id);
    
    const query = `UPDATE goals SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING *`;
    const res = await pgPool.query(query, values);
    if (res.rows.length === 0) return null;
    
    const r = res.rows[0];
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      type: r.type,
      targetAmount: Number(r.target_amount),
      currentAmount: Number(r.current_amount),
      checklist: typeof r.checklist === 'string' ? JSON.parse(r.checklist) : r.checklist,
      createdAt: r.created_at
    };
  } else {
    const db = readJsonDB();
    const idx = db.goals.findIndex(g => g.id === id);
    if (idx === -1) return null;
    
    db.goals[idx] = { ...db.goals[idx], ...fields };
    writeJsonDB(db);
    return db.goals[idx];
  }
}

export async function deleteGoal(id) {
  if (isProduction) {
    await pgPool.query('DELETE FROM goals WHERE id = $1', [id]);
  } else {
    const db = readJsonDB();
    db.goals = db.goals.filter(g => g.id !== id);
    writeJsonDB(db);
  }
  return true;
}

export async function getWeights() {
  if (isProduction) {
    const res = await pgPool.query('SELECT * FROM weights ORDER BY date ASC');
    return res.rows.map(r => ({
      id: r.id,
      weight: Number(r.weight),
      date: r.date.toISOString().split('T')[0],
      note: r.note,
      photoUrl: r.photo_url,
      createdAt: r.created_at
    }));
  } else {
    return readJsonDB().weights || [];
  }
}

export async function saveWeight(w) {
  if (isProduction) {
    await pgPool.query(
      `INSERT INTO weights (id, weight, date, note, photo_url, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [w.id, w.weight, w.date, w.note, w.photoUrl, w.createdAt]
    );
    return w;
  } else {
    const db = readJsonDB();
    db.weights.push(w);
    writeJsonDB(db);
    return w;
  }
}

export async function deleteWeight(id) {
  if (isProduction) {
    const res = await pgPool.query('SELECT photo_url FROM weights WHERE id = $1', [id]);
    const photoUrl = res.rows[0]?.photo_url;
    await pgPool.query('DELETE FROM weights WHERE id = $1', [id]);
    return photoUrl;
  } else {
    const db = readJsonDB();
    const entry = db.weights.find(w => w.id === id);
    db.weights = db.weights.filter(w => w.id !== id);
    writeJsonDB(db);
    return entry?.photoUrl || null;
  }
}

export async function getTransactions() {
  if (isProduction) {
    const res = await pgPool.query('SELECT * FROM transactions ORDER BY date DESC');
    return res.rows.map(r => ({
      id: r.id,
      emailId: r.email_id,
      amount: Number(r.amount),
      date: r.date,
      concept: r.concept,
      sender: r.sender
    }));
  } else {
    return readJsonDB().transactions || [];
  }
}

export async function saveTransactions(txs) {
  if (txs.length === 0) return;
  if (isProduction) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      for (const t of txs) {
        await client.query(
          `INSERT INTO transactions (id, email_id, amount, date, concept, sender) 
           VALUES ($1, $2, $3, $4, $5, $6) 
           ON CONFLICT (email_id) DO NOTHING`,
          [t.id, t.emailId, t.amount, t.date, t.concept, t.sender]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } else {
    const db = readJsonDB();
    db.transactions = [...txs, ...db.transactions];
    writeJsonDB(db);
  }
}

export async function getAppConfig() {
  if (isProduction) {
    const res = await pgPool.query('SELECT * FROM config');
    const config = {};
    res.rows.forEach(r => {
      config[r.key] = r.value;
    });
    return config;
  } else {
    return readJsonDB().config || {};
  }
}

export async function saveAppConfig(fields) {
  if (isProduction) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      for (const [key, val] of Object.entries(fields)) {
        if (val === undefined || val === null) continue;
        await client.query(
          `INSERT INTO config (key, value) VALUES ($1, $2) 
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
          [key, String(val)]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } else {
    const db = readJsonDB();
    db.config = { ...db.config, ...fields };
    writeJsonDB(db);
  }
}

export async function getProfile() {
  if (isProduction) {
    const res = await pgPool.query("SELECT value FROM config WHERE key = 'profile_data'");
    if (res.rows.length > 0) {
      return JSON.parse(res.rows[0].value);
    }
    return { availableMoney: 0, savedMoney: 0, isOnboarded: false };
  } else {
    const db = readJsonDB();
    return db.profile || { availableMoney: 0, savedMoney: 0, isOnboarded: false };
  }
}

export async function saveProfile(profile) {
  if (isProduction) {
    await pgPool.query(
      `INSERT INTO config (key, value) VALUES ($1, $2) 
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      ['profile_data', JSON.stringify(profile)]
    );
    return profile;
  } else {
    const db = readJsonDB();
    db.profile = profile;
    writeJsonDB(db);
    return profile;
  }
}
