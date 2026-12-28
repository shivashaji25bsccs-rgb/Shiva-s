// PawCover localhost preview - interactive demo (sample data, localStorage)
const STORAGE_KEY = 'pawcover_demo_v1';

const defaultState = {
  user: null, // {name, email}
  pets: [
    { id: 'p1', name: 'Bruno', type: 'Dog', breed: 'Golden Retriever', age: 3, gender: 'Male', medical: 'Seasonal allergy. Annual vaccination up to date.', photo: '' },
    { id: 'p2', name: 'Mochi', type: 'Cat', breed: 'Indie Cat', age: 2, gender: 'Female', medical: 'No known conditions. Spayed.', photo: '' }
  ],
  bills: [
    { id: 'b1', pet: 'Bruno', date: '2026-12-10', title: 'Vaccination & checkup', clinic: 'Happy Paws Clinic', amount: 2200, receipt: 'receipt-bruno-vaccination.pdf' },
    { id: 'b2', pet: 'Bruno', date: '2026-11-02', title: 'Skin allergy consultation', clinic: 'City Vet Care', amount: 4050, receipt: 'invoice-1102.jpg' },
    { id: 'b3', pet: 'Mochi', date: '2026-10-18', title: 'Deworming & wellness exam', clinic: 'Happy Paws Clinic', amount: 2200, receipt: 'mochi-wellness.pdf' }
  ],
  claims: [
    { id: 'CLM-1024', pet: 'Bruno', type: 'Illness', date: '2026-12-11', amount: 4200, status: 'Under Review', docs: ['invoice-1102.jpg'], notes: 'Skin allergy treatment.' },
    { id: 'CLM-1018', pet: 'Mochi', type: 'Accident', date: '2026-10-20', amount: 2850, status: 'Approved', docs: ['mochi-wellness.pdf'], notes: 'Minor injury treatment.' },
    { id: 'CLM-1011', pet: 'Bruno', type: 'Surgery', date: '2026-08-05', amount: 12500, status: 'Submitted', docs: [], notes: 'Dental procedure.' }
  ],
  settings: { renewal: true, claim: true, docs: true, bills: false }
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(defaultState), ...parsed };
  } catch (e) {
    return structuredClone(defaultState);
  }
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
let state = loadState();

// ---------- Navigation ----------
const pageMeta = {
  home: { title: 'Home', eyebrow: 'Welcome to PawCover' },
  dashboard: { title: 'Dashboard', eyebrow: 'Overview' },
  pets: { title: 'My Pets', eyebrow: 'Pet profiles' },
  compare: { title: 'Compare Plans', eyebrow: 'Insurance comparison' },
  assistant: { title: 'AI Assistant', eyebrow: 'Ask PawCover' },
  bills: { title: 'Vet Bills', eyebrow: 'Medical expenses' },
  claims: { title: 'Claims', eyebrow: 'Claims management' },
  settings: { title: 'Settings', eyebrow: 'Preferences' },
  auth: { title: 'Account', eyebrow: 'Sign in or register' }
};

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  document.querySelectorAll('.nav-item[data-page]').forEach(btn => btn.classList.toggle('active', btn.dataset.page === page));
  const meta = pageMeta[page] || { title: page, eyebrow: 'PawCover' };
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageEyebrow').textContent = meta.eyebrow;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (page === 'dashboard') renderDashboard();
  if (page === 'pets') renderPets();
  if (page === 'bills') renderBills();
  if (page === 'claims') renderClaims();
  if (page === 'compare') { syncComparePetOptions(); updateRecommendation(); }
  if (page === 'assistant') syncAssistantContext();
}
window.showPage = showPage;

// ---------- Toast / modal ----------
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove('show'), 2600);
}
function showModal(title, sub, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalSub').textContent = sub || '';
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('show');
}
function hideModal() { document.getElementById('modalOverlay').classList.remove('show'); }
function closeModal(e) { if (e.target.id === 'modalOverlay') hideModal(); }
window.hideModal = hideModal; window.closeModal = closeModal;

// ---------- Helpers ----------
function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
function formatINR(n) {
  const num = Number(n) || 0;
  return '₹' + num.toLocaleString('en-IN');
}
function petEmoji(type) { return type === 'Cat' ? '🐱' : '🐶'; }
function uid(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }
function statusBadge(status) {
  const map = { 'Submitted': 'blue', 'Under Review': 'orange', 'Approved': 'mint', 'Rejected': 'red' };
  const cls = map[status] || 'gray';
  return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
}

// ---------- Pets ----------
function renderPets() {
  const grid = document.getElementById('petGrid');
  if (!state.pets.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🐾</div><h4>No pets yet</h4><p>Add your first pet to get personalized insurance recommendations.</p><div style="margin-top:14px;"><button class="btn btn-primary btn-sm" onclick="openPetForm()">Add your pet</button></div></div>`;
    return;
  }
  grid.innerHTML = state.pets.map(p => `
    <div class="pet-card">
      <div class="pet-card-top">
        <div class="pet-avatar ${p.type === 'Cat' ? 'cat' : 'dog'}">${petEmoji(p.type)}</div>
        <div>
          <h3 class="pet-name">${escapeHtml(p.name)}</h3>
          <p class="pet-breed">${escapeHtml(p.breed)} • ${escapeHtml(p.type)}</p>
        </div>
      </div>
      <div class="pet-meta">
        <div class="pet-meta-item"><span class="pet-meta-label">Age</span><div class="pet-meta-value">${escapeHtml(p.age)} year(s)</div></div>
        <div class="pet-meta-item"><span class="pet-meta-label">Gender</span><div class="pet-meta-value">${escapeHtml(p.gender || '—')}</div></div>
      </div>
      <div style="font-size:0.82rem; color:#6B7B87; line-height:1.65; margin-bottom:16px; min-height:42px;">
        <strong style="color:#51626E;">Medical history:</strong> ${escapeHtml(p.medical || 'No notes added.')}
      </div>
      <div class="pet-card-actions">
        <button class="btn-icon" onclick="editPet('${p.id}')">Edit</button>
        <button class="btn-icon" onclick="viewPet('${p.id}')">View</button>
        <button class="btn-icon danger" onclick="deletePet('${p.id}')">Delete</button>
      </div>
    </div>`).join('');
  syncComparePetOptions();
  syncAssistantContext();
}

function openPetForm(pet) {
  document.getElementById('petFormPanel').style.display = 'block';
  document.getElementById('petFormTitle').textContent = pet ? 'Edit pet' : 'Add a pet';
  document.getElementById('petId').value = pet ? pet.id : '';
  document.getElementById('petName').value = pet ? pet.name : '';
  document.getElementById('petType').value = pet ? pet.type : 'Dog';
  document.getElementById('petBreed').value = pet ? pet.breed : '';
  document.getElementById('petAge').value = pet ? pet.age : '';
  document.getElementById('petGender').value = pet ? pet.gender : 'Male';
  document.getElementById('petMedical').value = pet ? pet.medical : '';
  document.getElementById('petPhoto').value = '';
  document.getElementById('petFormError').textContent = '';
  document.getElementById('petFormPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function closePetForm() { document.getElementById('petFormPanel').style.display = 'none'; document.getElementById('petForm').reset(); document.getElementById('petId').value = ''; }
function savePet(e) {
  e.preventDefault();
  const name = document.getElementById('petName').value.trim();
  const type = document.getElementById('petType').value;
  const breed = document.getElementById('petBreed').value.trim();
  const age = parseFloat(document.getElementById('petAge').value);
  const gender = document.getElementById('petGender').value;
  const medical = document.getElementById('petMedical').value.trim();
  const err = document.getElementById('petFormError');
  if (!name || !breed || isNaN(age) || age < 0) { err.textContent = 'Please fill in pet name, breed, and a valid age.'; return; }
  err.textContent = '';
  const id = document.getElementById('petId').value;
  if (id) {
    const p = state.pets.find(x => x.id === id);
    if (p) Object.assign(p, { name, type, breed, age, gender, medical });
    showToast('Pet profile updated.');
  } else {
    state.pets.push({ id: uid('p'), name, type, breed, age, gender, medical, photo: '' });
    showToast('Pet added successfully.');
  }
  saveState();
  renderPets();
  closePetForm();
  renderDashboard();
}
function editPet(id) { const p = state.pets.find(x => x.id === id); if (p) openPetForm(p); }
function viewPet(id) {
  const p = state.pets.find(x => x.id === id); if (!p) return;
  showModal(p.name, `${p.type} • ${p.breed}`, `
    <div class="grid-2 gap-16">
      <div class="pet-meta-item"><span class="pet-meta-label">Type</span><div class="pet-meta-value">${escapeHtml(p.type)}</div></div>
      <div class="pet-meta-item"><span class="pet-meta-label">Breed</span><div class="pet-meta-value">${escapeHtml(p.breed)}</div></div>
      <div class="pet-meta-item"><span class="pet-meta-label">Age</span><div class="pet-meta-value">${escapeHtml(p.age)} year(s)</div></div>
      <div class="pet-meta-item"><span class="pet-meta-label">Gender</span><div class="pet-meta-value">${escapeHtml(p.gender || '—')}</div></div>
    </div>
    <div style="margin-top:16px; padding:16px; background:#F8FAFB; border-radius:12px;">
      <div class="pet-meta-label" style="margin-bottom:6px;">Medical history</div>
      <div style="font-size:0.9rem; color:#4A5C68; line-height:1.7;">${escapeHtml(p.medical || 'No notes added.')}</div>
    </div>
    <div class="form-actions"><button class="btn btn-primary" onclick="hideModal(); editPet('${p.id}');">Edit profile</button><button class="btn btn-ghost" onclick="hideModal()">Close</button></div>
  `);
}
function deletePet(id) {
  const p = state.pets.find(x => x.id === id); if (!p) return;
  if (!confirm(`Delete ${p.name}'s profile? This demo action cannot be undone.`)) return;
  state.pets = state.pets.filter(x => x.id !== id);
  saveState();
  renderPets();
  renderDashboard();
  showToast('Pet profile removed.');
}
window.openPetForm = openPetForm; window.closePetForm = closePetForm; window.savePet = savePet;
window.editPet = editPet; window.viewPet = viewPet; window.deletePet = deletePet;

// ---------- Compare / recommendations ----------
function syncComparePetOptions() {
  const sel = document.getElementById('comparePet');
  const current = sel.value;
  if (!state.pets.length) {
    sel.innerHTML = '<option value="">No pets yet — add a pet</option>';
    return;
  }
  sel.innerHTML = state.pets.map(p => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.type)}, ${escapeHtml(p.age)} yrs)</option>`).join('');
  if ([...sel.options].some(o => o.value === current)) sel.value = current;
}

function updateRecommendation() {
  const petName = document.getElementById('comparePet').value;
  const budget = Number(document.getElementById('compareBudget').value);
  const priority = document.getElementById('compareCoverage').value;
  const pet = state.pets.find(p => p.name === petName) || state.pets[0] || { name: 'your pet', type: 'pet', age: '—' };

  const plans = [
    { key: 'basic', name: 'PawSafe Basic (Sample)', monthly: 999, fit: ['budget', 'young', 'accident'] },
    { key: 'plus', name: 'PawSafe Plus (Sample)', monthly: 1499, fit: ['balanced', 'illness'] },
    { key: 'premium', name: 'PawShield Premium (Sample)', monthly: 2299, fit: ['comprehensive', 'senior'] }
  ];

  let recommended = plans[1];
  if (budget < 1200) recommended = plans[0];
  else if (budget >= 2000 && (priority === 'comprehensive' || priority === 'illness')) recommended = plans[2];
  else if (priority === 'accident' && budget < 1500) recommended = plans[0];
  else if (priority === 'balanced') recommended = budget >= 1500 ? plans[1] : plans[0];
  else if (priority === 'illness') recommended = budget >= 1500 ? plans[1] : plans[0];

  // age nudge
  if (pet.age >= 7 && budget >= 2000) recommended = plans[2];

  const reasonParts = [];
  reasonParts.push(`Based on ${pet.name} (${pet.type}, ${pet.age} years) and a budget of up to ${formatINR(budget)}/month`);
  if (priority === 'comprehensive') reasonParts.push('with a preference for comprehensive cover');
  if (priority === 'accident') reasonParts.push('with an accident-first priority');
  if (priority === 'illness') reasonParts.push('with a focus on illness and surgery cover');
  if (priority === 'balanced') reasonParts.push('with balanced coverage needs');

  let why = '';
  if (recommended.key === 'basic') why = 'it keeps the monthly cost low while still covering key accident and illness needs. Check the medication and routine-care limits before deciding.';
  if (recommended.key === 'plus') why = 'it balances monthly cost with stronger day-to-day protection, including medication cover and a higher annual limit. Review exclusions and waiting periods before choosing.';
  if (recommended.key === 'premium') why = 'it offers the broadest sample coverage and highest annual limit, which can be helpful for higher-risk or older pets. Confirm the premium fits your budget and review exclusions.';

  document.getElementById('recommendationText').innerHTML = `${reasonParts.join(' ')} , <strong>${recommended.name}</strong> may be a good starting point because ${why}`;
  document.getElementById('recommendationPills').innerHTML = [
    budget >= recommended.monthly ? 'Fits budget' : 'Above selected budget',
    recommended.key === 'basic' ? 'Lower premium' : recommended.key === 'plus' ? 'Balanced value' : 'Higher coverage limit',
    pet.age >= 7 ? 'Consider senior-pet needs' : 'Good for young/adult pets',
    'Sample plan only'
  ].map(t => `<span class="rec-pill">${escapeHtml(t)}</span>`).join('');

  // badges
  const badgeMap = { basic: 'rec-badge-basic', plus: 'rec-badge-plus', premium: 'rec-badge-premium' };
  Object.entries(badgeMap).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (k === recommended.key) { el.className = 'recommend-badge badge mint'; el.textContent = 'Recommended'; }
    else { el.className = 'recommend-badge badge gray'; el.textContent = k === 'premium' ? 'Comprehensive' : k === 'plus' ? 'Balanced' : 'Budget'; }
  });

  syncAssistantContext();
}
window.updateRecommendation = updateRecommendation;

// ---------- Assistant ----------
function syncAssistantContext() {
  const petName = document.getElementById('comparePet') ? document.getElementById('comparePet').value : (state.pets[0]?.name || 'No pet selected');
  const pet = state.pets.find(p => p.name === petName) || state.pets[0];
  const budget = document.getElementById('compareBudget') ? Number(document.getElementById('compareBudget').value) : 1500;
  const priority = document.getElementById('compareCoverage') ? document.getElementById('compareCoverage').value : 'balanced';
  const priorityLabel = { balanced: 'Balanced', accident: 'Accident focus', illness: 'Illness & surgery', comprehensive: 'Comprehensive' }[priority] || 'Balanced';
  document.getElementById('ctxPet').textContent = pet ? `${pet.name} (${pet.type}, ${pet.age} yrs)` : 'No pet selected';
  document.getElementById('ctxBudget').textContent = `Up to ${formatINR(budget)}/mo`;
  document.getElementById('ctxPriority').textContent = priorityLabel;
}

function appendMessage(role, html) {
  const wrap = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = `
    <div class="msg-avatar">${role === 'user' ? '🙂' : '🤖'}</div>
    <div class="msg-bubble">${html}</div>`;
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
}

function getAssistantReply(input) {
  const q = input.toLowerCase();
  const petName = document.getElementById('comparePet')?.value || state.pets[0]?.name;
  const pet = state.pets.find(p => p.name === petName) || state.pets[0];
  const budget = Number(document.getElementById('compareBudget')?.value || 1500);
  const priority = document.getElementById('compareCoverage')?.value || 'balanced';

  if (q.includes('waiting period')) {
    return `<p><strong>A waiting period</strong> is the time you must wait after buying a policy before certain cover starts.</p>
    <ul>
      <li><strong>Accident waiting period:</strong> often shorter (for example, a few days to a couple of weeks).</li>
      <li><strong>Illness waiting period:</strong> usually longer (for example, a few weeks).</li>
    </ul>
    <p>In the sample plans, PawShield Premium shows a shorter waiting period than Basic/Plus. Always check the real policy document for exact terms.</p>`;
  }
  if (q.includes('not covered') || q.includes('exclusion')) {
    return `<p><strong>Exclusions</strong> are things an insurance policy does not pay for. Common examples include:</p>
    <ul>
      <li>Pre-existing conditions (health issues your pet had before cover started)</li>
      <li>Cosmetic or elective procedures</li>
      <li>Breeding/pregnancy-related costs (depends on policy)</li>
      <li>Waiting-period claims (treatment during the waiting period)</li>
    </ul>
    <p>Always read the exclusions section carefully. PawCover shows sample exclusions for demo only — real exclusions depend on the insurer.</p>`;
  }
  if (q.includes('claim') && (q.includes('file') || q.includes('submit') || q.includes('how'))) {
    return `<p>Here's a simple way to file a pet insurance claim:</p>
    <ul>
      <li><strong>1. Visit the vet</strong> and keep the invoice, prescription, and medical notes.</li>
      <li><strong>2. Submit the claim</strong> in PawCover (Claims page) with pet, date, amount, and notes.</li>
      <li><strong>3. Upload documents</strong> like bills, reports, and prescriptions.</li>
      <li><strong>4. Track status</strong>: Submitted → Under Review → Approved/Rejected.</li>
    </ul>
    <p>If the insurer asks for missing documents, upload them quickly to avoid delays.</p>`;
  }
  if (q.includes('annual coverage') || q.includes('coverage limit')) {
    return `<p><strong>Annual coverage limit</strong> is the maximum amount the insurer will pay in a policy year.</p>
    <p>For example, a ₹2,00,000 annual limit means eligible claims are covered up to that total for the year (subject to policy terms). If costs go above the limit, you pay the extra amount.</p>`;
  }
  if (q.includes('best') || q.includes('recommend') || q.includes('which plan') || q.includes('my dog') || q.includes('my cat')) {
    const name = pet ? pet.name : 'your pet';
    const type = pet ? pet.type.toLowerCase() : 'pet';
    let pick = 'PawSafe Plus (Sample)';
    let reason = 'it balances cost and coverage, including medication and a higher annual limit.';
    if (budget < 1200) { pick = 'PawSafe Basic (Sample)'; reason = 'it fits a tighter budget while covering core accident and illness needs.'; }
    else if (budget >= 2000 && (priority === 'comprehensive' || (pet && pet.age >= 7))) { pick = 'PawShield Premium (Sample)'; reason = 'it offers the highest sample coverage limit and broader benefits.'; }
    return `<p>For <strong>${escapeHtml(name)}</strong> (${escapeHtml(type)}, ${pet ? escapeHtml(pet.age) : '—'} yrs) with a budget up to <strong>${formatINR(budget)}/month</strong>, <strong>${pick}</strong> is a good sample starting point because ${reason}</p>
    <p><em>Tip:</em> Compare waiting periods and exclusions on the Compare Plans page. This is demo guidance, not a real insurer quote.</p>`;
  }
  if (q.includes('premium')) {
    return `<p>A <strong>premium</strong> is the amount you pay regularly (monthly or yearly) to keep the insurance policy active.</p>
    <p>Lower premiums usually mean lower limits or fewer extras. Higher premiums may offer higher limits or broader coverage. Use the Compare Plans page to see sample monthly/yearly costs.</p>`;
  }
  if (q.includes('hello') || q.includes('hi')) {
    return `<p>Hello! 👋 I can help you compare sample plans, understand waiting periods/exclusions, and explain how claims work. What would you like to know?</p>`;
  }
  return `<p>I can help with pet insurance basics in this demo.</p>
  <p>Try asking:</p>
  <ul>
    <li>"What is a waiting period?"</li>
    <li>"What is usually not covered?"</li>
    <li>"How do I file a claim?"</li>
    <li>"Which plan is best for my dog?"</li>
  </ul>
  <p>You can also use <strong>Compare Plans</strong> to see side-by-side sample coverage.</p>`;
}

function sendChat() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  appendMessage('user', `<p>${escapeHtml(text)}</p>`);
  input.value = '';
  setTimeout(() => appendMessage('bot', getAssistantReply(text)), 250);
}
function askSuggestion(text) {
  document.getElementById('chatInput').value = text;
  sendChat();
}
window.sendChat = sendChat; window.askSuggestion = askSuggestion;

// ---------- Bills ----------
function renderBills() {
  const filter = document.getElementById('billFilterPet').value;
  const tbody = document.getElementById('billsTableBody');
  const rows = state.bills.filter(b => filter === 'all' || b.pet === filter);
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state" style="margin:8px 0;"><div class="empty-icon">🧾</div><h4>No bills found</h4><p>Add a vet bill to keep your expense history organized.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = rows
    .sort((a,b) => (b.date || '').localeCompare(a.date || ''))
    .map(b => `
      <tr>
        <td>${escapeHtml(b.date)}</td>
        <td class="td-strong">${escapeHtml(b.pet)}</td>
        <td>${escapeHtml(b.title)}</td>
        <td>${escapeHtml(b.clinic || '—')}</td>
        <td class="td-strong">${formatINR(b.amount)}</td>
        <td>${b.receipt ? `<span class="badge blue">📎 ${escapeHtml(b.receipt)}</span>` : '<span style="color:#94A2AD;">None</span>'}</td>
      </tr>`).join('');

  const total = state.bills.reduce((s,b) => s + (Number(b.amount)||0), 0);
  document.getElementById('billTotal').textContent = formatINR(total);
  document.getElementById('statVet').textContent = formatINR(total);
}
function openBillForm() { document.getElementById('billFormPanel').style.display = 'block'; document.getElementById('billFormPanel').scrollIntoView({behavior:'smooth'}); syncBillPetOptions(); }
function closeBillForm() { document.getElementById('billFormPanel').style.display = 'none'; document.getElementById('billForm').reset(); }
function syncBillPetOptions() {
  const sel = document.getElementById('billPet');
  const filter = document.getElementById('billFilterPet');
  const petNames = state.pets.map(p => p.name);
  const options = petNames.length ? petNames : ['Bruno','Mochi'];
  sel.innerHTML = options.map(n => `<option>${escapeHtml(n)}</option>`).join('');
  const currentFilter = filter.value;
  filter.innerHTML = `<option value="all">All pets</option>` + options.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
  if ([...filter.options].some(o => o.value === currentFilter)) filter.value = currentFilter;
}
function saveBill(e) {
  e.preventDefault();
  const pet = document.getElementById('billPet').value;
  const date = document.getElementById('billDate').value;
  const title = document.getElementById('billTitle').value.trim();
  const amount = Number(document.getElementById('billAmount').value);
  const clinic = document.getElementById('billClinic').value.trim();
  const file = document.getElementById('billFile').files[0];
  if (!pet || !date || !title || !(amount >= 0)) { showToast('Please fill in the required bill fields.'); return; }
  state.bills.push({ id: uid('b'), pet, date, title, clinic, amount, receipt: file ? file.name : '' });
  saveState();
  renderBills();
  renderDashboard();
  closeBillForm();
  showToast('Bill saved.');
}
window.renderBills = renderBills; window.openBillForm = openBillForm; window.closeBillForm = closeBillForm; window.saveBill = saveBill;

// ---------- Claims ----------
function renderClaims() {
  const tbody = document.getElementById('claimsTableBody');
  if (!state.claims.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state" style="margin:8px 0;"><div class="empty-icon">📋</div><h4>No claims yet</h4><p>Submit a claim to track its status here.</p></div></td></tr>`;
  } else {
    tbody.innerHTML = state.claims
      .sort((a,b) => (b.date || '').localeCompare(a.date || ''))
      .map(c => `
      <tr>
        <td class="td-strong">${escapeHtml(c.id)}</td>
        <td>${escapeHtml(c.pet)}</td>
        <td>${escapeHtml(c.type)}</td>
        <td>${escapeHtml(c.date)}</td>
        <td class="td-strong">${formatINR(c.amount)}</td>
        <td>${c.docs && c.docs.length ? `<span class="badge gray">${c.docs.length} file(s)</span>` : '<span class="badge red">Missing</span>'}</td>
        <td>
          <select class="status-select" onchange="updateClaimStatus('${c.id}', this.value)">
            ${['Submitted','Under Review','Approved','Rejected'].map(s => `<option value="${s}" ${c.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </td>
      </tr>`).join('');
  }
  const counts = { Submitted:0, 'Under Review':0, Approved:0, Rejected:0 };
  state.claims.forEach(c => { counts[c.status] = (counts[c.status]||0)+1; });
  document.getElementById('claimsSubmitted').textContent = counts['Submitted'] || 0;
  document.getElementById('claimsReview').textContent = counts['Under Review'] || 0;
  document.getElementById('claimsApproved').textContent = counts['Approved'] || 0;
  document.getElementById('claimsRejected').textContent = counts['Rejected'] || 0;
}
function openClaimForm() { document.getElementById('claimFormPanel').style.display = 'block'; document.getElementById('claimFormPanel').scrollIntoView({behavior:'smooth'}); syncClaimPetOptions(); }
function closeClaimForm() { document.getElementById('claimFormPanel').style.display = 'none'; document.getElementById('claimForm').reset(); }
function syncClaimPetOptions() {
  const sel = document.getElementById('claimPet');
  const petNames = state.pets.map(p => p.name);
  const options = petNames.length ? petNames : ['Bruno','Mochi'];
  sel.innerHTML = options.map(n => `<option>${escapeHtml(n)}</option>`).join('');
}
function saveClaim(e) {
  e.preventDefault();
  const pet = document.getElementById('claimPet').value;
  const type = document.getElementById('claimType').value;
  const date = document.getElementById('claimDate').value;
  const amount = Number(document.getElementById('claimAmount').value);
  const notes = document.getElementById('claimNotes').value.trim();
  const files = [...document.getElementById('claimDocs').files].map(f => f.name);
  if (!pet || !type || !date || !(amount >= 0)) { showToast('Please complete the required claim fields.'); return; }
  state.claims.unshift({ id: uid('CLM'), pet, type, date, amount, status: 'Submitted', docs: files, notes });
  saveState();
  renderClaims();
  renderDashboard();
  closeClaimForm();
  showToast('Claim submitted (demo).');
}
function updateClaimStatus(id, status) {
  const c = state.claims.find(x => x.id === id);
  if (!c) return;
  c.status = status;
  saveState();
  renderClaims();
  renderDashboard();
  showToast(`Claim ${id} marked as ${status}.`);
}
window.renderClaims = renderClaims; window.openClaimForm = openClaimForm; window.closeClaimForm = closeClaimForm;
window.saveClaim = saveClaim; window.updateClaimStatus = updateClaimStatus;

// ---------- Dashboard ----------
function renderDashboard() {
  document.getElementById('statPets').textContent = state.pets.length;
  // demo: count 1 active policy per pet up to 1 for simplicity, but keep realistic
  const activePolicies = state.pets.length > 0 ? 1 : 0;
  document.getElementById('statPolicies').textContent = activePolicies;
  const monthly = activePolicies ? 1499 : 0;
  document.getElementById('statMonthly').textContent = formatINR(monthly);
  const vetTotal = state.bills.reduce((s,b) => s + (Number(b.amount)||0), 0);
  document.getElementById('statVet').textContent = formatINR(vetTotal);

  const pending = state.claims.filter(c => c.status === 'Submitted' || c.status === 'Under Review').length;
  const approved = state.claims.filter(c => c.status === 'Approved').length;
  const completed = state.claims.filter(c => c.status === 'Approved' || c.status === 'Rejected').length;
  document.getElementById('statPendingClaims').textContent = pending;
  document.getElementById('statApprovedClaims').textContent = approved;
  document.getElementById('statCompletedClaims').textContent = completed;

  const tbody = document.getElementById('dashboardClaimsTable');
  const recent = [...state.claims].sort((a,b)=> (b.date||'').localeCompare(a.date||'')).slice(0,4);
  tbody.innerHTML = recent.map(c => `
    <tr>
      <td class="td-strong">${escapeHtml(c.id)}</td>
      <td>${escapeHtml(c.pet)}</td>
      <td>${statusBadge(c.status)}</td>
      <td>${formatINR(c.amount)}</td>
    </tr>`).join('') || `<tr><td colspan="4" style="color:#7A8A94;">No claims yet.</td></tr>`;
}

// ---------- Auth / settings ----------
function switchAuth(tab) {
  const isLogin = tab === 'login';
  document.getElementById('loginForm').style.display = isLogin ? 'block' : 'none';
  document.getElementById('registerForm').style.display = isLogin ? 'none' : 'block';
  document.getElementById('tabLogin').classList.toggle('active', isLogin);
  document.getElementById('tabRegister').classList.toggle('active', !isLogin);
}
function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const err = document.getElementById('loginError');
  if (!email || !password) { err.textContent = 'Please enter your email and password.'; return; }
  const name = email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'PawCover User';
  state.user = { name, email };
  saveState();
  applyUser();
  err.textContent = '';
  showToast('Signed in (demo).');
  showPage('dashboard');
}
function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const pass = document.getElementById('regPassword').value;
  const confirm = document.getElementById('regConfirm').value;
  const err = document.getElementById('registerError');
  if (!name || !email) { err.textContent = 'Please enter your name and email.'; return; }
  if (pass.length < 6) { err.textContent = 'Password must be at least 6 characters.'; return; }
  if (pass !== confirm) { err.textContent = 'Passwords do not match.'; return; }
  state.user = { name, email };
  saveState();
  applyUser();
  err.textContent = '';
  showToast('Account created (demo).');
  showPage('dashboard');
}
function applyUser() {
  const name = state.user?.name || 'Guest';
  const email = state.user?.email || 'Sign in / Register';
  document.getElementById('sidebarUserName').textContent = name;
  document.getElementById('sidebarUserSub').textContent = state.user ? email : 'Sign in / Register';
  const avatar = document.querySelector('.avatar');
  avatar.textContent = (name || 'G').trim().charAt(0).toUpperCase();
  document.getElementById('settingsName').textContent = state.user ? name : 'Guest user';
  document.getElementById('settingsEmail').textContent = state.user ? email : 'Not signed in';
}
function toggleSetting(btn) {
  const on = !btn.classList.contains('on');
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-pressed', String(on));
  const map = { toggleRenewal:'renewal', toggleClaim:'claim', toggleDocs:'docs', toggleBills:'bills' };
  const key = map[btn.id];
  if (key) { state.settings[key] = on; saveState(); }
  showToast(on ? 'Notification enabled.' : 'Notification disabled.');
}
function applySettings() {
  const map = { toggleRenewal:'renewal', toggleClaim:'claim', toggleDocs:'docs', toggleBills:'bills' };
  Object.entries(map).forEach(([id, key]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const on = !!state.settings[key];
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}
function resetDemo() {
  if (!confirm('Reset all demo data (pets, bills, claims, account) in this browser?')) return;
  localStorage.removeItem(STORAGE_KEY);
  state = loadState();
  applyUser();
  applySettings();
  renderPets(); renderBills(); renderClaims(); renderDashboard(); syncComparePetOptions(); updateRecommendation();
  showToast('Demo data reset.');
  showPage('home');
}
window.switchAuth = switchAuth; window.handleLogin = handleLogin; window.handleRegister = handleRegister;
window.toggleSetting = toggleSetting; window.resetDemo = resetDemo;

// ---------- Init ----------
function init() {
  applyUser();
  applySettings();
  renderPets();
  syncBillPetOptions();
  renderBills();
  renderClaims();
  renderDashboard();
  syncComparePetOptions();
  updateRecommendation();
  // default demo values for compare
  const budget = document.getElementById('compareBudget');
  if (budget) budget.value = '1500';
  updateRecommendation();
}
document.addEventListener('DOMContentLoaded', init);
