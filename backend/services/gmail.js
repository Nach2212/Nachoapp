import { google } from 'googleapis';
import { 
  getAppConfig, 
  saveAppConfig, 
  getTransactions, 
  saveTransactions, 
  getGoals, 
  updateGoal 
} from './db.js';

/**
 * Creates the OAuth2 client using client credentials stored in db or env.
 */
export async function getOAuth2Client() {
  const config = await getAppConfig();
  const clientId = process.env.GMAIL_CLIENT_ID || config.gmailClientId;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET || config.gmailClientSecret;
  const redirectUri = process.env.GMAIL_REDIRECT_URI || 'http://localhost:3001/api/gmail/callback';

  if (!clientId || !clientSecret) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

  const refreshToken = process.env.GMAIL_REFRESH_TOKEN || config.gmailRefreshToken;
  const accessToken = config.gmailAccessToken;

  if (refreshToken) {
    oauth2Client.setCredentials({
      refresh_token: refreshToken,
      access_token: accessToken,
    });
  }

  return oauth2Client;
}

/**
 * Generates the Google Auth URL.
 */
export async function getAuthUrl() {
  const client = await getOAuth2Client();
  if (!client) throw new Error('Missing Client ID or Client Secret in configuration');

  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/gmail.readonly'],
  });
}

/**
 * Handles OAuth callback code to exchange for tokens.
 */
export async function handleAuthCallback(code) {
  const client = await getOAuth2Client();
  if (!client) throw new Error('OAuth client is not initialized');

  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  await saveAppConfig({
    gmailRefreshToken: tokens.refresh_token,
    gmailAccessToken: tokens.access_token,
  });

  return tokens;
}

/**
 * Parse an email body/snippet to extract Amount, Concept, and Date
 */
export function parseEmail(subject, body, dateStr) {
  let amount = 0;
  let concept = subject || 'Transferencia';
  let isExpense = false;

  // Normalize spaces and convert to lowercase for easy search
  const text = `${subject} ${body}`.replace(/\s+/g, ' ');
  const textLower = text.toLowerCase();

  // Determine if it is an expense or income
  if (
    textLower.includes('pagaste') || 
    textLower.includes('compraste') || 
    textLower.includes('transferiste') || 
    textLower.includes('enviaste') ||
    textLower.includes('descuento') ||
    textLower.includes('gasto') ||
    textLower.includes('cargo')
  ) {
    isExpense = true;
  }

  // Extract amount
  // Match forms like: $ 15.000, $15000, $ 2.500, etc.
  const amountRegex = /(?:\$|\$\s*)\s*([0-9]{1,3}(?:\.[0-9]{3})+|[0-9]+)/;
  const amountMatch = text.match(amountRegex);

  if (amountMatch) {
    // Remove thousand dots and convert to integer
    const rawVal = amountMatch[1].replace(/\./g, '');
    amount = parseInt(rawVal, 10) || 0;
  }

  // Extract concept
  if (text.includes('Mercado Pago')) {
    const MPConceptRegex = /(?:compraste en|pagaste a|te envió|te enviaron)\s+([^$.,]+)/i;
    const mpMatch = text.match(MPConceptRegex);
    if (mpMatch && mpMatch[1]) {
      concept = mpMatch[1].trim();
    } else {
      concept = 'Transacción Mercado Pago';
    }
  } else {
    // Look for transfer details
    const TransferRegex = /(?:transferencia de|recibida de|enviada a)\s+([^$.,\n]+)/i;
    const transferMatch = text.match(TransferRegex);
    if (transferMatch && transferMatch[1]) {
      concept = transferMatch[1].trim();
    }
  }

  // Cap concept length
  if (concept.length > 50) {
    concept = concept.substring(0, 47) + '...';
  }

  // Ensure sign is correct
  if (isExpense && amount > 0) {
    amount = -amount;
  } else if (!isExpense && amount < 0) {
    amount = Math.abs(amount);
  }

  return {
    amount,
    concept,
    date: dateStr ? new Date(dateStr).toISOString() : new Date().toISOString(),
  };
}

/**
 * Fetch and sync recent emails from Gmail.
 */
export async function syncGmailEmails() {
  const client = await getOAuth2Client();
  if (!client) {
    throw new Error('OAuth2 client not configured. Set client credentials and authorize.');
  }

  const gmail = google.gmail({ version: 'v1', auth: client });
  
  // Search query
  const q = 'from:no-reply@mercadopago.com OR subject:Transferencia OR subject:Comprobante';
  
  const response = await gmail.users.messages.list({
    userId: 'me',
    q,
    maxResults: 15,
  });

  const messages = response.data.messages || [];
  const transactions = await getTransactions();
  const existingEmailIds = new Set(transactions.map((t) => t.emailId).filter(Boolean));
  const newTransactions = [];

  for (const msg of messages) {
    if (existingEmailIds.has(msg.id)) continue; // Skip duplicates

    try {
      const msgDetails = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id,
        format: 'full',
      });

      const payload = msgDetails.data.payload;
      const headers = payload.headers;
      const subjectHeader = headers.find((h) => h.name.toLowerCase() === 'subject');
      const dateHeader = headers.find((h) => h.name.toLowerCase() === 'date');
      const fromHeader = headers.find((h) => h.name.toLowerCase() === 'from');

      const subject = subjectHeader ? subjectHeader.value : '';
      const dateStr = dateHeader ? dateHeader.value : '';
      const from = fromHeader ? fromHeader.value : '';

      // Get body snippet
      let body = msgDetails.data.snippet || '';
      
      const parsed = parseEmail(subject, body, dateStr);
      
      if (parsed.amount !== 0) {
        newTransactions.push({
          id: `t-gmail-${msg.id}`,
          emailId: msg.id,
          amount: parsed.amount,
          date: parsed.date,
          concept: parsed.concept,
          sender: from,
        });
      }
    } catch (err) {
      console.error(`Error processing email ${msg.id}:`, err.message);
    }
  }

  if (newTransactions.length > 0) {
    // Append to transactions database
    await saveTransactions(newTransactions);
    
    // Auto-update budget for active financial goals
    const goals = await getGoals();
    for (const goal of goals) {
      if (goal.type === 'financial') {
        const titleKeywords = goal.title.toLowerCase().split(' ');
        const matched = newTransactions.filter(t => 
          titleKeywords.some(keyword => keyword.length > 3 && t.concept.toLowerCase().includes(keyword))
        );
        
        if (matched.length > 0) {
          let sum = matched.reduce((acc, t) => acc + t.amount, 0);
          const newAmount = Math.max(0, Math.min(goal.targetAmount, goal.currentAmount + sum));
          await updateGoal(goal.id, { currentAmount: newAmount });
        }
      }
    }
  }

  return newTransactions;
}
