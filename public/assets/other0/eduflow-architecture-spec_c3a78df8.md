# MASTER BUILD SPECIFICATION: EDUFLOW UGANDAN SCHOOL MANAGEMENT SYSTEM

Build **EduFlow**, a complete, production-style Ugandan School Management System built strictly with **HTML, CSS, and Vanilla JavaScript** (no React, Vue, Angular, or SPA frameworks).

Every single button, sidebar link, KPI card, chart bar, table row, tab, filter, search box, dropdown, modal form, drag-and-drop cell, import/export control, print button, and Back button must be 100% functional and connected to live persistent `localStorage` state. Never create decorative buttons or dead links.

---

## 1. FILE STRUCTURE & EXACT SCRIPT LOAD ORDER

Place static assets under `/public/` (served at `/` by Vite or static server) and load them in `/index.html` using classic `<script>` tags in this exact synchronous order:

1. `/index.html` — Persistent app shell (Sidebar + Topbar + `#app-content` + `#modal-root` + `#toast`)
   - `<meta name="theme-color" content="#142d4e" />`
   - Google Font: `Inter` (`400, 500, 600, 700, 800`)
   - `<link rel="stylesheet" href="/styles.css" />`
   - `<link rel="stylesheet" href="/eduflow-enhancements.css" />`
   - `<script src="/vendor/chart.umd.js"></script>` *(MUST be self-hosted same-origin Chart.js UMD bundle in `/public/vendor/chart.umd.js` to avoid cross-origin `"Script error."` in sandboxed iframes)*
   - Bottom scripts in exact order:
     1. `<script src="/eduflow-data.js"></script>`
     2. `<script src="/app.js"></script>`
     3. `<script src="/eduflow-modules.js"></script>`
     4. `<script src="/eduflow-portals.js"></script>`

2. `/public/eduflow-data.js` — `window.EduFlowUtils` (`formatDateDMY`, `formatUGX`, `studentPhotoSvg`, `generateQrSvg`, `GRADING_PRESETS`) + `window.EduFlowSeed` (`applyUgandanRichData(store)`).
3. `/public/app.js` — Core state (`STORAGE_KEY = "eduflow-domain-v2"`), `ROUTES`, `CORE_ROLES`, `ROLE_NAV`, RBAC guards, `navHistory` + `navCursor` + `window.eduflowContext`, hash router, modal & toast engine, core CRUD handlers, and `window.startEduFlow()` initializer (called at the bottom of `eduflow-portals.js` after all overrides register).
4. `/public/eduflow-modules.js` — Chart.js lifecycle (`EduFlowDestroyCharts`, `EduFlowAfterRender`, `try/catch` `renderChart`), Headteacher 10-card dashboard + 4 clickable graphs, Student/Class/School Performance screens, upgraded Student Directory + 8-tab Student Profile, Finance analysis/tables/receipts/bills/loans/pending approvals/expenses/salaries, Grading Presets, Interactive Drag-and-Drop Weekly Timetable Builder with strict clash detection, Deputy Headteacher Dashboard, and 7-Step Term Setup Wizard.
5. `/public/eduflow-portals.js` — Teacher Home, Teacher Timetable, Results Review, Stepwise Marks Entry + CSV Template/Import, Student Home/Profile/Digital ID/Timetable/Report Card, Parent Home + Child Switcher + Attendance/Fees/Results, School Notices Board, Enhanced Bursar Home, and `window.startEduFlow()`.

---

## 2. VISUAL DESIGN SYSTEM & APP SHELL

### Color Tokens (`styles.css` & `eduflow-enhancements.css`)
- Primary Navy (`--ef-navy` / `--navy`): `#142d4e`
- Dark Navy (`--ef-navy-dark` / `--navy-2`): `#0f213a` / `#172338`
- Accent Blue (`--ef-blue` / `--blue`): `#2f5b8f` / `#315b8c`
- Soft Blue (`--ef-blue-soft`): `#eef4fb`
- Green (`--ef-green`): `#1f7a53` (`--ef-green-soft`: `#e6f5ee`)
- Amber (`--ef-amber`): `#a85b0a` (`--ef-amber-soft`: `#fdf2e3`)
- Red (`--ef-red`): `#b42318` (`--ef-red-soft`: `#feeceb`)
- Body Text (`--ef-text`): `#475569` / `#718096`
- Borders (`--ef-border`): `#dce4ee` / `#e2e8f0`
- Page Canvas Background (`--ef-bg`): `#f4f7fb` / `#f5f7fa`
- Typography: `Inter, Arial, sans-serif`; readable body/table/form scale (`12.5px–14px`), `font-variant-numeric: tabular-nums` on all figures and UGX amounts.

### Persistent Two-Pane Shell (`/index.html`)
1. **Left Sidebar (`<aside class="sidebar">`)** — Sticky `100vh`, `268px` wide (`76px` when `body.sidebar-collapsed`), Navy (`#142d4e`):
   - **Brand Header**: White mortarboard graduation-cap SVG inside `#203e62` rounded square + `EduFlow` + `School Management System`.
   - **School/Campus Switcher (`#school-selector`)**: Shows `Greenhill Academy` / `Main Campus · Kampala`; clicking opens modal to switch school/campus.
   - **Collapse Toggle (`#sidebar-collapse-toggle`)**: Toggles compact `76px` icon-only sidebar.
   - **Menu Filter (`#nav-filter`)**: Live search box filtering sidebar items and auto-expanding matching `<details class="nav-group">` sections.
   - **Grouped Navigation (`#workspace-navigation`)**: Uses `<details class="nav-group">` collapsible groups with icons, chevron rotation, `.active` highlight (`#2f5b8f` + `#93c5fd` left border), and open-group state saved in `openNavGroups`.
   - **Bottom Identity Panel (`.identity`)**: `VIEW AS SCHOOL ROLE (DEMO)` `<select id="role-select">` listing all 9 roles, active user name (`#user-name`), scope (`#user-scope`), and direct link to `172-user-management`.
   - **Mobile Drawer**: Backdrop (`.drawer-backdrop`), close button (`.drawer-close`), and topbar hamburger (`.menu-toggle`) slide the drawer cleanly on screens `<= 760px`.

2. **Right Workspace (`<main class="workspace">`)**:
   - **Topbar (`<header class="topbar">`, `69px` white bar)**:
     - Mobile menu toggle + mobile search toggle
     - Live breadcrumb (`#breadcrumb-school` / `#breadcrumb-current`)
     - Global live search (`#record-search`) with floating `#quick-search-results` dropdown searching students, staff, classes, and pages
     - Role-sensitive quick buttons (`#quick-invoice` "Send Fee Bills", `#quick-payment` "+ Record Payment", `#quick-expense` "+ Record Spending")
     - Interactive Term pill (`#term-context`, e.g., `Term 3, 2026`) opening term switcher modal
     - Notifications/Alerts button (`#notifications-button` with unread count `#notification-count`), Download button (`#download-app-button`), Help modal (`#help-button`), sync indicator (`Local demo mode`), and `Switch Demo Login` (`#sign-out`)
   - **Main Content (`#app-content`)**: Renders page heading (`eyebrow`, `h2`, action buttons + injected Back button), KPI grids (`.ef-kpi-grid`), charts (`.chart-panel-full`, `.ef-charts-2col`), filter bars (`.ef-filter-bar`), tabs (`.ef-tabs`), tables (`.data-table` with `.ef-pagination`), forms, and printable frames.
   - **Print CSS (`@media print`)**: Hides `.sidebar`, `.topbar`, `.heading-actions`, `.ef-filter-bar`, `.ef-tabs`, `.no-print`, and `.back-button`, expanding `.id-card-frame` and `.report-card-ug` full-width.

---

## 3. LANGUAGE, FORMATTING & OFFLINE HONESTY RULES

- **Simple Ugandan Everyday English**:
  - Use *"Payments made"* (not disbursement), *"Money still owed"* (not outstanding liabilities), *"Student information"* (not learner demographics), *"Money spent"* (not expenditure), *"Classwork"* / *"Mid-Term"* / *"End of Term"*.
- **Formatting**:
  - **Dates**: Always `DD/MM/YYYY` via `EduFlowUtils.formatDateDMY()` (e.g., `09/12/2026`).
  - **Currency**: Always `UGX` with comma separators via `EduFlowUtils.formatUGX()` (e.g., `UGX 1,170,000`).
- **Honest Local-Demo Disclosures**:
  - Never fake SMS/email delivery, real Mobile Money/bank payment settlement, or server OCR. Keep all state in browser `localStorage` (`eduflow-domain-v2`), visibly label demo mode, and explain clearly when external SMS/gateway/OCR configuration is required while keeping local simulation logs transparent.

---

## 4. NAVIGATION ENGINE, STATE & ROUTING ARCHITECTURE

### Route Registry (`ROUTES` in `app.js`)
Use hash URLs `#/<route>` or `#/<route>/<id>`:
- **Dashboards & Portals**: `001-login`, `010-superadmin-dashboard`, `021-headteacher-dashboard`, `022-deputy-headteacher-dashboard`, `028-admissions-dashboard`, `178-teacher-dashboard`, `179-bursar-dashboard`, `131-library-dashboard`, `177-hr-dashboard`, `145-parent-portal-dashboard`, `154-student-dashboard`
- **Students & Admissions**: `030-student-directory`, `031-add-new-student`, `033-student-profile`, `044-student-import-from-spreadsheet`, `029-admission-application`, `220-student-welfare`
- **Performance & Exams**: `065-student-performance`, `066-class-performance`, `067-school-performance`, `075-examination-dashboard`, `076-create-examination`, `079-spreadsheet-style-marks-entry`, `082-headteacher-marks-approval`, `083-teacher-results-review`, `085-student-report-cards`, `089-grading-rules-configuration`, `091-printable-examination-marksheets`, `092-upload-photographed-or-scanned-handwritten-marksheets`, `094-extracted-marks-review-and-correction`
- **Academics, Attendance & Timetable**: `059-academic-overview`, `060-classes-management`, `062-education-levels`, `063-subjects-management`, `070-timetable-builder`, `071-teacher-timetable`, `072-teacher-subjects`, `096-attendance-dashboard`, `098-class-attendance-register`, `221-academic-years-and-terms`, `222-school-calendar`, `025-term-setup-wizard`
- **Finance & Payroll**: `104-fee-collection-analysis`, `105-finance-dashboard`, `106-fee-structure`, `107-student-fee-accounts`, `108-fee-invoices`, `109-record-payment`, `110-fee-defaulters`, `111-receipts`, `112-fee-payments-table`, `115-expense-management`, `116-daily-cashbook`, `117-financial-reports`, `118-bills-and-loans`, `119-payment-history`, `119b-pending-payments`, `184-financial-void-requests`, `185-fee-clearance-list`, `186-payment-channels`, `187-payment-reconciliation`, `188-admission-fees`, `189-fee-statements`, `224-discounts-and-bursaries`, `225-school-budgets`, `055-salary-overview`, `056-payroll-management`, `057-payslips`
- **Staff, Library, Notices & Admin**: `046-staff-directory`, `047-add-staff-member`, `048-staff-profile`, `223-staff-attendance`, `052-leave-management`, `054-employment-contracts`, `058-hr-reports`, `120-inventory-dashboard`, `132-book-catalogue`, `135-issue-book`, `136-return-book`, `138-overdue-books`, `139-library-member-records`, `141-messaging-dashboard`, `144-school-notices`, `226-school-events`, `227-password-resets`, `228-send-email`, `229-message-history`, `146-parent-child-profile`, `147-parent-attendance-view`, `148-parent-examination-results`, `149-parent-fee-statements`, `151-parent-teacher-communication`, `155-student-profile`, `156-student-timetable`, `157-student-attendance`, `158-examination-results`, `159-report-cards`, `160-student-id-card`, `011-schools-directory`, `013-school-details`, `015-subscription-plans-and-billing`, `023-school-profile-and-settings`, `162-school-reports-dashboard`, `172-user-management`, `173-role-and-permission-management`, `175-system-audit-trail`, `176-offline-synchronization-status`, `180-sync-conflict-resolution`, `181-analytics-detail`, `182-navigation-section`

### True Navigation History & Context Preservation
- Maintain `navHistory` (array of `{ route, id, context }`), `navCursor`, and `window.eduflowContext`.
- On every `setRoute(route, id, pushHistory = true, context = {})`:
  - Call `window.EduFlowDestroyCharts()` before replacing `#app-content`.
  - Truncate forward history if `navCursor < navHistory.length - 1`, push `{ route, id, context }`, update URL hash (`history.pushState`), highlight active sidebar link, auto-open its parent `<details class="nav-group">`, update breadcrumb + `<title>`, and after DOM render call `window.EduFlowAfterRender(route, id, context)`.
- Clicking `.back-button` (`data-action="go-back"`) or pressing browser Back/Forward (`popstate`) restores the exact previous `{ route, id, context }` (falling back to `defaultRouteForRole(role)` only if history is empty).
- Route dispatcher inside `render()` checks `window.EduFlowRouteHandlers[currentRoute]` first before falling back to core routes in `app.js`.

---

## 5. DATA SCHEMA & RICH UGANDAN DEMO SEED (`eduflow-data.js`)

Seed `Greenhill Academy` (`sch-greenhill`, `camp-main`, Kampala) and `Mengo Learning Centre` (`sch-mengo`), guarded by `UGANDA_MIGRATION_ID = "uganda-rich-primary-secondary-v1"` in `store.demoMigrations`:

- **9 Levels**: `Primary 5 (P.5)` through `Primary 7 (P.7)` (PLE), `Senior 1 (S.1)` through `Senior 4 (S.4)` (NCDC / UCE), `Senior 5 (S.5)` and `Senior 6 (S.6)` (UACE).
- **10 Classes**: `P.5 East`, `P.6 East`, `P.7 East`, `S.1 East`, `S.1 West`, `S.2 East`, `S.3 East`, `S.4 East`, `S.5 Science`, `S.6 Arts`.
- **8 Subjects**: `ENG` English Language, `MATH` Mathematics, `SCI` Integrated Science, `SST` Social Studies (SST), `PHY` Physics, `CHEM` Chemistry, `BIO` Biology, `ICT` ICT / Computer Studies.
- **10 Named Staff Members (with realistic UGX salaries & departments)**:
  - `Sarah Namutebi` (`Headteacher`, UGX 3,200,000)
  - `Daniel Okello` (`Deputy Headteacher`, UGX 2,450,000)
  - `Ruth Nambi` (`Bursar`, UGX 1,950,000)
  - `Samuel Ssebugwawo` (`Teacher`, Mathematics, UGX 1,450,000)
  - `Grace Nakato` (`Teacher`, English, UGX 1,400,000)
  - `Beatrice Akello` (`Teacher`, Sciences, UGX 1,480,000)
  - `Joseph Mugerwa` (`Teacher`, Humanities, UGX 1,380,000)
  - `Miriam Kyomuhendo` (`Teacher` / ICT, UGX 1,520,000)
  - `Patricia Nankya` (`HR Officer`, UGX 1,650,000)
  - `Emmanuel Byaruhanga` (`Librarian`, UGX 1,150,000)
- **50 Ugandan Students (`stu-01`..`stu-ug-050`)**:
  - Including `Amina Nakato` (`stu-01`), `Brian Mugisha` (`stu-02`), `Chloe Achieng` (`stu-03`), distributed across all 10 classes (`GH-2026-001`..`050`, `studentIdCode`: `GH-STU-0001`..`0050`, `verificationCode`: `VER-GH-26-xxxx`, `Day` / `Boarding`, Ugandan guardian phones `+256 77x...`, Kampala/Wakiso addresses).
  - `store.linkedChildren["Grace Nakato"] = ["stu-01", "stu-02", "stu-ug-011"]`.
- **4 UGX Fee Structures (`Term 3, 2026`)**:
  - Primary Day `UGX 850,000`, Primary Boarding `UGX 1,320,000`, Secondary Day `UGX 1,170,000`, Secondary Boarding `UGX 1,750,000`.
- **50 Fee Accounts, 50 Invoices, Payments (`MTN MoMo`, `Bank Transfer`, `Airtel Money`, `Cash`), & Receipts**: Mix of Paid, Partially paid, and Outstanding balances.
- **Exams, 3-Component Marking (`Classwork 30`, `Mid-Term 20`, `End of Term 50`), Submissions & Published Results**: 8 seeded exams (`Published`, `Submitted`, `Draft`).
- **6 Term Budgets, 6 Expenses, 4 Vendor Bills** (`Paid`, `Unpaid`, `Overdue`, `Pending`), **2 Bank Loans** (`Stanbic Bank Uganda`, `Centenary Bank`), **3 Pending Payments** (`Waiting Approval`), **10 Payroll Records** (`2026-11`), **Student Attendance** (5 days), **Staff Attendance** (3 days).
- **150 Clash-Free Timetable Slots (`store.timetables`)**: Generated via Latin-square rotation across 5 focus classes × 5 days × 6 periods (`08:00–12:30` + afternoon periods `7–8` `14:00–15:20`) guaranteeing **0 teacher/class/room clashes** initially.
- **3 Notices & 3 School Events** (`DD/MM/YYYY` dates).
- **SVG Helpers (`EduFlowUtils`)**:
  - `studentPhotoSvg(name, seedIndex)` — Color-hashed portrait avatar SVG with student initials.
  - `generateQrSvg(payload, size)` — Deterministic 25×25 QR-matrix SVG with finder patterns, alignment pattern, timing strips, and FNV-1a hashed payload modules (`EDUFLOW|<schoolCode>|<studentIdCode>|<admNo>|<verifyCode>`).
  - `GRADING_PRESETS` — `primary-ple` (D1–F9), `lower-secondary` (NCDC Competency Descriptors), `upper-secondary` (UACE Letter Grades), `custom` (A–F).

---

## 6. ROLE-BASED SIDEBAR GROUPS (`ROLE_NAV`)

1. **Headteacher**:
   - `Dashboard` → School Overview (`021`)
   - `Students` → Student Directory (`030`), Admissions (`028`), Student Welfare (`220`), Student Performance (`065`)
   - `Performance & Exams` → Class Performance (`066`), School Comparison (`067`), Exam Schedule (`075`), Marks Approval (`082`), Report Cards (`085`), Grading Rules (`089`)
   - `Academics & Timetable` → Academic Years & Terms (`221`), Classes & Streams (`060`), Subjects (`063`), Timetable Builder (`070`), School Calendar (`222`)
   - `Finance & Money` → Fee Collection Analysis (`104`), Payments Made (`112`), Money Still Owed (`110`), Student Fee Balances (`107`), Money Spent (Expenses) (`115`), Bills & Loans (`118`), Pending Payments (`119b`), School Budgets (`225`), Staff Salary Overview (`055`), Financial Reports (`117`)
   - `Staff` → Staff Directory (`046`), Register Staff (`047`), Staff Attendance (`223`)
   - `Operations & Notices` → School Events (`226`), School Notices (`144`), Messages (`141`), Manage Users & Roles (`172`), School Settings (`023`)
2. **Deputy Headteacher**:
   - `Dashboard` (`022`), `Term Setup` (`025` 7-Step Wizard, `221`), `Timetable & Classes` (`070`, `060`, `063`, `222`), `Students & Attendance` (`030`, `096`, `098`, `220`), `Exams & Results` (`075`, `082`, `066`), `Staff & Notices` (`046`, `144`, `173`)
3. **Teacher**:
   - `Dashboard` (`178`), `My Classes` (`060`, `098`, `030`), `My Subjects` (`063`, `071` My Timetable), `Marks & Results` (`079` Enter Marks, `075`, `083` Results Review, `091` Print Marksheet), `School Notices` (`144`)
4. **Bursar**:
   - `Dashboard` (`179`), `Fee Collection` (`106`, `107`, `110`, `109`, `186`, `187`, `188`), `Payments & Receipts` (`112`, `111`, `189`, `184`), `Spending & Accounts` (`115`, `118`, `119b`, `225`, `116`, `056`, `117`)
5. **Student**:
   - `My Learning` → Student Home (`154`), My Profile (`155`), Digital School ID (`160`), My Timetable (`156`), My Attendance (`157`), Exam Results (`158`), Report Cards (`159`), School Notices (`144`)
6. **Parent / Guardian**:
   - `My Family` → Parent Home (`145`), My Children (`146`), Attendance (`147`), Report Cards (`148`), Fees & Payments (`149`), Timetable (`156`), School Notices (`144`), Messages (`151`)
7. **Librarian**: `131` Dashboard, `132` Catalogue, `135` Issue, `136` Return, `138` Overdue, `139` Members, `120` Inventory
8. **HR Officer**: `177` Dashboard, `046` Staff, `047` Register, `223` Attendance, `052` Leave, `054` Contracts, `056` Payroll, `057` Payslips, `058` HR Reports
9. **Superadmin**: `010` Dashboard, `011` Schools, `015` Subscriptions, `172` Users, `175` Audit Trail, `162` School Reports

---

## 7. SCREEN-BY-SCREEN ARRANGEMENT & INTERACTION SPEC

### A. Headteacher Dashboard (`021-headteacher-dashboard`)
1. **Top Heading**: `School Overview` + action buttons (`Fee Collection Analysis`, `School Performance`).
2. **10 Clickable Summary Cards (`.ef-kpi-grid`)** — every card is a `<button data-route="...">`:
   1. `Total Students` → `030-student-directory`
   2. `Total Staff` → `046-staff-directory`
   3. `Money Collected` (% of billed) → `104-fee-collection-analysis`
   4. `Money Still Owed` (amber tone) → `110-fee-defaulters`
   5. `Money Spent` (voucher count) → `115-expense-management`
   6. `Student Attendance` (%) → `096-attendance-dashboard`
   7. `Staff Attendance` (%) → `223-staff-attendance`
   8. `Average Exam Score` (%) → `066-class-performance`
   9. `Unpaid Bills & Loans` (amber tone) → `118-bills-and-loans`
   10. `Payments Waiting Approval` (red tone) → `119b-pending-payments`
3. **4 Full-Width Interactive Chart.js Graphs (`.ef-charts-stack`)**:
   - **Chart 1 (`ht-chart-performance`)**: Bar chart — *Student Performance by Class*. Clicking any bar navigates to `066-class-performance` with `{ classId }` pre-selected.
   - **2-Column Row (`.ef-charts-2col`)**:
     - **Chart 2 (`ht-chart-fees`)**: Grouped Bar — *Fees Collected vs Expected by Class* (`#cbd5e1` vs `#1f7a53`, Y-axis `UGX xM`). Clicking opens `104-fee-collection-analysis`.
     - **Chart 3 (`ht-chart-expenses`)**: Grouped Bar — *Money Spent vs School Budget* (`#94a3b8` vs `#d97706`). Clicking opens `225-school-budgets`.
   - **Chart 4 (`ht-chart-attendance`)**: Filled Line chart — *Daily Student Attendance* (`DD/MM/YYYY` X-axis). Clicking opens `096-attendance-dashboard`.
4. **Lower 2-Column Feed (`.lower-grid`)**: *Upcoming School Events* (links to `226`) & *Latest School Notices* (links to `144`).

### B. Student Directory (`030`) & 8-Tab Student Profile (`033`)
- **Directory (`030`)**: Filter bar (Search name/admission/guardian, Class, Boarding Status, Status + Reset + Export CSV + `+ Register Student`). Paginated table (12 per page with Previous/Next) where clicking a student opens `033-student-profile/<id>`.
- **Profile (`033`)**: Header with SVG portrait photo, verified ID badge (`✓ GH-STU-xxxx`), `Edit Details`, `Performance`. 8 Interactive Tabs (`.ef-tabs`):
  1. `Overview` — 9-field detail grid.
  2. `Academics` — Bar chart (`stu-tab-acad-chart`) + subject marks table.
  3. `Attendance` — 4 metrics + sorted `DD/MM/YYYY` register table.
  4. `Finance` — Total Billed / Paid / Owed metrics + `+ Record Fee Payment` button + Invoices + Receipts.
  5. `Report Cards` — Printable Ugandan report card (`.report-card-ug`).
  6. `Timetable` — Read-only weekly grid for student's class.
  7. `Digital ID` — Printable Digital ID Card (`.id-card-frame`) with QR verification code & offline verifier button.
  8. `Documents` — Document attachment note form + saved table.

### C. Academic Performance (`065`, `066`, `067`) & Grading (`089`)
- `065-student-performance`: Student selector + KPI summary + `stu-perf-chart` + subject table.
- `066-class-performance`: Class selector + `cls-perf-subjects` bar chart + top/bottom student rankings.
- `067-school-performance`: Cross-class comparison bar chart (`sch-perf-chart`) + sortable class ranking table.
- `089-grading-rules-configuration`: One-click preset buttons (`Primary PLE D1–F9`, `Lower Secondary NCDC`, `Upper Secondary UACE`, `Simple A–F`).

### D. Interactive Weekly Timetable Builder (`070`) & Read-Only Timetables (`071`, `156`)
- Filter bar (`By Class / Stream`, `By Teacher`, `Whole School`), live clash counter, Export CSV, Print, `+ Add Lesson`.
- 8-Period × 5-Day Grid (`Monday–Friday`, `Period 1–8`) with HTML5 Drag & Drop and strict Teacher/Class/Room clash validation.

### E. Finance & Money (`179`, `104`, `112`, `115`, `118`, `119b`, `055`)
- Bursar Home (`179`), Fee Collection Analysis (`104`), Payments Made + Printable Receipt Modal (`112`), Bills & Bank Loans (`118`), Pending Payments Approval (`119b`), Budget vs Expense (`115`), View-Only Staff Salary Overview (`055`).

### F. Deputy Headteacher Dashboard (`022`) & 7-Step Term Setup Wizard (`025`)
- Deputy Home (`022`) + 7-step progress bar (`Term & Dates`, `Classes & Numbers`, `Fee Structure`, `School Budgets`, `Staff Salaries`, `Money Preview`, `Review & Start`) with isolated `draft.plannedSalaries`.

### G. Teacher, Student & Parent Portals (`eduflow-portals.js`)
- Teacher Home (`178`), Timetable (`071`), Results Review (`083`), Stepwise Marks Entry (`079` with cascading filters, quick-create exam with `Draft` submission, CSV Template download & validated CSV import).
- Student Home (`154`), Profile (`155`), Digital ID (`160`), Report Card (`159`), Timetable (`156`), Attendance (`157`).
- Parent Home (`145`) + Child Switcher synced across Profile (`146`), Attendance (`147`), Report Cards (`148`), Fees & Receipts (`149`), Timetable (`156`).
- School Notices Board (`144`).

---

## 8. STRICT NON-NEGOTIABLE BUILD RULES

1. **Keep pure HTML + CSS + Vanilla JS** — do NOT introduce React or JSX into EduFlow runtime files.
2. **Wrap every `new Chart(...)` call in `try/catch`**, destroy previous chart instances in `EduFlowDestroyCharts()` on every route transition, and load `chart.umd.js` locally from `/vendor/chart.umd.js`.
3. **Verify zero clashes in Timetable** (teacher, class, room) both on seed generation and on every add/edit/drag-drop move.
4. **Enforce RBAC**: Check `routeAllowedForRole(role, route)` on route changes; show only authorized sidebar items per role.
5. **Verify all syntax & renders** across all 9 roles and every `ROUTES` key before finishing (`node --check` on every `.js` file and automated render pass across every role/route).
