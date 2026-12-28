const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const { JWT_SECRET, hashPassword, verifyPassword, authenticateToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration for PDF, JPG, PNG
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, and PNG files are allowed'));
    }
  },
});

// Helper to create a notification
function createNotification(userId, type, title, message, dueDate = '') {
  db.prepare(
    'INSERT INTO notifications (user_id, type, title, message, due_date) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, type, title, message, dueDate);
}

function parsePlan(plan) {
  return {
    ...plan,
    waiting_period_specific: plan.waiting_period_specific || '',
    medical_coverage: JSON.parse(plan.medical_coverage),
    exclusions: JSON.parse(plan.exclusions),
    pros: JSON.parse(plan.pros),
    cons: JSON.parse(plan.cons),
  };
}

const CLAIM_CHECKLIST = [
  { id: 'itemized_bill', label: 'Itemized veterinary bill / invoice', hint: 'Lists each treatment, date, and cost' },
  { id: 'payment_receipt', label: 'Proof of payment / receipt', hint: 'Shows that you paid the vet bill' },
  { id: 'medical_records', label: 'Medical records / diagnosis note', hint: 'Explains the condition and treatment given' },
  { id: 'prescription', label: 'Prescription or treatment plan', hint: 'Needed for medication or follow-up care claims' },
];

const COVERAGE_FILTERS = {
  accident: ['Accident', 'Emergency', 'Broken', 'Injury'],
  illness: ['Illness', 'Hospitalization', 'Cancer', 'Diabetes', 'Kidney', 'Arthritis'],
  hereditary: ['Hereditary', 'Congenital', 'Hip Dysplasia'],
  dental: ['Dental'],
  medication: ['Medication', 'Prescription'],
  diagnostics: ['X-Ray', 'Diagnostic', 'Lab Work', 'MRI', 'CT'],
  unlimited: ['Unlimited'],
};

const PLAIN_LANGUAGE_TERMS = [
  {
    term: 'Monthly & Annual Premium',
    simple: 'Your regular payment to keep the policy active. Paying yearly often costs a little less than paying every month.',
    example: 'A $30/month premium is $360 per year; an annual option might be $325.',
  },
  {
    term: 'Waiting Period',
    simple: 'The short grace period after you enroll when certain claims are not covered yet. It stops people from buying insurance only after an accident or illness has already happened.',
    example: 'A 14-day illness waiting period means illness symptoms appearing in the first 14 days are not claimable.',
  },
  {
    term: 'Deductible',
    simple: 'The amount you pay out of your own pocket each policy year before the insurer starts reimbursing you.',
    example: 'With a $250 deductible and a $900 bill, the first $250 is yours to pay and the rest is assessed for reimbursement.',
  },
  {
    term: 'Co-payment / Reimbursement %',
    simple: 'After your deductible, the insurer pays its share and you pay the rest. An 80% reimbursement plan pays 80% of eligible costs; your co-payment is 20%.',
    example: 'On $650 of eligible costs at 80% reimbursement, the insurer pays $520 and you pay $130.',
  },
  {
    term: 'Claim / Annual Limit',
    simple: 'The maximum amount the insurer will pay back in one policy year (or per condition, if stated). "Unlimited" means there is no yearly cap.',
    example: 'A $10,000 annual limit is reached once the insurer has paid $10,000 during that policy year.',
  },
  {
    term: 'Exclusions',
    simple: ' Things the policy clearly does not pay for, such as pre-existing conditions, routine vaccines, grooming, or cosmetic procedures.',
    example: 'If allergies were diagnosed before you enrolled, related future medication is usually excluded.',
  },
  {
    term: 'Pre-existing Condition',
    simple: 'Any illness, symptom, or injury that started before the policy began or during its waiting period. Most plans do not cover these.',
    example: 'A limp noted by your vet one week before enrollment may be treated as pre-existing.',
  },
  {
    term: 'Specific-Treatment Waiting Period',
    simple: 'Some treatments (like orthopedic surgery, dental illness, or cancer care) have their own longer waiting period on top of the general accident and illness waits.',
    example: 'A plan may cover accidents after 2 days but require 6 months before orthopedic claims are eligible.',
  },
];

function recommendPlans(pet, budget, limit = 3) {
  let plans = db.prepare('SELECT * FROM insurance_plans ORDER BY monthly_premium ASC').all().map(parsePlan);
  if (pet) {
    plans = plans.filter((p) => p.species_supported === pet.species || p.species_supported === 'Both');
  }
  const history = (pet?.medical_history || '').toLowerCase();
  const budgetNum = budget !== undefined && budget !== '' && budget !== null ? Number(budget) : null;

  const scored = plans.map((plan) => {
    let score = 50;
    const reasons = [];
    const warnings = [];
    const haystack = [plan.plan_name, plan.provider_name, ...plan.medical_coverage, ...plan.exclusions].join(' ').toLowerCase();

    if (budgetNum !== null && !Number.isNaN(budgetNum)) {
      if (plan.monthly_premium <= budgetNum) {
        score += 25;
        reasons.push(`Fits your $${budgetNum}/month budget at $${plan.monthly_premium}/month`);
      } else {
        score -= 20;
        warnings.push(`$${plan.monthly_premium}/month is above your $${budgetNum}/month budget`);
      }
    }

    if (pet && Number(pet.age) >= 7) {
      if (/senior|arthritis|cancer|chronic|palliative/i.test(haystack)) {
        score += 20;
        reasons.push('Includes senior-focused chronic and arthritis coverage');
      }
      warnings.push('Senior pets often face higher premiums and pre-existing condition checks');
    } else if (pet && pet.species === 'Dog') {
      if (/cruciate|hip|orthopedic|unlimited|active/i.test(haystack)) {
        score += 14;
        reasons.push('Strong accident and orthopedic protection for active dogs');
      }
    } else if (pet && pet.species === 'Cat') {
      if (/feline|kidney|urinary|dental illness/i.test(haystack)) {
        score += 16;
        reasons.push('Covers common feline conditions such as kidney and urinary illness');
      }
    }

    const historyRules = [
      { keys: ['dental', 'tooth', 'teeth'], match: /dental/i, note: 'Covers dental illness, which matches your pet’s history' },
      { keys: ['hip', 'knee', 'acl', 'cruciate', 'orthopedic', 'limp'], match: /cruciate|hip|orthopedic|rehab/i, note: 'Includes orthopedic benefits relevant to your pet’s history' },
      { keys: ['cancer', 'tumor'], match: /cancer|chemotherapy/i, note: 'Includes cancer treatment coverage relevant to your pet’s history' },
      { keys: ['allergy', 'skin', 'ear', 'uti', 'urinary', 'kidney', 'diabetes'], match: /illness|kidney|diabetes|urinary|medication/i, note: 'Broad illness and medication coverage relevant to your pet’s history' },
    ];
    for (const rule of historyRules) {
      if (rule.keys.some((k) => history.includes(k))) {
        if (rule.match.test(haystack)) {
          score += 12;
          reasons.push(rule.note);
        }
      }
    }

    if (history.trim()) {
      warnings.push('Any condition already recorded in medical history may be treated as pre-existing and excluded');
    }
    if (plan.waiting_period_illness_days >= 14) {
      warnings.push(`${plan.waiting_period_illness_days}-day illness waiting period applies`);
    }
    if (reasons.length === 0) {
      reasons.push(`Balanced ${plan.reimbursement_pct}% reimbursement with a ${plan.annual_limit} annual limit`);
    }
    score += Math.round(plan.reimbursement_pct / 10) - Math.round(plan.deductible / 250);
    return { ...plan, matchScore: Math.max(1, Math.min(99, score)), reasons, warnings };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
}

// ==================== AUTH ROUTES ====================
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, phone = '', address = '' } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const passwordHash = hashPassword(password);
  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, phone, address) VALUES (?, ?, ?, ?, ?)'
  ).run(name.trim(), email.toLowerCase().trim(), passwordHash, phone.trim(), address.trim());

  const userId = result.lastInsertRowid;
  createNotification(
    userId,
    'renewal',
    'Welcome to PawCover!',
    'Add your dog or cat profile to get personalized sample insurance plan recommendations.'
  );

  const token = jwt.sign({ id: userId, email: email.toLowerCase().trim(), name: name.trim() }, JWT_SECRET, {
    expiresIn: '7d',
  });

  res.status(201).json({
    token,
    user: { id: userId, name: name.trim(), email: email.toLowerCase().trim(), phone, address },
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: '7d',
  });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, address: user.address },
  });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = db.prepare('SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

app.put('/api/auth/profile', authenticateToken, (req, res) => {
  const { name, phone = '', address = '' } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  db.prepare('UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?').run(
    name.trim(),
    phone.trim(),
    address.trim(),
    req.user.id
  );
  const user = db.prepare('SELECT id, name, email, phone, address FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

// ==================== PET ROUTES ====================
app.get('/api/pets', authenticateToken, (req, res) => {
  const pets = db.prepare('SELECT * FROM pets WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ pets });
});

app.post('/api/pets', authenticateToken, upload.single('photo'), (req, res) => {
  const { name, species, breed, age, gender, medical_history = '' } = req.body;
  if (!name || !species || !breed || age === undefined || !gender) {
    return res.status(400).json({ error: 'Name, species, breed, age, and gender are required' });
  }
  const photoUrl = req.file ? `/api/files/${req.file.filename}` : '';
  const result = db.prepare(
    'INSERT INTO pets (user_id, name, species, breed, age, gender, medical_history, photo_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(req.user.id, name.trim(), species, breed.trim(), Number(age), gender, medical_history.trim(), photoUrl);

  const pet = db.prepare('SELECT * FROM pets WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ pet });
});

app.put('/api/pets/:id', authenticateToken, upload.single('photo'), (req, res) => {
  const existing = db.prepare('SELECT * FROM pets WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Pet not found' });

  const { name, species, breed, age, gender, medical_history = '' } = req.body;
  const photoUrl = req.file ? `/api/files/${req.file.filename}` : existing.photo_url;

  db.prepare(
    'UPDATE pets SET name = ?, species = ?, breed = ?, age = ?, gender = ?, medical_history = ?, photo_url = ? WHERE id = ? AND user_id = ?'
  ).run(
    name || existing.name,
    species || existing.species,
    breed || existing.breed,
    age !== undefined ? Number(age) : existing.age,
    gender || existing.gender,
    medical_history,
    photoUrl,
    req.params.id,
    req.user.id
  );

  const pet = db.prepare('SELECT * FROM pets WHERE id = ?').get(req.params.id);
  res.json({ pet });
});

app.delete('/api/pets/:id', authenticateToken, (req, res) => {
  const result = db.prepare('DELETE FROM pets WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Pet not found' });
  res.json({ message: 'Pet deleted' });
});

// ==================== INSURANCE PLANS & POLICIES ====================
app.get('/api/plans', (req, res) => {
  const { species, max_premium, coverage, sort } = req.query;
  let plans = db.prepare('SELECT * FROM insurance_plans ORDER BY monthly_premium ASC').all().map(parsePlan);
  if (species === 'Dog' || species === 'Cat') {
    plans = plans.filter((p) => p.species_supported === species || p.species_supported === 'Both');
  }
  const budget = max_premium !== undefined && max_premium !== '' ? Number(max_premium) : null;
  if (budget !== null && !Number.isNaN(budget)) {
    plans = plans.filter((p) => p.monthly_premium <= budget);
  }
  const requested = String(coverage || '').split(',').map((c) => c.trim()).filter(Boolean);
  for (const key of requested) {
    const keywords = COVERAGE_FILTERS[key];
    if (!keywords) continue;
    plans = plans.filter((p) =>
      keywords.some((word) =>
        p.medical_coverage.some((item) => item.toLowerCase().includes(word.toLowerCase())) ||
        p.plan_name.toLowerCase().includes(word.toLowerCase())
      )
    );
  }
  if (sort === 'premium_desc') plans.sort((a, b) => b.monthly_premium - a.monthly_premium);
  if (sort === 'reimbursement_desc') plans.sort((a, b) => b.reimbursement_pct - a.reimbursement_pct);
  if (sort === 'waiting_asc') plans.sort((a, b) => a.waiting_period_illness_days - b.waiting_period_illness_days);

  res.json({
    plans,
    coverageOptions: Object.keys(COVERAGE_FILTERS),
    disclaimer: 'Sample insurance data for demonstration only. Verify actual terms with the insurer.',
  });
});

app.get('/api/recommendations', authenticateToken, (req, res) => {
  const { pet_id, budget } = req.query;
  const pet = pet_id ? db.prepare('SELECT * FROM pets WHERE id = ? AND user_id = ?').get(pet_id, req.user.id) : null;
  const recommendations = recommendPlans(pet, budget);
  res.json({
    pet: pet ? { id: pet.id, name: pet.name, species: pet.species, age: pet.age } : null,
    budget: budget !== undefined && budget !== '' ? Number(budget) : null,
    recommendations,
    disclaimer: 'Recommendations use sample plan data and your pet profile for guidance only. Always confirm policy terms with the insurer.',
  });
});

app.get('/api/guide', (req, res) => {
  const plans = db.prepare('SELECT * FROM insurance_plans ORDER BY monthly_premium ASC').all().map(parsePlan);
  const planBreakdowns = plans.map((p) => ({
    id: p.id,
    providerName: p.provider_name,
    planName: p.plan_name,
    badge: p.badge,
    speciesSupported: p.species_supported,
    covered: p.medical_coverage,
    notCovered: p.exclusions,
    pros: p.pros,
    cons: p.cons,
    importantConditions: [
      `Accident waiting period: ${p.waiting_period_accident_days} day(s)`,
      `Illness waiting period: ${p.waiting_period_illness_days} days`,
      ...(p.waiting_period_specific ? [`Specific treatments: ${p.waiting_period_specific}`] : []),
      `Annual deductible: $${p.deductible}`,
      `Co-payment: ${100 - p.reimbursement_pct}% (insurer reimburses ${p.reimbursement_pct}%)`,
      `Maximum annual payout: ${p.annual_limit}`,
    ],
  }));
  res.json({
    terms: PLAIN_LANGUAGE_TERMS,
    claimChecklist: CLAIM_CHECKLIST,
    planBreakdowns,
    disclaimer: 'Educational guide using sample plan data. Verify exact wording with the licensed insurer before purchase.',
  });
});

app.get('/api/policies', authenticateToken, (req, res) => {
  const policies = db.prepare(`
    SELECT up.*, p.name as pet_name, p.species, ip.provider_name, ip.plan_name, ip.annual_limit, ip.reimbursement_pct, ip.deductible
    FROM user_policies up
    JOIN pets p ON up.pet_id = p.id
    JOIN insurance_plans ip ON up.plan_id = ip.id
    WHERE up.user_id = ?
    ORDER BY up.start_date DESC
  `).all(req.user.id);
  res.json({ policies });
});

app.post('/api/policies', authenticateToken, (req, res) => {
  const { pet_id, plan_id } = req.body;
  const pet = db.prepare('SELECT * FROM pets WHERE id = ? AND user_id = ?').get(pet_id, req.user.id);
  const plan = db.prepare('SELECT * FROM insurance_plans WHERE id = ?').get(plan_id);
  if (!pet || !plan) return res.status(404).json({ error: 'Pet or plan not found' });

  const startDate = new Date().toISOString().split('T')[0];
  const renewal = new Date();
  renewal.setFullYear(renewal.getFullYear() + 1);
  const renewalDate = renewal.toISOString().split('T')[0];

  const result = db.prepare(
    'INSERT INTO user_policies (user_id, pet_id, plan_id, status, start_date, renewal_date, monthly_premium) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(req.user.id, pet.id, plan.id, 'Active', startDate, renewalDate, plan.monthly_premium);

  createNotification(
    req.user.id,
    'renewal',
    `Policy Activated for ${pet.name}`,
    `${plan.provider_name} - ${plan.plan_name} is now active. Renewal date: ${renewalDate}.`,
    renewalDate
  );

  res.status(201).json({ id: result.lastInsertRowid, message: 'Sample policy enrolled' });
});

// ==================== AI POLICY EXPLANATION ====================
app.post('/api/ai/explain', authenticateToken, (req, res) => {
  const { question = '', plan_id, pet_id } = req.body;
  const plan = plan_id ? db.prepare('SELECT * FROM insurance_plans WHERE id = ?').get(plan_id) : null;
  const pet = pet_id ? db.prepare('SELECT * FROM pets WHERE id = ? AND user_id = ?').get(pet_id, req.user.id) : null;

  const q = question.toLowerCase();
  const sections = [];

  if (plan) {
    const parsed = parsePlan(plan);
    const exclusions = parsed.exclusions;
    const pros = parsed.pros;
    const cons = parsed.cons;

    sections.push({
      title: `Plain-English Breakdown: ${plan.provider_name} — ${plan.plan_name}`,
      body: `You pay $${plan.monthly_premium}/month (or $${plan.annual_premium}/year). After you pay the first $${plan.deductible} of eligible vet bills in a year (your deductible), the plan reimburses ${plan.reimbursement_pct}% of covered costs — your co-payment is ${100 - plan.reimbursement_pct}% — up to ${plan.annual_limit} per year.`,
    });

    sections.push({
      title: 'Waiting Periods & Hidden Conditions',
      body: `Accidents are covered after ${plan.waiting_period_accident_days} day(s), and illnesses after ${plan.waiting_period_illness_days} days.${plan.waiting_period_specific ? ` Specific treatments: ${plan.waiting_period_specific}.` : ''} Any symptom or condition noted before enrollment or during the waiting period is considered pre-existing and excluded.`,
    });

    sections.push({
      title: 'Key Exclusions to Watch',
      body: exclusions.join(' • '),
    });

    sections.push({
      title: 'Pros & Cons',
      body: `Pros: ${pros.join('; ')}. Cons: ${cons.join('; ')}.`,
    });
  }

  if (pet) {
    let advice = `For ${pet.name} (${pet.age} yr old ${pet.breed} ${pet.species}): `;
    if (pet.age >= 7) {
      advice += 'Senior pets benefit most from plans with no upper age limit, strong chronic/arthritis coverage, and lower deductibles (like Senior Companion or Complete Protect).';
    } else if (pet.species === 'Dog') {
      advice += 'Active dogs often face orthopedic or accidental injuries. Look for short accident waiting periods and cruciate/hip coverage.';
    } else {
      advice += 'Cats commonly need coverage for urinary, kidney, and dental illnesses. A plan with a 10-day illness waiting period and dental illness coverage is ideal.';
    }
    if (pet.medical_history) {
      advice += ` Note: Because "${pet.medical_history}" is in ${pet.name}'s history, insurers may classify related future claims as pre-existing.`;
    }
    sections.push({ title: `Personalized Suggestion for ${pet.name}`, body: advice });
  }

  if (q.includes('deductible') || q.includes('reimbursement') || q.includes('waiting') || q.includes('limit') || !plan) {
    sections.push({
      title: 'Key Insurance Terms Explained Simply',
      body: '• Deductible: What you pay out-of-pocket first before insurance kicks in.\n• Reimbursement %: The share of the remaining eligible bill the insurer pays back (e.g., 80% means you pay 20%).\n• Waiting Period: The initial days after signup where claims are not yet covered.\n• Annual Claim Limit: The maximum total amount the insurer will pay in one policy year.',
    });
  }

  res.json({
    sections,
    disclaimer:
      'Informational Only: These AI-generated explanations and suggestions use sample plan data for guidance. Always verify exact policy terms, exclusions, and waiting periods directly with the licensed insurer.',
  });
});

// ==================== VET BILLS ====================
app.get('/api/bills', authenticateToken, (req, res) => {
  const { pet_id, category } = req.query;
  let query = `
    SELECT vb.*, p.name as pet_name, p.species
    FROM vet_bills vb
    JOIN pets p ON vb.pet_id = p.id
    WHERE vb.user_id = ?
  `;
  const params = [req.user.id];
  if (pet_id) {
    query += ' AND vb.pet_id = ?';
    params.push(pet_id);
  }
  if (category) {
    query += ' AND vb.category = ?';
    params.push(category);
  }
  query += ' ORDER BY vb.bill_date DESC';
  const bills = db.prepare(query).all(...params);
  const totalAmount = bills.reduce((sum, b) => sum + Number(b.amount), 0);
  res.json({ bills, totalAmount });
});

app.post('/api/bills', authenticateToken, upload.single('file'), (req, res) => {
  const { pet_id, title, treatment, clinic_name, amount, bill_date, category = 'Invoice', notes = '' } = req.body;
  if (!pet_id || !title || !treatment || !clinic_name || !amount || !bill_date) {
    return res.status(400).json({ error: 'All required bill fields must be filled' });
  }
  const pet = db.prepare('SELECT id FROM pets WHERE id = ? AND user_id = ?').get(pet_id, req.user.id);
  if (!pet) return res.status(404).json({ error: 'Pet not found' });

  const filePath = req.file ? `/api/files/${req.file.filename}` : '';
  const fileName = req.file ? req.file.originalname : '';
  const fileType = req.file ? path.extname(req.file.originalname).replace('.', '').toUpperCase() : '';

  const result = db.prepare(
    'INSERT INTO vet_bills (user_id, pet_id, title, treatment, clinic_name, amount, bill_date, file_path, file_name, file_type, category, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(req.user.id, pet_id, title.trim(), treatment.trim(), clinic_name.trim(), Number(amount), bill_date, filePath, fileName, fileType, category, notes.trim());

  const bill = db.prepare('SELECT * FROM vet_bills WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ bill });
});

app.delete('/api/bills/:id', authenticateToken, (req, res) => {
  const result = db.prepare('DELETE FROM vet_bills WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Bill not found' });
  res.json({ message: 'Bill deleted' });
});

app.get('/api/bills/export', authenticateToken, (req, res) => {
  const bills = db.prepare(`
    SELECT vb.bill_date, p.name as pet_name, vb.title, vb.treatment, vb.category, vb.clinic_name, vb.amount, vb.notes
    FROM vet_bills vb
    JOIN pets p ON vb.pet_id = p.id
    WHERE vb.user_id = ?
    ORDER BY vb.bill_date DESC
  `).all(req.user.id);

  const header = 'Date,Pet,Title,Treatment,Category,Clinic,Amount,Notes\n';
  const rows = bills
    .map((b) =>
      [b.bill_date, b.pet_name, b.title, b.treatment, b.category, b.clinic_name, b.amount, b.notes]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="pawcover-vet-expenses.csv"');
  res.send(header + rows);
});

// ==================== CLAIMS ====================
app.get('/api/claims', authenticateToken, (req, res) => {
  const claims = db.prepare(`
    SELECT c.*, p.name as pet_name, p.species
    FROM claims c
    JOIN pets p ON c.pet_id = p.id
    WHERE c.user_id = ?
    ORDER BY c.submitted_date DESC
  `).all(req.user.id);

  const withDocs = claims.map((c) => {
    const documents = db.prepare('SELECT * FROM claim_documents WHERE claim_id = ?').all(c.id);
    let checklist = [];
    try { checklist = JSON.parse(c.checklist || '[]'); } catch { checklist = []; }
    return { ...c, checklist, documents };
  });
  res.json({ claims: withDocs, claimChecklist: CLAIM_CHECKLIST });
});

app.post('/api/claims', authenticateToken, upload.array('documents', 5), (req, res) => {
  const { pet_id, policy_id = null, title, amount, submitted_date, checklist = '[]', notes = '' } = req.body;
  if (!pet_id || !title || !amount || !submitted_date) {
    return res.status(400).json({ error: 'Pet, title, amount, and submission date are required' });
  }
  const pet = db.prepare('SELECT * FROM pets WHERE id = ? AND user_id = ?').get(pet_id, req.user.id);
  if (!pet) return res.status(404).json({ error: 'Pet not found' });

  let checkedIds = [];
  try { checkedIds = Array.isArray(checklist) ? checklist : JSON.parse(checklist); } catch { checkedIds = []; }
  const checklistState = CLAIM_CHECKLIST.map((item) => ({
    ...item,
    provided: checkedIds.includes(item.id),
  }));
  const missingItems = checklistState.filter((item) => !item.provided).map((item) => item.label);
  const hasFiles = req.files && req.files.length > 0;
  const missingDocuments = [
    ...missingItems,
    ...(!hasFiles ? ['At least one uploaded bill or receipt file'] : []),
  ];

  const result = db.prepare(
    'INSERT INTO claims (user_id, pet_id, policy_id, title, amount, status, submitted_date, checklist, missing_documents, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    req.user.id, pet_id, policy_id || null, title.trim(), Number(amount), 'Submitted',
    submitted_date, JSON.stringify(checklistState), JSON.stringify(missingDocuments), notes.trim()
  );

  const claimId = result.lastInsertRowid;
  if (hasFiles) {
    const insertDoc = db.prepare(
      'INSERT INTO claim_documents (claim_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)'
    );
    for (const file of req.files) {
      insertDoc.run(claimId, 'Supporting Document', file.originalname, `/api/files/${file.filename}`);
    }
  }
  if (missingDocuments.length > 0) {
    createNotification(
      req.user.id,
      'missing_doc',
      `Missing Documents for Claim: ${title}`,
      `Still needed for ${pet.name}'s claim: ${missingDocuments.join('; ')}.`
    );
  }

  createNotification(
    req.user.id,
    'claim',
    `Claim Submitted: ${title}`,
    `Your $${Number(amount).toFixed(2)} claim for ${pet.name} has been submitted.`
  );

  res.status(201).json({
    id: claimId,
    message: 'Claim submitted',
    checklist: checklistState,
    missingDocuments,
  });
});

app.patch('/api/claims/:id/status', authenticateToken, (req, res) => {
  const { status } = req.body;
  const valid = ['Submitted', 'Under Review', 'Approved', 'Rejected', 'Completed'];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'Invalid claim status' });
  }
  const claim = db.prepare('SELECT * FROM claims WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!claim) return res.status(404).json({ error: 'Claim not found' });

  db.prepare('UPDATE claims SET status = ? WHERE id = ?').run(status, req.params.id);
  createNotification(
    req.user.id,
    'claim',
    `Claim Status Updated: ${claim.title}`,
    `Your claim status is now "${status}".`
  );
  res.json({ message: 'Status updated', status });
});

// ==================== DASHBOARD & NOTIFICATIONS ====================
app.get('/api/dashboard', authenticateToken, (req, res) => {
  const totalPets = db.prepare('SELECT COUNT(*) as count FROM pets WHERE user_id = ?').get(req.user.id).count;
  const activePolicies = db.prepare("SELECT COUNT(*) as count, COALESCE(SUM(monthly_premium), 0) as monthly FROM user_policies WHERE user_id = ? AND status = 'Active'").get(req.user.id);
  const totalBills = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM vet_bills WHERE user_id = ?').get(req.user.id).total;
  const pendingClaims = db.prepare("SELECT COUNT(*) as count FROM claims WHERE user_id = ? AND status IN ('Submitted', 'Under Review')").get(req.user.id).count;
  const completedClaims = db.prepare("SELECT COUNT(*) as count FROM claims WHERE user_id = ? AND status IN ('Approved', 'Completed')").get(req.user.id).count;
  const unreadNotifications = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id).count;

  const recentBills = db.prepare(`
    SELECT vb.id, vb.title, vb.file_name, vb.bill_date, vb.amount, vb.category, p.name as pet_name
    FROM vet_bills vb JOIN pets p ON vb.pet_id = p.id
    WHERE vb.user_id = ? ORDER BY vb.created_at DESC LIMIT 5
  `).all(req.user.id);

  const policies = db.prepare(`
    SELECT up.id, up.start_date, up.renewal_date, up.monthly_premium,
           p.name as pet_name, ip.plan_name, ip.provider_name, ip.reimbursement_pct, ip.annual_limit
    FROM user_policies up
    JOIN pets p ON up.pet_id = p.id
    JOIN insurance_plans ip ON up.plan_id = ip.id
    WHERE up.user_id = ? AND up.status = 'Active'
    ORDER BY up.renewal_date ASC
  `).all(req.user.id);

  const recentClaims = db.prepare(`
    SELECT c.id, c.title, c.amount, c.status, c.submitted_date, p.name as pet_name
    FROM claims c JOIN pets p ON c.pet_id = p.id
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC LIMIT 5
  `).all(req.user.id);

  const reminders = db.prepare(
    'SELECT id, type, title, message, due_date FROM notifications WHERE user_id = ? AND is_read = 0 ORDER BY created_at DESC LIMIT 5'
  ).all(req.user.id);

  res.json({
    stats: {
      totalPets,
      activePolicies: activePolicies.count,
      monthlyInsuranceExpense: activePolicies.monthly,
      annualInsuranceExpense: activePolicies.monthly * 12,
      totalVetBills: totalBills,
      pendingClaims,
      completedClaims,
      unreadNotifications,
    },
    recentDocuments: recentBills,
    policies,
    upcomingRenewals: policies,
    recentClaims,
    reminders,
    nextPremiumDate: policies[0]?.renewal_date || '',
  });
});

app.get('/api/notifications', authenticateToken, (req, res) => {
  const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ notifications });
});

app.post('/api/notifications', authenticateToken, (req, res) => {
  const { type = 'appointment', title, message, due_date = '' } = req.body;
  if (!title || !message) return res.status(400).json({ error: 'Title and message are required' });
  createNotification(req.user.id, type, title, message, due_date);
  res.status(201).json({ message: 'Reminder created' });
});

app.patch('/api/notifications/:id/read', authenticateToken, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ message: 'Marked as read' });
});

app.delete('/api/notifications/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ message: 'Deleted' });
});

// Protected file serving
app.get('/api/files/:filename', (req, res) => {
  const filePath = path.join(uploadsDir, path.basename(req.params.filename));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
  res.sendFile(filePath);
});

// Serve the built frontend from the same localhost origin when available
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`PawCover local host ready at http://localhost:${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
});
