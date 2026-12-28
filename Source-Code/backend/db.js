const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const dbPath = path.join(__dirname, 'pawcover.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT DEFAULT '',
    address TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS pets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    species TEXT NOT NULL CHECK(species IN ('Dog', 'Cat')),
    breed TEXT NOT NULL,
    age REAL NOT NULL,
    gender TEXT NOT NULL CHECK(gender IN ('Male', 'Female')),
    medical_history TEXT DEFAULT '',
    photo_url TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS insurance_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider_name TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    species_supported TEXT NOT NULL CHECK(species_supported IN ('Dog', 'Cat', 'Both')),
    badge TEXT DEFAULT '',
    monthly_premium REAL NOT NULL,
    annual_premium REAL NOT NULL,
    waiting_period_accident_days INTEGER NOT NULL,
    waiting_period_illness_days INTEGER NOT NULL,
    deductible REAL NOT NULL,
    reimbursement_pct INTEGER NOT NULL,
    annual_limit TEXT NOT NULL,
    waiting_period_specific TEXT DEFAULT '',
    medical_coverage TEXT NOT NULL,
    exclusions TEXT NOT NULL,
    pros TEXT NOT NULL,
    cons TEXT NOT NULL,
    is_sample INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS user_policies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pet_id INTEGER NOT NULL,
    plan_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Pending', 'Expired')),
    start_date TEXT NOT NULL,
    renewal_date TEXT NOT NULL,
    monthly_premium REAL NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
    FOREIGN KEY (plan_id) REFERENCES insurance_plans(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS vet_bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pet_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    treatment TEXT NOT NULL,
    clinic_name TEXT NOT NULL,
    amount REAL NOT NULL,
    bill_date TEXT NOT NULL,
    file_path TEXT DEFAULT '',
    file_name TEXT DEFAULT '',
    file_type TEXT DEFAULT '',
    category TEXT DEFAULT 'Invoice',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pet_id INTEGER NOT NULL,
    policy_id INTEGER,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'Submitted' CHECK(status IN ('Submitted', 'Under Review', 'Approved', 'Rejected', 'Completed')),
    submitted_date TEXT NOT NULL,
    checklist TEXT DEFAULT '[]',
    missing_documents TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS claim_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER NOT NULL,
    doc_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (claim_id) REFERENCES claims(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('claim', 'renewal', 'missing_doc', 'appointment')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    due_date TEXT DEFAULT '',
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Seed sample insurance plans if empty
const planCount = db.prepare('SELECT COUNT(*) as count FROM insurance_plans').get().count;
if (planCount === 0) {
  const insertPlan = db.prepare(`
    INSERT INTO insurance_plans (
      provider_name, plan_name, species_supported, badge,
      monthly_premium, annual_premium, waiting_period_accident_days, waiting_period_illness_days,
      deductible, reimbursement_pct, annual_limit, waiting_period_specific, medical_coverage, exclusions, pros, cons, is_sample
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const samplePlans = [
    [
      'PawsFirst (Sample)', 'Essential Care', 'Both', 'Affordable',
      24.99, 275.00, 3, 14,
      500, 70, '$5,000', 'Dental illness: 6 months',
      JSON.stringify(['Accidents & Emergencies', 'Broken Bones & Sprains', 'Toxic Ingestion', 'Diagnostic X-Rays']),
      JSON.stringify(['Pre-existing conditions', 'Routine wellness & vaccines', 'Dental cleanings', 'Breeding & pregnancy']),
      JSON.stringify(['Lowest monthly premium', 'Short 3-day accident waiting period', 'Covers both dogs and cats']),
      JSON.stringify(['Lower $5,000 annual limit', 'Higher $500 deductible', 'No hereditary condition coverage'])
    ],
    [
      'VetShield (Sample)', 'Complete Protect', 'Both', 'Comprehensive',
      48.50, 540.00, 2, 14,
      250, 80, '$15,000', 'Orthopedic: 6 months; Cancer: 12 months',
      JSON.stringify(['Accidents & Illnesses', 'Surgeries & Hospitalization', 'Hereditary & Congenital Conditions', 'Prescription Medications', 'Cancer Treatments']),
      JSON.stringify(['Pre-existing conditions', 'Cosmetic procedures', 'Elective surgeries', 'Grooming & boarding']),
      JSON.stringify(['Strong $15,000 annual limit', 'Covers hereditary & chronic conditions', '80% reimbursement rate']),
      JSON.stringify(['Higher monthly cost', '14-day illness waiting period', 'Wellness add-on costs extra'])
    ],
    [
      'CanineGuard (Sample)', 'Active Dog Pro', 'Dog', 'Best for Dogs',
      54.00, 599.00, 1, 14,
      200, 90, 'Unlimited', 'Orthopedic: 6 months (waivable with vet exam)',
      JSON.stringify(['Unlimited Accident & Illness', 'Cruciate Ligament (ACL) & Hip Dysplasia', 'Emergency Surgery', 'Physical Therapy & Rehab', 'Prescription Meds']),
      JSON.stringify(['Pre-existing conditions', '6-month orthopedic waiting period unless waived', 'Routine dental prophylaxis']),
      JSON.stringify(['Unlimited annual claim limit', '90% reimbursement rate', 'Tailored for active & large-breed dogs']),
      JSON.stringify(['Dog-only plan', 'Higher premium for senior dogs', 'Orthopedic waiting period applies'])
    ],
    [
      'WhiskerSafe (Sample)', 'Feline Wellness+', 'Cat', 'Best for Cats',
      31.00, 345.00, 2, 10,
      250, 80, '$10,000', 'Dental illness: 6 months; Chronic kidney: 12 months',
      JSON.stringify(['Feline Illnesses (Kidney, Diabetes, UTI)', 'Accidents & Foreign Body Ingestion', 'Dental Illness & Extractions', 'Diagnostic Lab Work']),
      JSON.stringify(['Pre-existing conditions', 'Routine flea/tick prevention', 'Non-medical boarding']),
      JSON.stringify(['Shorter 10-day illness waiting period', 'Covers common feline chronic illnesses', 'Includes dental illness']),
      JSON.stringify(['Cat-only plan', '$10,000 annual cap', 'No routine vaccine coverage'])
    ],
    [
      'TailoredPet (Sample)', 'Senior Companion', 'Both', 'Senior Friendly',
      62.00, 690.00, 3, 14,
      300, 80, '$12,000', 'Cancer & arthritis: 12 months',
      JSON.stringify(['Senior Illness & Arthritis', 'Cancer & Chemotherapy', 'Diagnostics & MRI/CT', 'Hospitalization & ICU', 'Palliative Care']),
      JSON.stringify(['Pre-existing conditions diagnosed before enrollment', 'Experimental treatments']),
      JSON.stringify(['No upper age limit for enrollment', 'Covers arthritis & chronic senior care', 'Includes MRI/CT diagnostics']),
      JSON.stringify(['Highest monthly premium', '$300 annual deductible'])
    ]
  ];

  for (const plan of samplePlans) {
    insertPlan.run(...plan);
  }
}

// Safe additive migrations for databases created by earlier versions of PawCover
function addColumnIfMissing(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

addColumnIfMissing('insurance_plans', 'waiting_period_specific', "TEXT DEFAULT ''");
addColumnIfMissing('vet_bills', 'category', "TEXT DEFAULT 'Invoice'");
addColumnIfMissing('claims', 'checklist', "TEXT DEFAULT '[]'");

const specificWaitingByPlan = {
  'Essential Care': 'Dental illness: 6 months',
  'Complete Protect': 'Orthopedic: 6 months; Cancer: 12 months',
  'Active Dog Pro': 'Orthopedic: 6 months (waivable with vet exam)',
  'Feline Wellness+': 'Dental illness: 6 months; Chronic kidney: 12 months',
  'Senior Companion': 'Cancer & arthritis: 12 months',
};
const backfill = db.prepare(
  "UPDATE insurance_plans SET waiting_period_specific = ? WHERE plan_name = ? AND (waiting_period_specific IS NULL OR waiting_period_specific = '')"
);
for (const [planName, value] of Object.entries(specificWaitingByPlan)) {
  backfill.run(value, planName);
}

module.exports = db;
