# PawCover — Implementation Plan

## Goal (from Statement & Outcome)

**Statement:** PawCover is an AI-powered pet insurance comparison and management platform that helps pet owners find, compare, understand, and manage insurance plans for their dogs and cats.

**Outcome (done when you open the app):** A user can open PawCover, add a pet profile, compare sample insurance plans side-by-side with clear explanations, ask the AI assistant insurance questions, upload/organize vet bills, track claims, and see a dashboard summarizing pets, policies, expenses, and claims — all in a responsive, polished Material 3 Flutter app that works offline-first with local persistence.

> **Data honesty note:** The app will use clearly labeled *sample/demo* insurance plan data bundled locally (no invented real provider pricing/terms presented as live). AI assistant responses are generated from in-app guidance logic / configured AI integration and must not fabricate provider-specific policy terms.

## Screens & bottom navigation

**Bottom navigation (5 tabs):**
1. **Home** — hero/CTA, quick actions, highlights.
2. **Compare** — plan comparison table + recommendations.
3. **Pets** — pet profiles list/detail.
4. **Claims/Bills** — segmented view for vet bills and claims tracking.
5. **Dashboard** — summary metrics and reminders.

**All screens (one line each):**
- `HomeScreen` — Landing hero (“Protect Your Pets. Secure Their Future.”), CTA buttons, value props, friendly pet imagery.
- `LoginScreen` / `RegisterScreen` — Secure local-account auth (email/password) with validation; session gate.
- `PetListScreen` — List of registered pets with add/edit/delete and photo.
- `PetFormScreen` — Add/edit pet (name, breed, age, gender, type dog/cat, medical history, photo).
- `CompareScreen` — Side-by-side comparison of sample plans (premium, waiting periods, coverage, exclusions, limits) + filters.
- `PlanDetailScreen` — Full plan details, coverage/exclusions, transparent pros/limitations.
- `AssistantScreen` — AI chat UI for insurance Q&A, term explanations, personalized suggestions based on pet/budget inputs.
- `BillsScreen` — Upload/store vet bills & receipts, organized by pet/date, expense history.
- `ClaimsScreen` — Submit/manage claims, upload documents, status tracking (Submitted/Under Review/Approved/Rejected), history.
- `DashboardScreen` — Totals (pets, active policies, monthly/total vet expenses, pending/completed claims), renewal reminders.
- `SettingsScreen` — Profile, notifications toggles, theme (light/dark/system), about/disclaimer, data management.

## Data model & local persistence (offline-first)

**Approach:** Offline-first using a local relational store (`sqflite` for mobile/desktop, `sqflite_common_ffi_web`/compatible web storage fallback via `shared_preferences` + JSON or `sembast_web` depending on Flutter web support at build time). Repository pattern separates UI from data. Files/documents stored in app documents directory with paths saved in DB; web uses bytes/base64-backed storage where needed.

**Core models:**
- `User` — id, name, email, passwordHash (local), createdAt.
- `Pet` — id, userId, name, type (dog/cat), breed, age, gender, medicalHistory, photoPath, createdAt.
- `InsurancePlan` (sample catalog, bundled JSON) — id, providerName (sample), planName, monthlyPremium, annualPremium, waitingPeriodDays, coverageLimit, exclusions[], coversAccident, coversIllness, coversSurgery, coversMedication, notes.
- `Policy` — id, petId, planId, status (active/inactive), startDate, renewalDate, monthlyPremium.
- `VetBill` — id, petId, title, amount, date, vendor, notes, attachmentPath.
- `Claim` — id, petId, policyId, billId?, type, amount, status (submitted/underReview/approved/rejected), submittedAt, updatedAt, notes.
- `ClaimDocument` — id, claimId, name, filePath.
- `Reminder/NotificationPref` — id, type, enabled, dueDate, relatedId.

**Sample data:** `assets/data/sample_plans.json` with clearly fictional/demo provider names and transparent placeholder terms.

## Theme & UI

- **Material 3**, `useMaterial3: true`.
- **Primary:** Soft Blue (`#6BAFD6` / seed-based scheme).
- **Secondary:** Mint Green (`#7ED9B9`).
- **Background:** White / light grey (`#FAFCFD`, `#F2F5F7`).
- **Accent:** Warm Orange (`#F4A261`) for CTAs/highlights.
- Modern typography (Google Fonts, e.g. Nunito/Poppins), rounded cards, subtle shadows, clean icons.
- Friendly dog/cat illustrations (bundled SVG/PNG assets; simple vector placeholders if none available).
- Responsive layouts (mobile-first, works on Chrome/web).

## Folder-by-folder file structure (`lib/`)

```
lib/
  main.dart
  app.dart                      # MaterialApp, theme mode, routes
  core/
    theme/app_theme.dart
    constants/app_colors.dart
    constants/app_strings.dart
    utils/formatters.dart
    utils/validators.dart
    widgets/app_card.dart
    widgets/empty_state.dart
    widgets/primary_button.dart
  data/
    models/ (pet.dart, plan.dart, policy.dart, bill.dart, claim.dart, user.dart)
    repositories/ (pet_repository.dart, plan_repository.dart, bill_repository.dart, claim_repository.dart, auth_repository.dart)
    services/local_db_service.dart
    services/storage_service.dart
    services/notification_service.dart
    sources/sample_plans_data.dart
  features/
    auth/ (login_screen.dart, register_screen.dart, auth_controller.dart)
    home/home_screen.dart
    pets/ (pet_list_screen.dart, pet_form_screen.dart, pet_detail_screen.dart)
    compare/ (compare_screen.dart, plan_detail_screen.dart, recommendation_service.dart)
    assistant/ (assistant_screen.dart, assistant_service.dart, chat_message.dart)
    bills/ (bills_screen.dart, bill_form_screen.dart)
    claims/ (claims_screen.dart, claim_form_screen.dart, claim_detail_screen.dart)
    dashboard/dashboard_screen.dart
    settings/settings_screen.dart
  navigation/
    app_router.dart
    main_shell.dart             # bottom nav shell
```

## Milestones (each a small, commit-ready increment)

| Milestone | Delivers | Screenshot | Verification |
|---|---|---|---|
| **M1 — Foundation & shell** | Flutter project created in `Source-Code/`, Material 3 theme (light/dark), app shell with 5-tab bottom nav, Home screen hero/CTAs, placeholder screens, sample asset wiring. | `01-home.png` (Home screen) | `flutter analyze`, `flutter test` (smoke test) |
| **M2 — Pet profiles** | Pet model + local persistence, pet list/add/edit/delete, photo picker, pet detail; data feeds other screens. | `02-pets.png` (Pet list/form) | `flutter analyze`, `flutter test` (model/repo tests) |
| **M3 — Insurance comparison & recommendations** | Sample plan catalog (bundled JSON), comparison table/cards, filters (pet/budget/coverage), plan detail, recommendation engine with transparent reasoning. | `03-compare.png` (Comparison screen) | `flutter analyze`, `flutter test` (recommendation logic tests) |
| **M4 — AI assistant** | Chat UI, local rule-based assistant that explains terms/waiting periods/exclusions/claims and gives personalized suggestions from selected pet + budget + plans (no fabricated provider facts). | `04-assistant.png` (Assistant chat) | `flutter analyze`, `flutter test` (assistant response tests) |
| **M5 — Bills & claims** | Vet bill upload/list/filter by pet/date, expense history; claim submission, document attachment, status tracking/history, dashboard data hooks. | `05-claims-bills.png` (Claims or bills view) | `flutter analyze`, `flutter test` (claim/bill model tests) |
| **M6 — Dashboard, auth, settings & polish** | Dashboard metrics/reminders, local auth (register/login) + session gate, settings/notifications/theme toggle, final polish/responsive tweaks, README updates. | `06-dashboard.png` (Dashboard) | `flutter analyze`, `flutter test` (full suite) |

> If a milestone is too large for one clean commit, it will be split (e.g., M2a/M2b) while keeping each commit working.

## Verification at each milestone

- `flutter analyze` — must report **0 issues/errors** (warnings addressed or justified).
- `flutter test` — all tests pass; real output pasted in chat.
- Manual smoke run on Chrome (`flutter run -d chrome --web-port=8080`) for the screenshot milestone.
- Screenshot captured via the provided PowerShell script to `assets/screenshots/NN-short-name.png`.

## Risks / open questions

1. **Flutter not installed on this machine (current blocker).** `flutter` and `adb` are not on PATH. Steps 3–5 cannot run until Flutter SDK is available. **Question:** Is Flutter installed elsewhere on this machine? If so, provide the path.
2. **Not a git repository / no `origin` remote.** Required by workflow for commits/pushes. **Question:** Should I `git init` here, and what is the `origin` remote URL? (I will not invent one.)
3. **“AI-powered” assistant without external API keys.** No secrets should be committed; no API key was provided. Plan: implement a robust on-device/rule-based insurance assistant that answers from app data and insurance glossary, with a clean adapter interface so a real LLM API can be plugged in later via user-provided config (not committed).
4. **Real insurance provider data.** The prompt requires comparison but also says “Do not invent insurance provider details or policy terms.” Plan: use clearly labeled **sample/demo plans** with fictional provider names and generic/example values; UI will show a “sample data / for demonstration” disclaimer.
5. **Document upload on web vs mobile.** File picking behaves differently across platforms; will use `file_picker`/`image_picker` with web-safe handling.
6. **Keylogger check (Windows).** `klog_main.exe` exists in `setup/keylogger/Windows/`; Step 5 requires running `check.ps1` and confirming logging. Will report actual status (no faking).
7. **APK/AAB build requires Android toolchain** (Android SDK/JDK) in addition to Flutter; will report real outcome.
8. **Commit workflow depends on git repo + staged files + keylogger logs.** The changelog skill expects a git repo and keylogger logs; this will be addressed once git/origin is set up.
9. **Scope size vs. 20-commit target.** Will split milestones into small meaningful commits (not padded/no-op) to reach ~20 where natural.
