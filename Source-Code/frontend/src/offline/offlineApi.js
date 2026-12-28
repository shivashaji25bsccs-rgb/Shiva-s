import { all, get, add, put, remove } from './offlineDb.js';
import {
  CLAIM_CHECKLIST, COVERAGE_FILTERS, PLAIN_LANGUAGE_TERMS, SAMPLE_DISCLAIMER,
} from './seedData.js';

const urlCache = new Map();

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 400,
    status,
    headers: { get: () => 'application/json' },
    json: async () => data,
    blob: async () => new Blob([JSON.stringify(data)], { type: 'application/json' }),
  };
}

function csvResponse(text) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'text/csv' },
    json: async () => ({}),
    blob: async () => new Blob([text], { type: 'text/csv' }),
  };
}

function fail(message, status = 400) {
  return jsonResponse({ error: message }, status);
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function makePasswordHash(password) {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${salt}:${await hashPassword(password, salt)}`;
}

async function verifyPassword(password, stored = '') {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  return (await hashPassword(password, salt)) === key;
}

function publicUser(user) {
  if (!user) return null;
  const { password_hash, ...rest } = user;
  return rest;
}

function userIdFromToken(authHeader) {
  const token = String(authHeader || '').replace(/^Bearer\s+/i, '');
  const match = /^offline-(\d+)-/.exec(token);
  return match ? Number(match[1]) : null;
}

async function currentUser(authHeader) {
  const id = userIdFromToken(authHeader);
  return id ? get('users', id) : null;
}

async function createNotification(userId, type, title, message, dueDate = '') {
  await add('notifications', {
    user_id: Number(userId), type, title, message, due_date: dueDate,
    is_read: 0, created_at: new Date().toISOString(),
  });
}

async function saveFile(file) {
  if (!file) return '';
  const id = await add('files', { name: file.name || 'document', type: file.type || '', blob: file });
  return `file:${id}`;
}

async function fileUrl(ref) {
  if (!ref || !String(ref).startsWith('file:')) return ref || '';
  if (urlCache.has(ref)) return urlCache.get(ref);
  const id = Number(String(ref).slice(5));
  const row = await get('files', id);
  if (!row?.blob) return '';
  const url = URL.createObjectURL(row.blob);
  urlCache.set(ref, url);
  return url;
}

function parsePlan(p) {
  return {
    ...p,
    waiting_period_specific: p.waiting_period_specific || '',
    medical_coverage: Array.isArray(p.medical_coverage) ? p.medical_coverage : JSON.parse(p.medical_coverage || '[]'),
    exclusions: Array.isArray(p.exclusions) ? p.exclusions : JSON.parse(p.exclusions || '[]'),
    pros: Array.isArray(p.pros) ? p.pros : JSON.parse(p.pros || '[]'),
    cons: Array.isArray(p.cons) ? p.cons : JSON.parse(p.cons || '[]'),
  };
}

async function readRequest(options) {
  const body = options.body;
  if (!body) return { fields: {}, files: [] };
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    const fields = {};
    for (const [k, v] of body.entries()) fields[k] = v;
    return { fields, files: [...body.getAll('file'), ...body.getAll('photo'), ...body.getAll('documents')].filter(Boolean) };
  }
  if (typeof body === 'object') return { fields: body, files: [] };
  try { return { fields: JSON.parse(body), files: [] }; } catch { return { fields: {}, files: [] }; }
}

function recommendPlans(pet, budget, plans, limit = 3) {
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
    const rules = [
      { keys: ['dental', 'tooth', 'teeth'], match: /dental/i, note: 'Covers dental illness, which matches your pet’s history' },
      { keys: ['hip', 'knee', 'acl', 'cruciate', 'orthopedic', 'limp'], match: /cruciate|hip|orthopedic|rehab/i, note: 'Includes orthopedic benefits relevant to your pet’s history' },
      { keys: ['cancer', 'tumor'], match: /cancer|chemotherapy/i, note: 'Includes cancer treatment coverage relevant to your pet’s history' },
      { keys: ['allergy', 'skin', 'ear', 'uti', 'urinary', 'kidney', 'diabetes'], match: /illness|kidney|diabetes|urinary|medication/i, note: 'Broad illness and medication coverage relevant to your pet’s history' },
    ];
    for (const r of rules) {
      if (r.keys.some((k) => history.includes(k)) && r.match.test(haystack)) {
        score += 12;
        reasons.push(r.note);
      }
    }
    if (history.trim()) warnings.push('Any condition already recorded in medical history may be treated as pre-existing and excluded');
    if (plan.waiting_period_illness_days >= 14) warnings.push(`${plan.waiting_period_illness_days}-day illness waiting period applies`);
    if (reasons.length === 0) reasons.push(`Balanced ${plan.reimbursement_pct}% reimbursement with a ${plan.annual_limit} annual limit`);
    score += Math.round(plan.reimbursement_pct / 10) - Math.round(plan.deductible / 250);
    return { ...plan, matchScore: Math.max(1, Math.min(99, score)), reasons, warnings };
  });
  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
}

export async function offlineFetch(rawPath, options = {}) {
  const [path, queryString = ''] = rawPath.split('?');
  const params = new URLSearchParams(queryString);
  const method = (options.method || 'GET').toUpperCase();
  const headers = options.headers || {};
  const { fields, files } = await readRequest(options);
  const user = await currentUser(headers.Authorization);
  const requireAuth = () => (user ? null : fail('Authentication required', 401));

  // ---------------- AUTH ----------------
  if (path === '/auth/register' && method === 'POST') {
    const { name, email, password, phone = '', address = '' } = fields;
    if (!name || !email || !password) return fail('Name, email, and password are required');
    if (String(password).length < 6) return fail('Password must be at least 6 characters');
    const normalizedEmail = String(email).toLowerCase().trim();
    if ((await all('users')).some((u) => u.email === normalizedEmail)) {
      return fail('An account with this email already exists', 409);
    }
    const id = await add('users', {
      name: String(name).trim(), email: normalizedEmail,
      password_hash: await makePasswordHash(String(password)),
      phone: String(phone).trim(), address: String(address).trim(),
      created_at: new Date().toISOString(),
    });
    await createNotification(id, 'renewal', 'Welcome to PawCover!',
      'Add your dog or cat profile to get personalized sample insurance plan recommendations.');
    return jsonResponse({
      token: `offline-${id}-${Math.random().toString(36).slice(2)}`,
      user: { id, name: String(name).trim(), email: normalizedEmail, phone, address },
    }, 201);
  }

  if (path === '/auth/login' && method === 'POST') {
    const { email, password } = fields;
    if (!email || !password) return fail('Email and password are required');
    const found = (await all('users')).find((u) => u.email === String(email).toLowerCase().trim());
    if (!found || !(await verifyPassword(String(password), found.password_hash))) {
      return fail('Invalid email or password', 401);
    }
    return jsonResponse({
      token: `offline-${found.id}-${Math.random().toString(36).slice(2)}`,
      user: publicUser(found),
    });
  }

  if (path === '/auth/me' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    return jsonResponse({ user: publicUser(user) });
  }

  if (path === '/auth/profile' && method === 'PUT') {
    const denied = requireAuth(); if (denied) return denied;
    await put('users', {
      ...user, name: fields.name || user.name,
      phone: fields.phone ?? user.phone, address: fields.address ?? user.address,
    });
    return jsonResponse({ user: publicUser(await get('users', user.id)) });
  }

  // ---------------- PETS ----------------
  if (path === '/pets' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const pets = (await all('pets', 'user_id', user.id)).sort((a, b) => b.id - a.id);
    return jsonResponse({ pets: await Promise.all(pets.map(async (p) => ({ ...p, photo_url: await fileUrl(p.photo_url) }))) });
  }

  if (path === '/pets' && method === 'POST') {
    const denied = requireAuth(); if (denied) return denied;
    const { name, species, breed, age, gender, medical_history = '' } = fields;
    if (!name || !species || !breed || age === undefined || !gender) return fail('Name, species, breed, age, and gender are required');
    const photoRef = await saveFile(files[0]);
    const id = await add('pets', {
      user_id: user.id, name: String(name).trim(), species, breed: String(breed).trim(),
      age: Number(age), gender, medical_history: String(medical_history).trim(),
      photo_url: photoRef, created_at: new Date().toISOString(),
    });
    const pet = await get('pets', id);
    return jsonResponse({ pet: { ...pet, photo_url: await fileUrl(pet.photo_url) } }, 201);
  }

  const petMatch = /^\/pets\/(\d+)$/.exec(path);
  if (petMatch) {
    const denied = requireAuth(); if (denied) return denied;
    const pet = await get('pets', Number(petMatch[1]));
    if (!pet || pet.user_id !== user.id) return fail('Pet not found', 404);
    if (method === 'PUT') {
      const photoRef = files[0] ? await saveFile(files[0]) : pet.photo_url;
      await put('pets', {
        ...pet, name: fields.name || pet.name, species: fields.species || pet.species,
        breed: fields.breed || pet.breed, age: fields.age !== undefined ? Number(fields.age) : pet.age,
        gender: fields.gender || pet.gender, medical_history: fields.medical_history ?? pet.medical_history,
        photo_url: photoRef,
      });
      const updated = await get('pets', pet.id);
      return jsonResponse({ pet: { ...updated, photo_url: await fileUrl(updated.photo_url) } });
    }
    if (method === 'DELETE') {
      await remove('pets', pet.id);
      return jsonResponse({ message: 'Pet deleted' });
    }
  }

  // ---------------- PLANS, RECOMMENDATIONS, GUIDE ----------------
  if (path === '/plans' && method === 'GET') {
    let plans = (await all('insurance_plans')).map(parsePlan);
    if (params.get('species') === 'Dog' || params.get('species') === 'Cat') {
      plans = plans.filter((p) => p.species_supported === params.get('species') || p.species_supported === 'Both');
    }
    const maxPremium = params.get('max_premium');
    if (maxPremium) plans = plans.filter((p) => p.monthly_premium <= Number(maxPremium));
    for (const key of String(params.get('coverage') || '').split(',').map((s) => s.trim()).filter(Boolean)) {
      const words = COVERAGE_FILTERS[key];
      if (words) plans = plans.filter((p) => words.some((w) =>
        p.medical_coverage.some((item) => item.toLowerCase().includes(w.toLowerCase())) ||
        p.plan_name.toLowerCase().includes(w.toLowerCase())));
    }
    const sort = params.get('sort');
    plans.sort((a, b) => a.monthly_premium - b.monthly_premium);
    if (sort === 'premium_desc') plans.sort((a, b) => b.monthly_premium - a.monthly_premium);
    if (sort === 'reimbursement_desc') plans.sort((a, b) => b.reimbursement_pct - a.reimbursement_pct);
    if (sort === 'waiting_asc') plans.sort((a, b) => a.waiting_period_illness_days - b.waiting_period_illness_days);
    return jsonResponse({ plans, coverageOptions: Object.keys(COVERAGE_FILTERS), disclaimer: SAMPLE_DISCLAIMER });
  }

  if (path === '/recommendations' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const petId = params.get('pet_id');
    const pet = petId ? await get('pets', Number(petId)) : null;
    if (pet && pet.user_id !== user.id) return fail('Pet not found', 404);
    const budget = params.get('budget');
    const eligible = (await all('insurance_plans')).map(parsePlan).filter((p) =>
      !pet || p.species_supported === pet.species || p.species_supported === 'Both');
    return jsonResponse({
      pet: pet ? { id: pet.id, name: pet.name, species: pet.species, age: pet.age } : null,
      budget: budget ? Number(budget) : null,
      recommendations: recommendPlans(pet, budget, eligible),
      disclaimer: 'Recommendations use sample plan data and your pet profile for guidance only. Always confirm policy terms with the insurer.',
    });
  }

  if (path === '/guide' && method === 'GET') {
    const plans = (await all('insurance_plans')).map(parsePlan);
    return jsonResponse({
      terms: PLAIN_LANGUAGE_TERMS,
      claimChecklist: CLAIM_CHECKLIST,
      planBreakdowns: plans.map((p) => ({
        id: p.id, providerName: p.provider_name, planName: p.plan_name, badge: p.badge,
        speciesSupported: p.species_supported, covered: p.medical_coverage, notCovered: p.exclusions,
        pros: p.pros, cons: p.cons,
        importantConditions: [
          `Accident waiting period: ${p.waiting_period_accident_days} day(s)`,
          `Illness waiting period: ${p.waiting_period_illness_days} days`,
          ...(p.waiting_period_specific ? [`Specific treatments: ${p.waiting_period_specific}`] : []),
          `Annual deductible: $${p.deductible}`,
          `Co-payment: ${100 - p.reimbursement_pct}% (insurer reimburses ${p.reimbursement_pct}%)`,
          `Maximum annual payout: ${p.annual_limit}`,
        ],
      })),
      disclaimer: 'Educational guide using sample plan data. Verify exact wording with the licensed insurer before purchase.',
    });
  }

  if (path === '/ai/explain' && method === 'POST') {
    const denied = requireAuth(); if (denied) return denied;
    const plan = fields.plan_id ? await get('insurance_plans', Number(fields.plan_id)) : null;
    const pet = fields.pet_id ? await get('pets', Number(fields.pet_id)) : null;
    const q = String(fields.question || '').toLowerCase();
    const sections = [];
    if (plan) {
      const p = parsePlan(plan);
      sections.push({
        title: `Plain-English Breakdown: ${p.provider_name} — ${p.plan_name}`,
        body: `You pay $${p.monthly_premium}/month (or $${p.annual_premium}/year). After you pay the first $${p.deductible} of eligible vet bills in a year (your deductible), the plan reimburses ${p.reimbursement_pct}% of covered costs — your co-payment is ${100 - p.reimbursement_pct}% — up to ${p.annual_limit} per year.`,
      });
      sections.push({
        title: 'Waiting Periods & Hidden Conditions',
        body: `Accidents are covered after ${p.waiting_period_accident_days} day(s), and illnesses after ${p.waiting_period_illness_days} days.${p.waiting_period_specific ? ` Specific treatments: ${p.waiting_period_specific}.` : ''} Any symptom or condition noted before enrollment or during the waiting period is considered pre-existing and excluded.`,
      });
      sections.push({ title: 'Key Exclusions to Watch', body: p.exclusions.join(' • ') });
      sections.push({ title: 'Pros & Cons', body: `Pros: ${p.pros.join('; ')}. Cons: ${p.cons.join('; ')}.` });
    }
    if (pet && pet.user_id === user.id) {
      let advice = `For ${pet.name} (${pet.age} yr old ${pet.breed} ${pet.species}): `;
      if (Number(pet.age) >= 7) advice += 'Senior pets benefit most from plans with no upper age limit, strong chronic/arthritis coverage, and lower deductibles.';
      else if (pet.species === 'Dog') advice += 'Active dogs often face orthopedic or accidental injuries. Look for short accident waiting periods and cruciate/hip coverage.';
      else advice += 'Cats commonly need coverage for urinary, kidney, and dental illnesses. Look for shorter illness waiting periods and dental illness coverage.';
      if (pet.medical_history) advice += ` Note: Because "${pet.medical_history}" is in ${pet.name}'s history, insurers may classify related future claims as pre-existing.`;
      sections.push({ title: `Personalized Suggestion for ${pet.name}`, body: advice });
    }
    if (q.includes('deductible') || q.includes('reimbursement') || q.includes('waiting') || q.includes('copay') || q.includes('co-payment') || q.includes('limit') || !plan) {
      sections.push({
        title: 'Key Insurance Terms Explained Simply',
        body: '• Deductible: What you pay out-of-pocket first before insurance kicks in.\n• Reimbursement % / Co-payment: The share of the remaining eligible bill the insurer pays back (80% reimbursement = 20% co-payment).\n• Waiting Period: The initial days after signup where claims are not yet covered.\n• Annual Claim Limit: The maximum total amount the insurer will pay in one policy year.',
      });
    }
    return jsonResponse({
      sections,
      disclaimer: 'Informational Only: These explanations use sample plan data for guidance. Always verify exact policy terms with the licensed insurer.',
    });
  }

  // ---------------- POLICIES ----------------
  if (path === '/policies' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const pets = new Map((await all('pets')).map((p) => [p.id, p]));
    const plans = new Map((await all('insurance_plans')).map((p) => [p.id, p]));
    const policies = (await all('user_policies', 'user_id', user.id)).map((up) => {
      const pet = pets.get(up.pet_id) || {};
      const ip = plans.get(up.plan_id) || {};
      return {
        ...up, pet_name: pet.name, species: pet.species, provider_name: ip.provider_name,
        plan_name: ip.plan_name, annual_limit: ip.annual_limit,
        reimbursement_pct: ip.reimbursement_pct, deductible: ip.deductible,
      };
    });
    return jsonResponse({ policies: policies.sort((a, b) => String(b.start_date).localeCompare(String(a.start_date))) });
  }

  if (path === '/policies' && method === 'POST') {
    const denied = requireAuth(); if (denied) return denied;
    const pet = await get('pets', Number(fields.pet_id));
    const plan = await get('insurance_plans', Number(fields.plan_id));
    if (!pet || pet.user_id !== user.id || !plan) return fail('Pet or plan not found', 404);
    const startDate = new Date().toISOString().split('T')[0];
    const renewal = new Date();
    renewal.setFullYear(renewal.getFullYear() + 1);
    const renewalDate = renewal.toISOString().split('T')[0];
    const id = await add('user_policies', {
      user_id: user.id, pet_id: pet.id, plan_id: plan.id, status: 'Active',
      start_date: startDate, renewal_date: renewalDate, monthly_premium: plan.monthly_premium,
    });
    await createNotification(user.id, 'renewal', `Policy Activated for ${pet.name}`,
      `${plan.provider_name} — ${plan.plan_name} is now active. Renewal date: ${renewalDate}.`, renewalDate);
    return jsonResponse({ id, message: 'Sample policy enrolled' }, 201);
  }

  // ---------------- BILLS ----------------
  if (path === '/bills/export' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const pets = new Map((await all('pets')).map((p) => [p.id, p]));
    const bills = (await all('vet_bills', 'user_id', user.id))
      .filter((b) => !params.get('pet_id') || Number(b.pet_id) === Number(params.get('pet_id')))
      .sort((a, b) => String(b.bill_date).localeCompare(String(a.bill_date)));
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = 'Date,Pet,Title,Treatment,Category,Clinic,Amount,Notes\n' +
      bills.map((b) => [b.bill_date, pets.get(b.pet_id)?.name, b.title, b.treatment, b.category, b.clinic_name, b.amount, b.notes].map(esc).join(',')).join('\n');
    return csvResponse(csv);
  }

  if (path === '/bills' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const pets = new Map((await all('pets')).map((p) => [p.id, p]));
    const list = (await all('vet_bills', 'user_id', user.id))
      .filter((b) => !params.get('pet_id') || Number(b.pet_id) === Number(params.get('pet_id')))
      .filter((b) => !params.get('category') || b.category === params.get('category'))
      .sort((a, b) => String(b.bill_date).localeCompare(String(a.bill_date)));
    const bills = await Promise.all(list.map(async (b) => ({
      ...b, pet_name: pets.get(b.pet_id)?.name || '', species: pets.get(b.pet_id)?.species || '',
      file_path: await fileUrl(b.file_path),
    })));
    return jsonResponse({ bills, totalAmount: bills.reduce((s, b) => s + Number(b.amount || 0), 0) });
  }

  if (path === '/bills' && method === 'POST') {
    const denied = requireAuth(); if (denied) return denied;
    const { pet_id, title, treatment, clinic_name, amount, bill_date, category = 'Invoice', notes = '' } = fields;
    if (!pet_id || !title || !treatment || !clinic_name || !amount || !bill_date) return fail('All required bill fields must be filled');
    const pet = await get('pets', Number(pet_id));
    if (!pet || pet.user_id !== user.id) return fail('Pet not found', 404);
    const file = files[0];
    const id = await add('vet_bills', {
      user_id: user.id, pet_id: Number(pet_id), title: String(title).trim(),
      treatment: String(treatment).trim(), clinic_name: String(clinic_name).trim(),
      amount: Number(amount), bill_date, category, notes: String(notes).trim(),
      file_path: await saveFile(file), file_name: file?.name || '',
      file_type: file?.name?.split('.').pop()?.toUpperCase() || '',
      created_at: new Date().toISOString(),
    });
    const bill = await get('vet_bills', id);
    return jsonResponse({ bill: { ...bill, file_path: await fileUrl(bill.file_path) } }, 201);
  }

  const billMatch = /^\/bills\/(\d+)$/.exec(path);
  if (billMatch && method === 'DELETE') {
    const denied = requireAuth(); if (denied) return denied;
    const bill = await get('vet_bills', Number(billMatch[1]));
    if (!bill || bill.user_id !== user.id) return fail('Bill not found', 404);
    await remove('vet_bills', bill.id);
    return jsonResponse({ message: 'Bill deleted' });
  }

  // ---------------- CLAIMS ----------------
  if (path === '/claims' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const pets = new Map((await all('pets')).map((p) => [p.id, p]));
    const claims = await Promise.all((await all('claims', 'user_id', user.id))
      .sort((a, b) => String(b.submitted_date).localeCompare(String(a.submitted_date)))
      .map(async (c) => {
        const documents = await Promise.all((await all('claim_documents', 'claim_id', c.id))
          .map(async (d) => ({ ...d, file_path: await fileUrl(d.file_path) })));
        let checklist = [];
        let missing_documents = [];
        try { checklist = JSON.parse(c.checklist || '[]'); } catch { /* empty */ }
        try { missing_documents = JSON.parse(c.missing_documents || '[]'); } catch { /* empty */ }
        return { ...c, checklist, missing_documents, documents, pet_name: pets.get(c.pet_id)?.name || '', species: pets.get(c.pet_id)?.species || '' };
      }));
    return jsonResponse({ claims, claimChecklist: CLAIM_CHECKLIST });
  }

  if (path === '/claims' && method === 'POST') {
    const denied = requireAuth(); if (denied) return denied;
    const { pet_id, title, amount, submitted_date, notes = '' } = fields;
    if (!pet_id || !title || !amount || !submitted_date) return fail('Pet, title, amount, and submission date are required');
    const pet = await get('pets', Number(pet_id));
    if (!pet || pet.user_id !== user.id) return fail('Pet not found', 404);
    let checkedIds = [];
    try { checkedIds = Array.isArray(fields.checklist) ? fields.checklist : JSON.parse(fields.checklist || '[]'); } catch { checkedIds = []; }
    const checklistState = CLAIM_CHECKLIST.map((item) => ({ ...item, provided: checkedIds.includes(item.id) }));
    const missingDocuments = [
      ...checklistState.filter((i) => !i.provided).map((i) => i.label),
      ...(files.length === 0 ? ['At least one uploaded bill or receipt file'] : []),
    ];
    const id = await add('claims', {
      user_id: user.id, pet_id: pet.id, policy_id: fields.policy_id ? Number(fields.policy_id) : null,
      title: String(title).trim(), amount: Number(amount), status: 'Submitted', submitted_date,
      checklist: JSON.stringify(checklistState), missing_documents: JSON.stringify(missingDocuments),
      notes: String(notes).trim(), created_at: new Date().toISOString(),
    });
    for (const file of files) {
      await add('claim_documents', {
        claim_id: id, doc_type: 'Supporting Document',
        file_name: file.name || 'document', file_path: await saveFile(file),
        uploaded_at: new Date().toISOString(),
      });
    }
    if (missingDocuments.length > 0) {
      await createNotification(user.id, 'missing_doc', `Missing Documents for Claim: ${title}`,
        `Still needed for ${pet.name}'s claim: ${missingDocuments.join('; ')}.`);
    }
    await createNotification(user.id, 'claim', `Claim Submitted: ${title}`,
      `Your $${Number(amount).toFixed(2)} claim for ${pet.name} has been submitted.`);
    return jsonResponse({ id, message: 'Claim submitted', checklist: checklistState, missingDocuments }, 201);
  }

  const statusMatch = /^\/claims\/(\d+)\/status$/.exec(path);
  if (statusMatch && method === 'PATCH') {
    const denied = requireAuth(); if (denied) return denied;
    const valid = ['Submitted', 'Under Review', 'Approved', 'Rejected', 'Completed'];
    if (!valid.includes(fields.status)) return fail('Invalid claim status');
    const claim = await get('claims', Number(statusMatch[1]));
    if (!claim || claim.user_id !== user.id) return fail('Claim not found', 404);
    await put('claims', { ...claim, status: fields.status });
    await createNotification(user.id, 'claim', `Claim Status Updated: ${claim.title}`,
      `Your claim status is now "${fields.status}".`);
    return jsonResponse({ message: 'Status updated', status: fields.status });
  }

  // ---------------- DASHBOARD & NOTIFICATIONS ----------------
  if (path === '/dashboard' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const pets = await all('pets', 'user_id', user.id);
    const policiesRaw = await all('user_policies', 'user_id', user.id);
    const plans = new Map((await all('insurance_plans')).map((p) => [p.id, p]));
    const petsMap = new Map(pets.map((p) => [p.id, p]));
    const bills = await all('vet_bills', 'user_id', user.id);
    const claims = await all('claims', 'user_id', user.id);
    const notifications = await all('notifications', 'user_id', user.id);
    const activePolicies = policiesRaw.filter((p) => p.status === 'Active');
    const policies = activePolicies.map((up) => ({
      ...up, pet_name: petsMap.get(up.pet_id)?.name || '',
      plan_name: plans.get(up.plan_id)?.plan_name || '',
      provider_name: plans.get(up.plan_id)?.provider_name || '',
    })).sort((a, b) => String(a.renewal_date).localeCompare(String(b.renewal_date)));
    const monthly = activePolicies.reduce((s, p) => s + Number(p.monthly_premium || 0), 0);
    return jsonResponse({
      stats: {
        totalPets: pets.length, activePolicies: activePolicies.length,
        monthlyInsuranceExpense: monthly, annualInsuranceExpense: monthly * 12,
        totalVetBills: bills.reduce((s, b) => s + Number(b.amount || 0), 0),
        pendingClaims: claims.filter((c) => ['Submitted', 'Under Review'].includes(c.status)).length,
        completedClaims: claims.filter((c) => ['Approved', 'Completed'].includes(c.status)).length,
        unreadNotifications: notifications.filter((n) => !n.is_read).length,
      },
      recentDocuments: await Promise.all(bills.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5)
        .map(async (b) => ({ id: b.id, title: b.title, file_name: b.file_name, bill_date: b.bill_date,
          amount: b.amount, category: b.category, pet_name: petsMap.get(b.pet_id)?.name || '' }))),
      policies, upcomingRenewals: policies,
      recentClaims: claims.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5)
        .map((c) => ({ id: c.id, title: c.title, amount: c.amount, status: c.status,
          submitted_date: c.submitted_date, pet_name: petsMap.get(c.pet_id)?.name || '' })),
      reminders: notifications.filter((n) => !n.is_read).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
        .slice(0, 5).map(({ id, type, title, message, due_date }) => ({ id, type, title, message, due_date })),
      nextPremiumDate: policies[0]?.renewal_date || '',
    });
  }

  if (path === '/notifications' && method === 'GET') {
    const denied = requireAuth(); if (denied) return denied;
    const notifications = (await all('notifications', 'user_id', user.id))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return jsonResponse({ notifications });
  }

  if (path === '/notifications' && method === 'POST') {
    const denied = requireAuth(); if (denied) return denied;
    const { type = 'appointment', title, message, due_date = '' } = fields;
    if (!title || !message) return fail('Title and message are required');
    await createNotification(user.id, type, title, message, due_date);
    return jsonResponse({ message: 'Reminder created' }, 201);
  }

  const notifMatch = /^\/notifications\/(\d+)\/read$/.exec(path);
  if (notifMatch && method === 'PATCH') {
    const denied = requireAuth(); if (denied) return denied;
    const n = await get('notifications', Number(notifMatch[1]));
    if (!n || n.user_id !== user.id) return fail('Notification not found', 404);
    await put('notifications', { ...n, is_read: 1 });
    return jsonResponse({ message: 'Marked as read' });
  }

  const notifDelete = /^\/notifications\/(\d+)$/.exec(path);
  if (notifDelete && method === 'DELETE') {
    const denied = requireAuth(); if (denied) return denied;
    const n = await get('notifications', Number(notifDelete[1]));
    if (!n || n.user_id !== user.id) return fail('Notification not found', 404);
    await remove('notifications', n.id);
    return jsonResponse({ message: 'Deleted' });
  }

  return fail(`Offline route not found: ${method} ${path}`, 404);
}
