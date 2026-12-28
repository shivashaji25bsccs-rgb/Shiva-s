import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { readDb, writeDb } from './data/store.js';
import { authenticateToken, JWT_SECRET } from './middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

const sanitizeUser = (user) => {
  const { passwordHash, ...rest } = user;
  return rest;
};

const addNotification = (db, userId, type, title, message) => {
  db.notifications.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    type,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString()
  });
};

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'PawCover API' });
});

// ==================== AUTH ====================
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const db = readDb();
  const normalizedEmail = email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const newUser = {
    id: `user-${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: bcrypt.hashSync(password, 10),
    phone: '',
    address: '',
    notificationsEnabled: {
      claimUpdates: true,
      missingDocs: true,
      policyRenewals: true,
      waitingPeriods: true
    },
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  addNotification(
    db,
    newUser.id,
    'policy',
    'Welcome to PawCover!',
    'Start by adding your pet profile and comparing sample insurance plans.'
  );
  writeDb(db);

  const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Please provide your email address.' });
  }
  res.json({
    message: `If an account exists for ${email}, password reset instructions have been sent.`
  });
});

app.get('/api/auth/profile', authenticateToken, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ user: sanitizeUser(user) });
});

app.put('/api/auth/profile', authenticateToken, (req, res) => {
  const { name, phone, address, notificationsEnabled } = req.body;
  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found.' });

  if (name !== undefined) db.users[idx].name = name.trim();
  if (phone !== undefined) db.users[idx].phone = phone.trim();
  if (address !== undefined) db.users[idx].address = address.trim();
  if (notificationsEnabled !== undefined) {
    db.users[idx].notificationsEnabled = {
      ...db.users[idx].notificationsEnabled,
      ...notificationsEnabled
    };
  }

  writeDb(db);
  res.json({ user: sanitizeUser(db.users[idx]) });
});

// ==================== PETS ====================
app.get('/api/pets', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.pets.filter((p) => p.userId === req.user.id));
});

app.post('/api/pets', authenticateToken, (req, res) => {
  const { name, species, breed, age, gender, photoUrl, medicalHistory, vaccinations } = req.body;
  if (!name || !species || !breed) {
    return res.status(400).json({ error: 'Pet name, species, and breed are required.' });
  }

  const db = readDb();
  const newPet = {
    id: `pet-${Date.now()}`,
    userId: req.user.id,
    name: name.trim(),
    species: species.toLowerCase(),
    breed: breed.trim(),
    age: Number(age) || 1,
    gender: gender || 'Unknown',
    photoUrl: photoUrl || '',
    medicalHistory: medicalHistory || '',
    vaccinations: Array.isArray(vaccinations) ? vaccinations : [],
    createdAt: new Date().toISOString()
  };

  db.pets.push(newPet);
  writeDb(db);
  res.status(201).json(newPet);
});

app.put('/api/pets/:id', authenticateToken, (req, res) => {
  const db = readDb();
  const idx = db.pets.findIndex((p) => p.id === req.params.id && p.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Pet not found.' });

  db.pets[idx] = { ...db.pets[idx], ...req.body, id: req.params.id, userId: req.user.id };
  writeDb(db);
  res.json(db.pets[idx]);
});

app.delete('/api/pets/:id', authenticateToken, (req, res) => {
  const db = readDb();
  const before = db.pets.length;
  db.pets = db.pets.filter((p) => !(p.id === req.params.id && p.userId === req.user.id));
  if (db.pets.length === before) return res.status(404).json({ error: 'Pet not found.' });
  writeDb(db);
  res.json({ deleted: true });
});

// ==================== PLANS & POLICIES ====================
app.get('/api/plans', (_req, res) => {
  const db = readDb();
  res.json(db.plans);
});

app.get('/api/policies', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.policies.filter((p) => p.userId === req.user.id));
});

app.post('/api/policies', authenticateToken, (req, res) => {
  const { petId, planId } = req.body;
  if (!petId || !planId) {
    return res.status(400).json({ error: 'Pet and insurance plan are required.' });
  }

  const db = readDb();
  const pet = db.pets.find((p) => p.id === petId && p.userId === req.user.id);
  const plan = db.plans.find((pl) => pl.id === planId);
  if (!pet || !plan) {
    return res.status(404).json({ error: 'Pet or plan not found.' });
  }

  const start = new Date();
  const waitEnd = new Date(start);
  waitEnd.setDate(waitEnd.getDate() + plan.waitingPeriodDays);
  const renewal = new Date(start);
  renewal.setFullYear(renewal.getFullYear() + 1);

  const newPolicy = {
    id: `pol-${Date.now()}`,
    userId: req.user.id,
    petId: pet.id,
    planId: plan.id,
    provider: plan.provider,
    planName: plan.planName,
    monthlyPremium: plan.monthlyPremium,
    coveragePercent: plan.coveragePercent,
    deductible: plan.deductible,
    annualLimit: plan.annualLimit,
    startDate: start.toISOString().split('T')[0],
    waitingPeriodEndDate: waitEnd.toISOString().split('T')[0],
    renewalDate: renewal.toISOString().split('T')[0],
    status: 'Active'
  };

  db.policies.push(newPolicy);
  addNotification(
    db,
    req.user.id,
    'waiting_period',
    `Policy Activated for ${pet.name}`,
    `${plan.planName} (${plan.provider}) is active. Waiting period ends on ${newPolicy.waitingPeriodEndDate}.`
  );
  writeDb(db);
  res.status(201).json(newPolicy);
});

// ==================== VET BILLS ====================
app.get('/api/bills', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.bills.filter((b) => b.userId === req.user.id));
});

app.post('/api/bills', authenticateToken, upload.single('file'), (req, res) => {
  const { petId, title, category, amount, date, clinic, notes } = req.body;
  if (!petId || !title) {
    return res.status(400).json({ error: 'Pet and document title are required.' });
  }

  const db = readDb();
  const newBill = {
    id: `bill-${Date.now()}`,
    userId: req.user.id,
    petId,
    title: title.trim(),
    category: category || 'Veterinary Bill',
    amount: Number(amount) || 0,
    date: date || new Date().toISOString().split('T')[0],
    clinic: clinic || 'General Vet Clinic',
    fileName: req.file ? req.file.originalname : 'document.pdf',
    fileUrl: req.file ? `/uploads/${req.file.filename}` : '',
    notes: notes || ''
  };

  db.bills.unshift(newBill);
  writeDb(db);
  res.status(201).json(newBill);
});

app.delete('/api/bills/:id', authenticateToken, (req, res) => {
  const db = readDb();
  const before = db.bills.length;
  db.bills = db.bills.filter((b) => !(b.id === req.params.id && b.userId === req.user.id));
  if (db.bills.length === before) return res.status(404).json({ error: 'Document not found.' });
  writeDb(db);
  res.json({ deleted: true });
});

// ==================== CLAIMS ====================
const CLAIM_STATUSES = [
  'Submitted',
  'Under Review',
  'Additional Documents Required',
  'Approved',
  'Rejected',
  'Paid'
];

app.get('/api/claims', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.claims.filter((c) => c.userId === req.user.id));
});

app.post('/api/claims', authenticateToken, upload.single('file'), (req, res) => {
  const { petId, policyId, treatmentTitle, treatmentDetails, claimAmount } = req.body;
  if (!petId || !policyId || !treatmentTitle || !claimAmount) {
    return res.status(400).json({ error: 'Pet, policy, treatment title, and claim amount are required.' });
  }

  const db = readDb();
  const newClaim = {
    id: `claim-${Date.now()}`,
    userId: req.user.id,
    petId,
    policyId,
    treatmentTitle: treatmentTitle.trim(),
    treatmentDetails: treatmentDetails || '',
    claimAmount: Number(claimAmount),
    submittedDate: new Date().toISOString().split('T')[0],
    status: 'Submitted',
    supportingDocs: req.file ? [req.file.originalname] : [],
    updatedAt: new Date().toISOString()
  };

  db.claims.unshift(newClaim);
  addNotification(
    db,
    req.user.id,
    'claim',
    `Claim Submitted: ${newClaim.treatmentTitle}`,
    `Your claim for $${newClaim.claimAmount.toFixed(2)} has been submitted and is awaiting review.`
  );
  writeDb(db);
  res.status(201).json(newClaim);
});

app.patch('/api/claims/:id/status', authenticateToken, (req, res) => {
  const { status } = req.body;
  if (!CLAIM_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid claim status.' });
  }

  const db = readDb();
  const idx = db.claims.findIndex((c) => c.id === req.params.id && c.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Claim not found.' });

  db.claims[idx].status = status;
  db.claims[idx].updatedAt = new Date().toISOString();
  addNotification(
    db,
    req.user.id,
    'claim',
    `Claim Status Updated: ${status}`,
    `Claim "${db.claims[idx].treatmentTitle}" is now "${status}".`
  );
  writeDb(db);
  res.json(db.claims[idx]);
});

// ==================== NOTIFICATIONS ====================
app.get('/api/notifications', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.notifications.filter((n) => n.userId === req.user.id));
});

app.patch('/api/notifications/:id/read', authenticateToken, (req, res) => {
  const db = readDb();
  const notif = db.notifications.find((n) => n.id === req.params.id && n.userId === req.user.id);
  if (!notif) return res.status(404).json({ error: 'Notification not found.' });
  notif.read = true;
  writeDb(db);
  res.json(notif);
});

app.patch('/api/notifications/read-all', authenticateToken, (req, res) => {
  const db = readDb();
  db.notifications.forEach((n) => {
    if (n.userId === req.user.id) n.read = true;
  });
  writeDb(db);
  res.json({ success: true });
});

// ==================== AI POLICY EXPLAINER ====================
const TERM_KNOWLEDGE = [
  {
    keywords: ['waiting period', 'wait'],
    title: 'Waiting Period Explained',
    explanation:
      'A waiting period is the time between buying your policy and when coverage actually begins. For example, "Waiting period: 30 days" means you must wait 30 days after purchasing the policy before certain illnesses are covered. Accidents usually have a shorter waiting period (0–5 days), while orthopedic conditions like hip dysplasia can have 90–180 days.'
  },
  {
    keywords: ['deductible'],
    title: 'Deductible Explained',
    explanation:
      'Your deductible is the fixed amount you pay out of pocket before the insurance company starts reimbursing you. Most pet insurance plans use an annual deductible (paid once per policy year), though some use a per-incident deductible.'
  },
  {
    keywords: ['co-pay', 'copay', 'reimbursement', 'coverage percentage'],
    title: 'Co-payment & Reimbursement Rate',
    explanation:
      'After you meet your deductible, the insurer pays the reimbursement percentage (e.g., 80% or 90%) of eligible vet bills, and you pay the remaining co-payment (20% or 10%).'
  },
  {
    keywords: ['pre-existing', 'exclusion', 'excluded'],
    title: 'Pre-Existing Conditions & Exclusions',
    explanation:
      'Pre-existing conditions are illnesses or injuries your pet showed symptoms of or was diagnosed with before your policy started (or during the waiting period). Most insurers exclude them, though some may cover curable conditions after 12 symptom-free months.'
  },
  {
    keywords: ['limit', 'cap', 'annual limit', 'per-claim'],
    title: 'Annual & Per-Claim Limits',
    explanation:
      'The annual limit is the maximum total amount the insurer will pay in a policy year (e.g., $10,000 or $25,000). A per-claim limit is the maximum paid for a single vet visit or condition.'
  }
];

app.post('/api/explainer', authenticateToken, (req, res) => {
  const { question, policyText } = req.body;
  const input = `${question || ''} ${policyText || ''}`.trim().toLowerCase();

  if (!input) {
    return res.status(400).json({ error: 'Please enter a policy term, question, or snippet to explain.' });
  }

  const matched = TERM_KNOWLEDGE.filter((item) =>
    item.keywords.some((kw) => input.includes(kw))
  );

  let answer = '';
  if (matched.length > 0) {
    answer = matched.map((m) => `**${m.title}**\n${m.explanation}`).join('\n\n');
  } else {
    answer =
      '**Plain-Language Summary**\n' +
      'This policy term describes how your pet’s veterinary expenses are shared between you and the insurer. ' +
      'Look closely at four key numbers: (1) Monthly Premium, (2) Annual Deductible, (3) Reimbursement % (e.g., 80%–90%), and (4) Waiting Periods & Exclusions for pre-existing conditions.';
  }

  res.json({
    answer,
    disclaimer:
      'AI-generated explanation for educational purposes only. This is not an official insurer decision or legal policy interpretation.'
  });
});

app.listen(PORT, () => {
  console.log(`PawCover backend running on http://localhost:${PORT}`);
});
