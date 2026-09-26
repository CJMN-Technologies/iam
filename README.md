# Identity and Access Management (IAM) Superadmin Portal (Desktop Application)

A centralized administrative **Desktop Application** engineered with Next.js and packaged via Electron for user lifecycle provisioning, fine-grained Role-Based Access Control (RBAC), and security audit tracking across the LRT-2 operations suite. The IAM Desktop Portal serves as the single source of truth for authenticating and authorizing personnel across the **Command Center Decision Support Dashboard** and the **Ground Control Mobile Application**.

---

## 1. Architecture & Directory Structure

```text
Identity Access and Management Portal/
├── electron/
│   ├── main.js                          # Desktop lifecycle wrapper & native window integration
│   └── preload.js                       # Sandboxed context bridge
├── src/
│   ├── backend/
│   │   └── supabase.ts                  # Supabase client singleton for "iam" schema operations
│   └── frontend/
│       ├── app/
│       │   ├── components/              # Reusable UI widgets, modals, badges, and form controls
│       │   ├── pages/
│       │   │   ├── Login.tsx            # Multi-factor admin authentication interface
│       │   │   └── IAMPortal.tsx        # Comprehensive user directory, role management & audit log cockpit
│       │   ├── App.tsx                  # Root state provider and layout router
│       │   └── routes.tsx               # Client-side protected route boundaries
│       ├── imports/                     # Design tokens, SVG assets, and custom typography
│       └── styles/                      # Global CSS, Tailwind v4 theme, and CSS variables
├── .env.example                         # Environment variable configuration template
├── next.config.mjs                      # Next.js build and optimization settings
├── package.json                         # Dependencies and build targets
└── README.md                            # Comprehensive Technical Documentation
```

---

## 2. Core Functional Modules

### 2a. Role-Based Access Control (RBAC) & Persona Management
The portal enforces strict separation of duties across four standardized operational tiers:

| Role Title | ID Prefix | Permissions & Scope |
|---|:---:|---|
| **Super Administrator** | `SAxxxx` | Line-wide system configuration, database schema management, and root audit oversight. |
| **Provisioning Officer** | `POxxxx` | Creation, suspension, password reset, and credential provisioning for all transit staff. |
| **Command Center Officer** | `CCOxxxx` | Decision intelligence dashboard operations, scenario simulation, and prescriptive dispatching. |
| **Ground Control Staff** | `GCSxxxx` | Field mobile checklist execution, passenger surge verification, and real-time incident reporting. |

### 2b. User Lifecycle & Credential Management
* **Standardized Application IDs**: Automatically generates human-readable identifier sequences (`PO0001`, `CCO0012`, `GCS0045`) replacing raw UUID hashes.
* **Instant Provisioning & Deprovisioning**: Create new station officers, assign authorized LRT-2 station corridors, and revoke compromised accounts with single-click immediate token invalidation.
* **Granular Status Toggling**: Support for `Active`, `Suspended`, `On Leave`, and `Deactivated` account states with real-time enforcement across active mobile and dashboard sessions.

### 2c. Administrative Audit Logging (`iam.audit_logs`)
* Every administrative action performed within the portal is immutably recorded in the database:
  * **Actor Metadata**: Provisioning Officer ID, full name, and source IP address.
  * **Action Payload**: Target user ID, changed role/station permissions, before/after state diffs, and reason codes.
  * **Timestamp & Sequence**: Microsecond-precision ISO-8601 timestamps indexed under standardized `AUDxxxxxx` log keys.

### 2d. AFCS Data Ingestion & Automated View Rebuild
* **Batch Multi-Month Workbooks**: Ingests multiple monthly `.xlsx` workbooks simultaneously into the `AFCS` schema.
* **Non-Destructive Upsert**: Dynamically updates volume figures on duplicate conflict while recording automated backups to `ridership_<YYYY>_backup`.
* **Autonomous View Propagation**: Automatically calls Supabase RPCs `rebuild_vw_hourly_actuals` and `rebuild_vw_predictive_features` post-upload to unpivot newly uploaded data immediately.

### 2e. Password Security Policies & Database Defense-in-Depth
* **Password Complexity Enforcement**: Requires minimum 8 characters with lowercase, uppercase, digits, and special characters (`#`, `@`, `!`, `-`). Notice banner is cleanly isolated to authenticated **Change Password** modals, keeping primary login interfaces distraction-free.
* **Leaked Password Prevention**: Integrated with HaveIBeenPwned API to proactively block compromised dictionary passwords.
* **Universal Superadmin Access (`SAxxxx`)**: Automatically provisions sequential `SAxxxx` IDs via `iam.seq_users_sa` and `tg_generate_user_id`. Superadmins possess unconditional access across all present and future LRT2 DSS apps via `iam.verify_app_access`.
* **PostgreSQL Schema Lockdown**: All views enforced with `security_invoker = true`, all functions set with immutable `search_path`, and loose wildcard `{public}` execution revoked from internal trigger procedures.

### 2f. Data Pipeline Logs & Quality Control
* **Consolidated Events Monitor (`external.events_consolidated`)**: Unified monitoring cockpit displaying multi-source transit events (scraped LGU announcements, academic calendar dates, station incidents) mapped to specific LRT-2 stations with literature friction weights ($0.00$ to $1.00$).
* **Academic Calendar Ingestion Logs (`external.processed_calendar_tables`)**: Hourly operational telemetry monitoring institutional schedules (UERM, PUP, UPD, UST, ADMU, TIP, UE, FEU) and rows processed.
* **Processed AFCS Lineage (`AFCS.ridership_<YYYY>`)**: Verification matrices for annual turnstile entry/exit matrices across active transit years.

---

## 3. Database Schema & RLS Guardrails (`"iam"` Schema)

The portal interfaces directly with the dedicated `"iam"` schema in PostgreSQL:

| Table / View | Key Entity | Purpose |
|---|:---:|---|
| `iam.users` | `id` (`PK`) | Central user registry storing usernames (`SAxxxx`, `POxxxx`, `CCOxxxx`, `GCSxxxx`), encrypted credentials, assigned roles, station posts, and account statuses. |
| `iam.audit_logs` | `id` (`PK`) | Immutable append-only audit trail capturing all logins, credential updates, and provisioning events. |
| `iam.seq_users_sa` | `SEQUENCE` | Auto-incrementing sequence dedicated to provisioning Tier-0 Superadmin identifiers. |

### Row-Level Security (RLS) Directives
* Direct modification and read access across `iam.users` is granted to `Superadmin` (`iam.is_superadmin()`) and `Provision Officer`.
* Audit log records (`iam.audit_logs`) are append-only; update and delete operations are revoked at the database role level.

---

## 4. Tech Stack & Dependencies

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js (v16.2) | Fast SSR/Client routing & component compilation |
| **Desktop Wrapper** | Electron | Standalone Windows desktop administration client |
| **Styling** | TailwindCSS & Radix UI | Modern, accessible user interface primitives |
| **Data Visualization**| Recharts & Lucide React | Activity charts, role distributions, and iconography |
| **Database Client** | Supabase JS (`@supabase/supabase-js`) | Direct schema-isolated PostgreSQL transactions |

---

## 5. Installation & Execution

### 1. Environment Setup
Create a `.env.local` file in the root directory:
```ini
# Supabase Connectivity
NEXT_PUBLIC_SUPABASE_URL=https://<your-supabase-project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>

# Forgot Password / SMTP Configuration
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<your-email>
SMTP_PASS=<your-app-password>
SMTP_FROM="Sender Name <sender@example.com>"
```

### 2. Dependency Installation
```bash
npm install
```

### 3. Running in Development (Next.js + Electron Desktop)
```bash
npm run dev
```

### 4. Desktop Packaging (Standalone Windows Executable)
```bash
# 1. Build the production static export
npx next build

# 2. Package into a Windows .exe installer
npx electron-builder --win nsis
```

---

## 6. Applying Updates & Redeploying

Because the IAM Superadmin Portal is packaged as an Electron desktop application rather than a web-hosted site, updates to the code cannot be pushed over the internet automatically. 

When you make changes to the codebase, you must rebuild the application:
1. Recompile the frontend and run the electron-builder:
   ```bash
   npm run build:next
   npm run build:electron
   ```
2. Retrieve the newly compiled `.exe` installer from the `dist/` directory.
3. Distribute the new `.exe` to the administrators. When they run the installer, it will seamlessly overwrite their existing application files with the new update while preserving their local authentication tokens.