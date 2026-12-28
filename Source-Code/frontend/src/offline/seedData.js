// Bundled illustrative sample data — mirrors Source-Code/backend/db.js and server.js
export const SAMPLE_PLANS = [
  {
    provider_name: 'PawsFirst (Sample)', plan_name: 'Essential Care', species_supported: 'Both', badge: 'Affordable',
    monthly_premium: 24.99, annual_premium: 275.0, waiting_period_accident_days: 3, waiting_period_illness_days: 14,
    deductible: 500, reimbursement_pct: 70, annual_limit: '$5,000', waiting_period_specific: 'Dental illness: 6 months',
    medical_coverage: ['Accidents & Emergencies', 'Broken Bones & Sprains', 'Toxic Ingestion', 'Diagnostic X-Rays'],
    exclusions: ['Pre-existing conditions', 'Routine wellness & vaccines', 'Dental cleanings', 'Breeding & pregnancy'],
    pros: ['Lowest monthly premium', 'Short 3-day accident waiting period', 'Covers both dogs and cats'],
    cons: ['Lower $5,000 annual limit', 'Higher $500 deductible', 'No hereditary condition coverage'],
    is_sample: 1,
  },
  {
    provider_name: 'VetShield (Sample)', plan_name: 'Complete Protect', species_supported: 'Both', badge: 'Comprehensive',
    monthly_premium: 48.5, annual_premium: 540.0, waiting_period_accident_days: 2, waiting_period_illness_days: 14,
    deductible: 250, reimbursement_pct: 80, annual_limit: '$15,000', waiting_period_specific: 'Orthopedic: 6 months; Cancer: 12 months',
    medical_coverage: ['Accidents & Illnesses', 'Surgeries & Hospitalization', 'Hereditary & Congenital Conditions', 'Prescription Medications', 'Cancer Treatments'],
    exclusions: ['Pre-existing conditions', 'Cosmetic procedures', 'Elective surgeries', 'Grooming & boarding'],
    pros: ['Strong $15,000 annual limit', 'Covers hereditary & chronic conditions', '80% reimbursement rate'],
    cons: ['Higher monthly cost', '14-day illness waiting period', 'Wellness add-on costs extra'],
    is_sample: 1,
  },
  {
    provider_name: 'CanineGuard (Sample)', plan_name: 'Active Dog Pro', species_supported: 'Dog', badge: 'Best for Dogs',
    monthly_premium: 54.0, annual_premium: 599.0, waiting_period_accident_days: 1, waiting_period_illness_days: 14,
    deductible: 200, reimbursement_pct: 90, annual_limit: 'Unlimited', waiting_period_specific: 'Orthopedic: 6 months (waivable with vet exam)',
    medical_coverage: ['Unlimited Accident & Illness', 'Cruciate Ligament (ACL) & Hip Dysplasia', 'Emergency Surgery', 'Physical Therapy & Rehab', 'Prescription Meds'],
    exclusions: ['Pre-existing conditions', '6-month orthopedic waiting period unless waived', 'Routine dental prophylaxis'],
    pros: ['Unlimited annual claim limit', '90% reimbursement rate', 'Tailored for active & large-breed dogs'],
    cons: ['Dog-only plan', 'Higher premium for senior dogs', 'Orthopedic waiting period applies'],
    is_sample: 1,
  },
  {
    provider_name: 'WhiskerSafe (Sample)', plan_name: 'Feline Wellness+', species_supported: 'Cat', badge: 'Best for Cats',
    monthly_premium: 31.0, annual_premium: 345.0, waiting_period_accident_days: 2, waiting_period_illness_days: 10,
    deductible: 250, reimbursement_pct: 80, annual_limit: '$10,000', waiting_period_specific: 'Dental illness: 6 months; Chronic kidney: 12 months',
    medical_coverage: ['Feline Illnesses (Kidney, Diabetes, UTI)', 'Accidents & Foreign Body Ingestion', 'Dental Illness & Extractions', 'Diagnostic Lab Work'],
    exclusions: ['Pre-existing conditions', 'Routine flea/tick prevention', 'Non-medical boarding'],
    pros: ['Shorter 10-day illness waiting period', 'Covers common feline chronic illnesses', 'Includes dental illness'],
    cons: ['Cat-only plan', '$10,000 annual cap', 'No routine vaccine coverage'],
    is_sample: 1,
  },
  {
    provider_name: 'TailoredPet (Sample)', plan_name: 'Senior Companion', species_supported: 'Both', badge: 'Senior Friendly',
    monthly_premium: 62.0, annual_premium: 690.0, waiting_period_accident_days: 3, waiting_period_illness_days: 14,
    deductible: 300, reimbursement_pct: 80, annual_limit: '$12,000', waiting_period_specific: 'Cancer & arthritis: 12 months',
    medical_coverage: ['Senior Illness & Arthritis', 'Cancer & Chemotherapy', 'Diagnostics & MRI/CT', 'Hospitalization & ICU', 'Palliative Care'],
    exclusions: ['Pre-existing conditions diagnosed before enrollment', 'Experimental treatments'],
    pros: ['No upper age limit for enrollment', 'Covers arthritis & chronic senior care', 'Includes MRI/CT diagnostics'],
    cons: ['Highest monthly premium', '$300 annual deductible'],
    is_sample: 1,
  },
];

export const PLAIN_LANGUAGE_TERMS = [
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
    simple: 'Things the policy clearly does not pay for, such as pre-existing conditions, routine vaccines, grooming, or cosmetic procedures.',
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

export const CLAIM_CHECKLIST = [
  { id: 'itemized_bill', label: 'Itemized veterinary bill / invoice', hint: 'Lists each treatment, date, and cost' },
  { id: 'payment_receipt', label: 'Proof of payment / receipt', hint: 'Shows that you paid the vet bill' },
  { id: 'medical_records', label: 'Medical records / diagnosis note', hint: 'Explains the condition and treatment given' },
  { id: 'prescription', label: 'Prescription or treatment plan', hint: 'Needed for medication or follow-up care claims' },
];

export const COVERAGE_FILTERS = {
  accident: ['Accident', 'Emergency', 'Broken', 'Injury'],
  illness: ['Illness', 'Hospitalization', 'Cancer', 'Diabetes', 'Kidney', 'Arthritis'],
  hereditary: ['Hereditary', 'Congenital', 'Hip Dysplasia'],
  dental: ['Dental'],
  medication: ['Medication', 'Prescription'],
  diagnostics: ['X-Ray', 'Diagnostic', 'Lab Work', 'MRI', 'CT'],
  unlimited: ['Unlimited'],
};

export const SAMPLE_DISCLAIMER =
  'Sample insurance data for demonstration only. Verify actual terms with the insurer.';
