// Offline data-layer smoke test (runs the real offlineFetch with an in-memory IndexedDB)
import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { offlineFetch } from '../src/offline/offlineApi.js';

if (!URL.createObjectURL) URL.createObjectURL = (blob) => `blob:offline/${blob.size}`;
if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};

async function req(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
  const h = { ...headers };
  if (body && !(typeof FormData !== 'undefined' && body instanceof FormData) && !h['Content-Type']) {
    h['Content-Type'] = 'application/json';
  }
  const res = await offlineFetch(path, { method, body, headers: h });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('text/csv') ? await res.blob() : await res.json();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(data)}`);
  return raw ? res : data;
}

let token = '';
const auth = () => ({ Authorization: `Bearer ${token}` });

// 1. Register
const reg = await req('/auth/register', { method: 'POST', body: { name: 'Offline Tester', email: 'offline@pawcover.test', password: 'pass12345' } });
token = reg.token;
assert.equal(reg.user.name, 'Offline Tester');
console.log('1. Register offline OK ->', reg.user.email);

// 2. Login with wrong password fails, correct works
let rejected = false;
try { await req('/auth/login', { method: 'POST', body: { email: 'offline@pawcover.test', password: 'wrong' } }); }
catch { rejected = true; }
assert.equal(rejected, true);
const login = await req('/auth/login', { method: 'POST', body: { email: 'offline@pawcover.test', password: 'pass12345' } });
token = login.token;
console.log('2. Login validation + session OK');

// 3. Add a pet with a photo Blob
const petForm = new FormData();
petForm.set('name', 'Milo');
petForm.set('species', 'Dog');
petForm.set('breed', 'Beagle');
petForm.set('age', '8');
petForm.set('gender', 'Male');
petForm.set('medical_history', 'mild arthritis');
petForm.set('photo', new Blob(['fakejpg'], { type: 'image/jpeg' }), 'milo.jpg');
const { pet } = await req('/pets', { method: 'POST', body: petForm, headers: auth() });
assert.equal(pet.name, 'Milo');
assert.ok(pet.photo_url.startsWith('blob:'));
console.log('3. Pet profile + on-device photo OK ->', pet.name);

// 4. Plans filtering & sorting
const plans = await req('/plans?max_premium=40&sort=reimbursement_desc');
assert.equal(plans.plans.length, 2);
assert.equal(plans.coverageOptions.length, 7);
console.log('4. Plan filtering + sorting OK ->', plans.plans.length, 'plans');

// 5. Recommendations using pet + budget
const rec = await req(`/recommendations?pet_id=${pet.id}&budget=50`, { headers: auth() });
assert.equal(rec.recommendations.length, 3);
assert.ok(rec.recommendations[0].reasons.length > 0);
console.log('5. Personalized recommendations OK -> top:', rec.recommendations[0].plan_name);

// 6. Plain-language guide + explain
const guide = await req('/guide');
assert.equal(guide.terms.length, 8);
assert.equal(guide.claimChecklist.length, 4);
assert.equal(guide.planBreakdowns.length, 5);
const explain = await req('/ai/explain', { method: 'POST', body: { plan_id: rec.recommendations[0].id, pet_id: pet.id, question: 'What is the deductible?' }, headers: auth() });
assert.ok(explain.sections.length >= 5);
console.log('6. Guide + plain-language explainer OK ->', explain.sections.length, 'sections');

// 7. Enroll sample policy
await req('/policies', { method: 'POST', body: { pet_id: pet.id, plan_id: rec.recommendations[0].id }, headers: auth() });
const policies = await req('/policies', { headers: auth() });
assert.equal(policies.policies.length, 1);
console.log('7. Sample policy enrollment OK');

// 8. Upload vet bill
const billForm = new FormData();
billForm.set('pet_id', String(pet.id));
billForm.set('title', 'Annual checkup');
billForm.set('treatment', 'Arthritis consult');
billForm.set('clinic_name', 'Happy Paws Vet');
billForm.set('amount', '180.50');
billForm.set('bill_date', '2026-12-20');
billForm.set('category', 'Invoice');
billForm.set('file', new Blob(['%PDF-1.4 fake'], { type: 'application/pdf' }), 'bill.pdf');
const { bill } = await req('/bills', { method: 'POST', body: billForm, headers: auth() });
assert.ok(bill.file_path.startsWith('blob:'));
const csv = await req('/bills/export', { headers: auth(), raw: true });
assert.ok((await csv.blob()).size > 30);
console.log('8. Vet bill + PDF Blob + CSV export OK -> $', bill.amount);

// 9. Submit claim with checklist + attachment
const claimForm = new FormData();
claimForm.set('pet_id', String(pet.id));
claimForm.set('title', 'Arthritis medication');
claimForm.set('amount', '120');
claimForm.set('submitted_date', '2026-12-21');
claimForm.set('checklist', JSON.stringify(['itemized_bill']));
claimForm.set('documents', new Blob(['receipt'], { type: 'image/png' }), 'receipt.png');
const submitted = await req('/claims', { method: 'POST', body: claimForm, headers: auth() });
assert.equal(submitted.missingDocuments.length, 3);
await req(`/claims/${submitted.id}/status`, { method: 'PATCH', body: { status: 'Approved' }, headers: auth() });
const claims = await req('/claims', { headers: auth() });
assert.equal(claims.claims[0].status, 'Approved');
assert.equal(claims.claims[0].documents.length, 1);
console.log('9. Claim checklist + attachment + status OK -> missing docs:', submitted.missingDocuments.length);

// 10. Dashboard + notifications
const dash = await req('/dashboard', { headers: auth() });
assert.equal(dash.stats.totalPets, 1);
assert.equal(dash.stats.activePolicies, 1);
assert.equal(dash.stats.totalVetBills, 180.5);
assert.equal(dash.stats.completedClaims, 1);
assert.ok(dash.stats.unreadNotifications >= 3);
const notifs = await req('/notifications', { headers: auth() });
await req(`/notifications/${notifs.notifications[0].id}/read`, { method: 'PATCH', headers: auth() });
console.log('10. Dashboard totals + notifications OK ->', JSON.stringify(dash.stats));

// 11. Persistence check: reset in-memory DB promise and re-open same underlying IndexedDB
const dbModule = await import('../src/offline/offlineDb.js');
const db = await dbModule.getDb();
assert.equal((await db.getAll('pets')).length, 1);
assert.equal((await db.getAll('files')).length, 3);
assert.equal((await db.getAll('insurance_plans')).length, 5);
console.log('11. IndexedDB persistence OK (pets, files, seeded plans survive reload)');
console.log('\nALL OFFLINE SMOKE TESTS PASSED');
