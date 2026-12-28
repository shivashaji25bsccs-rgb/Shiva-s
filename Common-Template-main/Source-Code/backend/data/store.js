import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'db.json');

const SAMPLE_PLANS = [
  {
    id: 'plan-1',
    provider: 'PawShield Assurance',
    planName: 'Essential Accident & Illness',
    isSample: true,
    species: ['dog', 'cat'],
    monthlyPremium: 34,
    annualPremium: 380,
    coveragePercent: 80,
    waitingPeriodDays: 14,
    accidentWaitingDays: 2,
    illnessWaitingDays: 14,
    orthopedicWaitingDays: 180,
    annualLimit: 10000,
    perClaimLimit: 3500,
    deductible: 250,
    copayPercent: 20,
    accidentCoverage: true,
    illnessCoverage: true,
    preExistingExclusions: 'Pre-existing conditions diagnosed or showing symptoms before enrollment or during waiting periods are excluded.',
    highlights: ['24/7 Vet Telehealth', 'Prescription Meds', 'Diagnostic Lab Tests'],
    rating: 4.7
  },
  {
    id: 'plan-2',
    provider: 'WhiskerCare Plus',
    planName: 'Complete Pet Wellness',
    isSample: true,
    species: ['dog', 'cat'],
    monthlyPremium: 58,
    annualPremium: 650,
    coveragePercent: 90,
    waitingPeriodDays: 14,
    accidentWaitingDays: 0,
    illnessWaitingDays: 14,
    orthopedicWaitingDays: 90,
    annualLimit: 25000,
    perClaimLimit: 10000,
    deductible: 100,
    copayPercent: 10,
    accidentCoverage: true,
    illnessCoverage: true,
    preExistingExclusions: 'Curable pre-existing conditions may be reconsidered after 12 months symptom-free.',
    highlights: ['90% Reimbursement', 'Dental Illness Included', 'Alternative Therapies'],
    rating: 4.9
  },
  {
    id: 'plan-3',
    provider: 'TailGuard Direct',
    planName: 'Budget Accident Only',
    isSample: true,
    species: ['dog', 'cat'],
    monthlyPremium: 16,
    annualPremium: 180,
    coveragePercent: 70,
    waitingPeriodDays: 5,
    accidentWaitingDays: 5,
    illnessWaitingDays: 0,
    orthopedicWaitingDays: 0,
    annualLimit: 5000,
    perClaimLimit: 2000,
    deductible: 500,
    copayPercent: 30,
    accidentCoverage: true,
    illnessCoverage: false,
    preExistingExclusions: 'All illnesses and pre-existing injuries are excluded. Covers unexpected accidents only.',
    highlights: ['Lowest Monthly Cost', 'Emergency ER Visits', 'Fractures & Toxic Ingestion'],
    rating: 4.3
  },
  {
    id: 'plan-4',
    provider: 'FurryFriend Mutual',
    planName: 'Canine Pro Unlimited',
    isSample: true,
    species: ['dog'],
    monthlyPremium: 72,
    annualPremium: 810,
    coveragePercent: 90,
    waitingPeriodDays: 30,
    accidentWaitingDays: 3,
    illnessWaitingDays: 30,
    orthopedicWaitingDays: 180,
    annualLimit: 100000,
    perClaimLimit: 25000,
    deductible: 200,
    copayPercent: 10,
    accidentCoverage: true,
    illnessCoverage: true,
    preExistingExclusions: 'Chronic pre-existing conditions, hereditary conditions prior to policy start, and breeding costs excluded.',
    highlights: ['High $100k Annual Cap', 'Hip Dysplasia Covered', 'Specialist Referrals'],
    rating: 4.8
  },
  {
    id: 'plan-5',
    provider: 'PurrProtect Insurance',
    planName: 'Feline Comfort Plan',
    isSample: true,
    species: ['cat'],
    monthlyPremium: 26,
    annualPremium: 290,
    coveragePercent: 80,
    waitingPeriodDays: 14,
    accidentWaitingDays: 1,
    illnessWaitingDays: 14,
    orthopedicWaitingDays: 90,
    annualLimit: 15000,
    perClaimLimit: 5000,
    deductible: 150,
    copayPercent: 20,
    accidentCoverage: true,
    illnessCoverage: true,
    preExistingExclusions: 'Pre-existing urinary, kidney, or dental conditions noted prior to coverage start are excluded.',
    highlights: ['Tailored for Indoor/Outdoor Cats', 'Kidney & UTI Coverage', 'Cancer Diagnostics'],
    rating: 4.6
  }
];

function createInitialDb() {
  const demoUserId = 'user-demo-1';
  const passwordHash = bcrypt.hashSync('Demo1234!', 10);

  return {
    users: [
      {
        id: demoUserId,
        name: 'Alex Morgan',
        email: 'demo@pawcover.ai',
        passwordHash,
        phone: '+1 (555) 234-8910',
        address: '742 Evergreen Terrace, Austin, TX',
        notificationsEnabled: {
          claimUpdates: true,
          missingDocs: true,
          policyRenewals: true,
          waitingPeriods: true
        },
        createdAt: '2026-01-10T09:00:00.000Z'
      }
    ],
    pets: [
      {
        id: 'pet-1',
        userId: demoUserId,
        name: 'Bella',
        species: 'dog',
        breed: 'Golden Retriever',
        age: 3,
        gender: 'Female',
        photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=300&q=80',
        medicalHistory: 'Mild seasonal allergies (managed with antihistamines).',
        vaccinations: [
          { name: 'Rabies', date: '2026-02-15', nextDue: '2027-02-15' },
          { name: 'DHPP', date: '2026-03-01', nextDue: '2027-03-01' }
        ],
        createdAt: '2026-01-15T10:00:00.000Z'
      },
      {
        id: 'pet-2',
        userId: demoUserId,
        name: 'Milo',
        species: 'cat',
        breed: 'British Shorthair',
        age: 2,
        gender: 'Male',
        photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=300&q=80',
        medicalHistory: 'Healthy, neutered, indoor cat.',
        vaccinations: [
          { name: 'FVRCP', date: '2026-04-10', nextDue: '2027-04-10' }
        ],
        createdAt: '2026-02-01T11:30:00.000Z'
      }
    ],
    policies: [
      {
        id: 'pol-1',
        userId: demoUserId,
        petId: 'pet-1',
        planId: 'plan-2',
        provider: 'WhiskerCare Plus',
        planName: 'Complete Pet Wellness',
        monthlyPremium: 58,
        coveragePercent: 90,
        deductible: 100,
        annualLimit: 25000,
        startDate: '2026-12-15',
        waitingPeriodEndDate: '2026-12-29',
        renewalDate: '2027-12-15',
        status: 'Active'
      },
      {
        id: 'pol-2',
        userId: demoUserId,
        petId: 'pet-2',
        planId: 'plan-5',
        provider: 'PurrProtect Insurance',
        planName: 'Feline Comfort Plan',
        monthlyPremium: 26,
        coveragePercent: 80,
        deductible: 150,
        annualLimit: 15000,
        startDate: '2026-05-01',
        waitingPeriodEndDate: '2026-05-15',
        renewalDate: '2027-05-01',
        status: 'Active'
      }
    ],
    bills: [
      {
        id: 'bill-1',
        userId: demoUserId,
        petId: 'pet-1',
        title: 'Annual Wellness & Allergy Checkup',
        category: 'Veterinary Bill',
        amount: 245.0,
        date: '2026-12-18',
        clinic: 'Austin Vet Clinic',
        fileName: 'bella_checkup_invoice.pdf',
        fileUrl: '',
        notes: 'Routine exam and allergy medication refill.'
      },
      {
        id: 'bill-2',
        userId: demoUserId,
        petId: 'pet-2',
        title: 'FVRCP Booster & Lab Panel',
        category: 'Vaccination Record',
        amount: 140.0,
        date: '2026-12-10',
        clinic: 'Oakwood Animal Hospital',
        fileName: 'milo_fvrcp_record.pdf',
        fileUrl: '',
        notes: 'Annual booster vaccination.'
      }
    ],
    claims: [
      {
        id: 'claim-1',
        userId: demoUserId,
        petId: 'pet-1',
        policyId: 'pol-1',
        treatmentTitle: 'Emergency Paw Laceration Treatment',
        treatmentDetails: 'Stitches, antibiotics, and follow-up bandage change at Austin Vet Clinic.',
        claimAmount: 420.0,
        submittedDate: '2026-12-20',
        status: 'Under Review',
        supportingDocs: ['bella_checkup_invoice.pdf'],
        updatedAt: '2026-12-22T14:00:00.000Z'
      },
      {
        id: 'claim-2',
        userId: demoUserId,
        petId: 'pet-2',
        policyId: 'pol-2',
        treatmentTitle: 'Diagnostic Bloodwork & X-Ray',
        treatmentDetails: 'Abdominal X-ray and blood chemistry panel.',
        claimAmount: 310.0,
        submittedDate: '2026-11-28',
        status: 'Paid',
        supportingDocs: ['milo_fvrcp_record.pdf'],
        updatedAt: '2026-12-08T10:15:00.000Z'
      }
    ],
    notifications: [
      {
        id: 'notif-1',
        userId: demoUserId,
        type: 'claim',
        title: 'Claim #claim-1 Under Review',
        message: 'Your claim for Bella (Emergency Paw Laceration Treatment) is currently under review by WhiskerCare Plus.',
        read: false,
        createdAt: '2026-12-22T14:00:00.000Z'
      },
      {
        id: 'notif-2',
        userId: demoUserId,
        type: 'waiting_period',
        title: 'Waiting Period Completing Soon',
        message: "Bella's 14-day illness waiting period for Complete Pet Wellness ends on 2026-12-29.",
        read: false,
        createdAt: '2026-12-25T09:00:00.000Z'
      },
      {
        id: 'notif-3',
        userId: demoUserId,
        type: 'document',
        title: 'Missing Document Reminder',
        message: 'Please ensure itemized clinic receipts are attached for faster claim settlement.',
        read: true,
        createdAt: '2026-12-19T16:30:00.000Z'
      }
    ],
    plans: SAMPLE_PLANS
  };
}

export function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

export function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}
