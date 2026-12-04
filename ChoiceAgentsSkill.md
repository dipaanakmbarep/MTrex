---
document_type: ai_agent_tool_catalog
target_ide: Antigravity IDE
install_root: .agents/
mcp_config_windows: "%USERPROFILE%\\.gemini\\config\\mcp_config.json"
total_unique_tools: 20
selection_mode: lean_on_demand
---

# Antigravity IDE — AI Agent Skills & MCP Catalog

Panduan terstruktur bagi **AI Coding Agent** dan developer untuk mendeteksi kebutuhan proyek, memilih kombinasi *skills/rules/MCP* tanpa tumpang tindih, dan memasangnya ke `root-project\.agents\`.

> **Prasyarat Umum:** Node.js v20+, Git, PowerShell, dan Antigravity IDE. Beberapa tool spesifik membutuhkan Python 3.x (`ui-ux-pro-max`), Android SDK/ADB (`android-cli`, `mobile-mcp`), atau akun/CLI layanan terkait (`firebase`, `stitch`, `cloudflare`). Path dan flag CLI dapat sedikit berbeda tergantung versi Antigravity IDE.

---

## 1. Aturan Seleksi untuk AI Agent (Agent Selection Policy)

Sebelum menginstal atau merekomendasikan tool dari katalog ini, ikuti urutan berikut:

1. **Inspeksi Proyek Terlebih Dahulu:** Periksa file manifest di root proyek (`package.json`, `pubspec.yaml`, `build.gradle`, `app.json`, `wrangler.toml`, `firebase.json`, `supabase/`, skema DB) untuk menentukan stack aktif.
2. **Jangan Instal Semua (Anti-Bloat):** Pasang hanya tool yang cocok dengan stack proyek. Jangan pernah menjalankan flag `--all` pada `rmyndharis/antigravity-skills`.
3. **Patuhi Aturan Eksklusif (Pilih Salah Satu per Peran):**
   - **Workflow Orchestrator:** Pilih `obra/superpowers` **ATAU** `addyosmani/agent-skills` (keduanya mengatur alur *plan → TDD → review*).
   - **Browser QA MCP:** Pilih `microsoft/playwright-mcp` (E2E/alur interaksi) **ATAU** `ChromeDevTools/chrome-devtools-mcp` (debugging & audit performa DevTools).
   - **UI/UX System:** Gunakan `nextlevelbuilder/ui-ux-pro-max-skill` untuk desain *offline/local* lintas framework, atau `google-labs-code/stitch-skills` jika proyek terhubung ke platform Stitch MCP.
   - **Mobile Framework Skill:** Pasang hanya sesuai framework proyek (`android/skills`, `expo/skills`, `vercel-labs/agent-skills`, atau `zakariaf/Flutter-Skills`).
4. **Hemat Token MCP:** Aktifkan server MCP hanya saat dibutuhkan pada sesi terkait melalui panel **Customizations > MCP Servers**.

---

## 2. Matriks Keputusan Cepat (Quick Routing Table)

| ID Tool | Kategori | Tipe | Pilih Jika Proyek Membutuhkan... | Stack / Bahasa | Alternatif / Konflik |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `skills-cli` | Package Manager | CLI | Instalasi & tracking versi skill Open Standard (`skills-lock.json`) | Multi-bahasa | — |
| `superpowers` | Core Workflow | Plugin / Skills | Alur *brainstorm → plan → git worktree → TDD → review* | Multi-bahasa | `addyosmani-skills` |
| `addyosmani-skills` | Core Workflow | Plugin / Skills | Alur engineering *end-to-end* (spesifikasi, plan, TDD, debug, review) | Multi-bahasa | `superpowers` |
| `ponytail` | Code Discipline | Rule + Skills | Prinsip YAGNI, cegah *overengineering*, audit *technical debt* | Multi-bahasa | — |
| `antigravity-skills` | Modular Pack | CLI + Skills | Bundle skill terkurasi (`core-dev`, `security-core`, DevOps, bahasa spesifik) | Multi-bahasa | Jangan gabung `--all` |
| `caveman` | Token Optimizer | Style Skill | Kompresi output agent agar lebih ringkas & hemat token | Multi-bahasa | — |
| `vercel-agent-skills` | Fullstack Web & RN | Skills | Audit performa, aksesibilitas React/Next.js, & praktik terbaik React Native | JS / TS | `expo-skills` (untuk RN) |
| `cloudflare-skills` | Fullstack Edge | Skills / Plugin | Pengembangan Cloudflare Workers, Durable Objects, & edge storage | JS / TS / Rust | — |
| `firebase-skills` | Fullstack & Cloud DB | Skills + MCP | Setup & otomasi Firebase Auth, Firestore, Rules, Functions, Hosting | JS / TS | `supabase-skills` (jika bukan Firebase) |
| `trailofbits-skills` | Security Audit | Skills | Audit keamanan mendalam (C/C++, Rust, smart contract, malware) | C/C++, Rust, dll. | Lisensi CC-BY-SA (cek syarat komersial) |
| `android-skills` | Mobile Native | Skills / Plugin | Android CLI: buat proyek, APK, emulator, UI dump, Compose preview | Android / Kotlin / Java | — |
| `expo-skills` | Mobile Cross-Platform | Skills / Plugin | Proyek React Native berbasis Expo (setup, upgrade, UI, data fetching) | JS / TS (Expo) | `vercel-agent-skills` (bagian RN) |
| `flutter-skills` | Mobile Cross-Platform | Skills | Konvensi & arsitektur aplikasi Flutter | Dart / Flutter | — |
| `ui-ux-pro-max` | UI/UX Design | Skill + Local CLI | Sistem desain lokal (warna, tipografi, layout, anti-UI generik AI) | 22+ Web & Mobile | `stitch-skills` |
| `stitch-skills` | UI/UX Design | Skills + MCP | Sinkronisasi dua arah desain visual ↔ kode & `DESIGN.md` via Stitch | React, Vue, HTML, RN | `ui-ux-pro-max` |
| `dbhub` | Database | MCP + Skill | Inspeksi skema & query live multi-database SQL yang hemat token | 7 Engine SQL | — |
| `supabase-skills` | Database | Skills | Optimasi PostgreSQL (index, query tuning, migrasi, RLS) & ekosistem Supabase | SQL / Postgres / JS | — |
| `playwright-mcp` | Web QA | MCP Server | Automasi & testing alur web berbasis *accessibility tree* | Semua Web | `chrome-devtools-mcp` |
| `chrome-devtools-mcp` | Web QA & Perf | MCP Server | Debugging browser, audit performa, & screenshot via Chrome DevTools | Semua Web | `playwright-mcp` |
| `mobile-mcp` | Mobile QA | MCP Server | Kontrol & testing langsung Android Emulator/ADB & iOS Simulator | Semua Mobile | — |

---

## 3. Struktur Folder Target

```text
root-project/
├── AGENTS.md                          # (Opsional) Aturan proyek global (jangan timpa jika sudah ada)
├── skills-lock.json                   # Dihasilkan otomatis oleh `npx skills`
└── .agents/
    ├── rules/
    │   ├── ponytail.md                # Aturan YAGNI / anti-overengineering (opsional)
    │   └── project-standards.md       # Aturan permanen proyek (flat directory + YAML frontmatter)
    ├── plugins/                       # Ekstensi plugin (jika dipakai oleh Stitch/Expo/Android)
    └── skills/
        └── <nama-skill>/
            └── SKILL.md
```

---

## 4. Katalog Lengkap & Panduan Instalasi (PowerShell)

### A. Package Manager, Core Workflow & Optimasi Agent

#### 1. Skills CLI (`skills-cli`)
- **Repo:** https://github.com/vercel-labs/skills
- **Tipe:** CLI Package Manager
- **Target:** Menulis skill ke `.agents\skills\<nama-skill>\` + `skills-lock.json`
- **Fungsi:** Manajer paket standar (`npx skills`) untuk menginstal skill Open Standard langsung ke target `-a antigravity`.
- **Install / Cek:**
  ```powershell
  npx skills --help
  ```

#### 2. Superpowers (`superpowers`)
- **Repo:** https://github.com/obra/superpowers
- **Tipe:** Plugin / Skills (Language-Agnostic)
- **Target:** Antigravity Plugin atau `.agents\skills\`
- **Fungsi:** Menerapkan alur engineering disiplin: *brainstorming* spesifikasi, rencana granular, isolasi *git worktree*, TDD (*Red-Green-Refactor*), dan *code review*.
- **Install:**
  ```powershell
  # Opsi A (Native Antigravity Plugin — disarankan jika CLI `agy` tersedia):
  agy plugin install [https://github.com/obra/superpowers](https://github.com/obra/superpowers)

  # Opsi B (Workspace-only ke .agents\skills\):
  $Tmp = Join-Path $env:TEMP ("superpowers-" + [guid]::NewGuid().ToString("N"))
  git clone --depth 1 [https://github.com/obra/superpowers.git](https://github.com/obra/superpowers.git) $Tmp
  New-Item -ItemType Directory -Force ".agents\skills" | Out-Null
  Copy-Item -Recurse -Force "$Tmp\skills\*" ".agents\skills\"
  Remove-Item -Recurse -Force $Tmp
  ```

#### 3. Addy Osmani Engineering Skills (`addyosmani-skills`)
- **Repo:** https://github.com/addyosmani/agent-skills
- **Tipe:** Plugin / Skills (Language-Agnostic; MIT)
- **Target:** Antigravity Plugin atau `.agents\skills\`
- **Fungsi:** Koleksi skill rekayasa perangkat lunak *end-to-end* mencakup spesifikasi, perencanaan fitur, TDD, debugging, CI/CD, dan code review.
- **Install:**
  ```powershell
  # Via Antigravity Plugin CLI:
  agy plugin install addyosmani/agent-skills

  # Alternatif via Skills CLI:
  npx skills add addyosmani/agent-skills -a antigravity
  ```
- **Catatan:** Cakupan luas sehingga berpotensi menambah beban konteks; hindari menggabungkannya dengan `superpowers`.

#### 4. Ponytail (`ponytail`)
- **Repo:** https://github.com/DietrichGebert/ponytail
- **Tipe:** Project Rule + Skills (Language-Agnostic)
- **Target:** `.agents\rules\ponytail.md` dan `.agents\skills\ponytail*\`
- **Fungsi:** Mendorong prinsip YAGNI dan reuse kode, mencegah *overengineering*, serta menyediakan skill audit, review, dan identifikasi *technical debt* tanpa mengorbankan keamanan dan aksesibilitas.
- **Install:**
  ```powershell
  $Repo = Join-Path $env:TEMP ("ponytail-" + [guid]::NewGuid().ToString("N"))
  git clone --depth 1 [https://github.com/DietrichGebert/ponytail.git](https://github.com/DietrichGebert/ponytail.git) $Repo

  New-Item -ItemType Directory -Force ".agents\rules" | Out-Null
  New-Item -ItemType Directory -Force ".agents\skills" | Out-Null

  Copy-Item "$Repo\AGENTS.md" ".agents\rules\ponytail.md" -Force

  Get-ChildItem "$Repo\skills" -Directory | ForEach-Object {
      $Target = Join-Path ".agents\skills" $_.Name
      if (-not (Test-Path $Target)) {
          Copy-Item $_.FullName $Target -Recurse
      } else {
          Write-Warning "Skill sudah ada, dilewati: $($_.Name)"
      }
  }

  Remove-Item $Repo -Recurse -Force
  ```
- **Catatan:** Integrasi di Antigravity IDE bersifat *instruction-based*; lifecycle hooks dan mode switching dari plugin host lain tidak otomatis aktif. Jangan menimpa `AGENTS.md` utama proyek.

#### 5. Antigravity Skills / Skill Vault (`antigravity-skills`)
- **Repo:** https://github.com/rmyndharis/antigravity-skills
- **Tipe:** Curated Skills + CLI (Multi-Domain)
- **Target:** `.agents\skills\<nama-skill>\SKILL.md`
- **Fungsi:** Katalog 300+ skill terkurasi (pengembangan aplikasi, infrastruktur/Kubernetes, keamanan, data, AI/ML) yang bisa diinstal selektif lewat `--bundle` (`core-dev`, `security-core`, `data-core`) atau per nama skill.
- **Install:**
  ```powershell
  $env:AG_SKILLS_DIR = ".agents\skills"

  # 1. Pasang bundle inti (selektif, umumnya <= 10 skill)
  npx @rmyndharis/antigravity-skills install --bundle core-dev

  # 2. (Opsional) Cari & pasang skill spesifik sesuai kebutuhan proyek:
  # npx @rmyndharis/antigravity-skills search python
  # npx @rmyndharis/antigravity-skills install <nama-skill>
  ```
- **Catatan:** Jangan gunakan `--all` agar tidak memicu *context bloat* dan *false auto-activation*.

#### 6. Caveman (`caveman`)
- **Repo:** https://github.com/JuliusBrussee/caveman
- **Tipe:** Output Style Skill (Language-Agnostic)
- **Target:** `.agents\skills\caveman\`
- **Fungsi:** Memadatkan gaya respons agent (memangkas narasi berulang) untuk menghemat pemakaian token output; biasanya dipicu sebagai perintah `/caveman`.
- **Install:**
  ```powershell
  npx skills add JuliusBrussee/caveman -a antigravity
  ```

---

### B. Fullstack Web, Cloud & Security

#### 7. Vercel Agent Skills (`vercel-agent-skills`)
- **Repo:** https://github.com/vercel-labs/agent-skills
- **Tipe:** Agent Skills (JS/TS — React, Next.js, React Native; MIT)
- **Target:** `.agents\skills\<nama-skill>\`
- **Fungsi:** Aturan pemeriksaan kualitas kode untuk performa React/Next.js (`react-best-practices`), aksesibilitas & desain web (`web-design-guidelines`), serta praktik terbaik React Native (`vercel-react-native-skills`).
- **Install:**
  ```powershell
  # Pilih hanya skill yang relevan dengan stack proyek:
  npx skills add vercel-labs/agent-skills --skill react-best-practices -a antigravity
  npx skills add vercel-labs/agent-skills --skill web-design-guidelines -a antigravity

  # Khusus proyek React Native / Expo:
  # npx skills add vercel-labs/agent-skills --skill vercel-react-native-skills -a antigravity
  ```

#### 8. Cloudflare Skills (`cloudflare-skills`)
- **Repo:** https://github.com/cloudflare/skills
- **Tipe:** Agent Skills / Plugin (Apache-2.0)
- **Target:** `.agents\skills\` atau `.agents\plugins\`
- **Fungsi:** Panduan pengembangan aplikasi *serverless/edge* di ekosistem Cloudflare (Workers, Durable Objects, storage, rendering).
- **Install:**
  ```powershell
  npx skills add cloudflare/skills -a antigravity
  ```
- **Catatan:** Pasang hanya jika proyek menggunakan Cloudflare.

#### 9. Firebase Agent Skills (`firebase-skills`)
- **Repo:** https://github.com/firebase/agent-skills
- **Tipe:** Agent Skills + MCP (`firebase-tools`; Apache-2.0)
- **Target:** `.agents\skills\` + konfigurasi Firebase CLI/MCP
- **Fungsi:** Membantu pengaturan dan otomasi Firebase Auth, Firestore, Security Rules, Cloud Functions, dan Hosting.
- **Install:**
  ```powershell
  npx skills add firebase/agent-skills -a antigravity
  ```
- **Catatan:** Memerlukan `firebase-tools` / autentikasi proyek Firebase untuk fungsi MCP penuh.

#### 10. Trail of Bits Security Skills (`trailofbits-skills`)
- **Repo:** https://github.com/trailofbits/skills
- **Tipe:** Security Audit Skills (C/C++, Rust, Smart Contract, dll.)
- **Target:** `.agents\skills\` (pasang selektif per modul audit)
- **Fungsi:** Kumpulan skill audit keamanan tingkat lanjut (analisis kode C/C++, smart contract, hingga analisis malware) untuk pipeline keamanan.
- **Install:**
  ```powershell
  # Clone ke folder sementara lalu salin hanya modul audit yang dibutuhkan:
  $Tmp = Join-Path $env:TEMP ("tob-skills-" + [guid]::NewGuid().ToString("N"))
  git clone --depth 1 [https://github.com/trailofbits/skills.git](https://github.com/trailofbits/skills.git) $Tmp
  Get-ChildItem $Tmp
  # Salin subfolder skill yang diperlukan ke .agents\skills\ lalu hapus $Tmp
  ```
- **Catatan:** Berlisensi **CC-BY-SA**—tinjau syarat lisensi sebelum dipakai pada repositori komersial tertutup.

---

### C. Mobile & App Development

#### 11. Android CLI Skills (`android-skills`)
- **Repo:** https://github.com/android/skills
- **Tipe:** Agent Skills / Plugin (Android Native; Apache-2.0)
- **Target:** `.agents\skills\android-cli\`
- **Fungsi:** Instruksi lengkap Android SDK/CLI: membuat proyek, build & instal APK, kontrol emulator/perangkat, UI dump, optimasi APK, dan pratinjau Jetpack Compose.
- **Install:**
  ```powershell
  $Tmp = Join-Path $env:TEMP ("android-skills-" + [guid]::NewGuid().ToString("N"))
  git clone --depth 1 [https://github.com/android/skills.git](https://github.com/android/skills.git) $Tmp
  New-Item -ItemType Directory -Force ".agents\skills" | Out-Null
  Copy-Item -Recurse -Force "$Tmp\devtools\android-cli" ".agents\skills\android-cli"
  Remove-Item -Recurse -Force $Tmp
  ```
- **Catatan:** Membutuhkan Android SDK/CLI terpasang di sistem.

#### 12. Expo Skills (`expo-skills`)
- **Repo:** https://github.com/expo/skills
- **Tipe:** Agent Skills / Plugin (React Native — JS/TS; MIT)
- **Target:** `.agents\skills\` atau `.agents\plugins\`
- **Fungsi:** Mempercepat pengembangan aplikasi Expo/React Native (setup proyek, upgrade paket, optimasi UI, data fetching, manajemen App Services, debugging).
- **Install:**
  ```powershell
  npx skills add expo/skills -a antigravity
  ```

#### 13. Flutter Skills (`flutter-skills`)
- **Repo:** https://github.com/zakariaf/Flutter-Skills
- **Tipe:** Agent Skills (Dart / Flutter)
- **Target:** `.agents\skills\flutter-*\`
- **Fungsi:** Menyediakan standar konvensi dan arsitektur aplikasi Flutter secara terstruktur.
- **Install:**
  ```powershell
  $Tmp = Join-Path $env:TEMP ("flutter-skills-" + [guid]::NewGuid().ToString("N"))
  git clone --depth 1 [https://github.com/zakariaf/Flutter-Skills.git](https://github.com/zakariaf/Flutter-Skills.git) $Tmp
  New-Item -ItemType Directory -Force ".agents\skills" | Out-Null
  Copy-Item -Recurse -Force "$Tmp\skills\flutter-conventions-index" ".agents\skills\"
  Copy-Item -Recurse -Force "$Tmp\skills\flutter-architecture" ".agents\skills\"
  Remove-Item -Recurse -Force $Tmp
  ```

---

### D. UI/UX & Design System

#### 14. UI UX Pro Max (`ui-ux-pro-max`)
- **Repo:** https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- **Tipe:** Agent Skill + Local BM25 Search CLI
- **Target:** `.agents\skills\ui-ux-pro-max\`
- **Fungsi:** Merancang UI/UX Web dan Mobile lintas framework (HTML/Tailwind, React, Next.js, Vue, Svelte, Flutter, React Native, SwiftUI, dll.) dengan referensi *design token*, palet warna, *font pairing*, dan pencegahan pola UI AI yang generik.
- **Prasyarat:** Node.js/npm dan Python 3.x untuk *search script*.
- **Install:**
  ```powershell
  # 1. Install CLI resmi (hindari paket lama `uipro-cli`)
  npm install -g ui-ux-pro-max-cli

  # 2. Preview lalu install di root proyek
  uipro init --ai antigravity --dry-run
  uipro init --ai antigravity

  # Update berkala / instalasi global opsional:
  # uipro update
  # uipro init --ai antigravity --global
  ```

#### 15. Stitch Design Skills (`stitch-skills`)
- **Repo:** https://github.com/google-labs-code/stitch-skills
- **Tipe:** Agent Skills / Plugin + Stitch MCP (Apache-2.0)
- **Target:** `.agents\plugins\stitch-*\` (atau `.agents\skills\`)
- **Fungsi:** Otomasi dua arah desain ↔ kode (`stitch::code-to-design`, `stitch::generate-design`, `stitch::manage-design-system`, `stitch::extract-design-md`, `stitch::react-native`) dengan kontrol token desain dan validasi visual.
- **Install:**
  ```powershell
  $Tmp = Join-Path $env:TEMP ("stitch-skills-" + [guid]::NewGuid().ToString("N"))
  git clone --depth 1 [https://github.com/google-labs-code/stitch-skills.git](https://github.com/google-labs-code/stitch-skills.git) $Tmp
  New-Item -ItemType Directory -Force ".agents\plugins" | Out-Null
  Copy-Item -Recurse -Force "$Tmp\plugins\stitch-design" ".agents\plugins\"
  Copy-Item -Recurse -Force "$Tmp\plugins\stitch-build" ".agents\plugins\"
  Copy-Item -Recurse -Force "$Tmp\plugins\stitch-utilities" ".agents\plugins\"
  Remove-Item -Recurse -Force $Tmp
  ```
- **Catatan:** Memerlukan server **Stitch MCP** aktif; tidak disarankan jika proyek tidak menggunakan platform Stitch.

---

### E. Database Architecture

#### 16. DBHub (`dbhub`)
- **Repo:** https://github.com/bytebase/dbhub
- **Tipe:** Multi-Database MCP Server + Agent Skill
- **Target:** `.agents\skills\dbhub\SKILL.md` + entri `dbhub` di `mcp_config.json`
- **Fungsi:** Memberi AI agent akses inspeksi skema dan eksekusi query live pada PostgreSQL, MySQL, MariaDB, SQLite, SQL Server, Oracle, dan ClickHouse dengan beban definisi tool rendah (~260 token) serta pola *explore-then-query*.
- **Install:**
  ```powershell
  npx skills add bytebase/dbhub --skill dbhub -a antigravity
  ```
  *(Lengkapi konfigurasi koneksi `--dsn` di Bagian 5.)*

#### 17. Supabase Agent Skills (`supabase-skills`)
- **Repo:** https://github.com/supabase/agent-skills
- **Tipe:** Agent Skills (SQL / PostgreSQL / Supabase; MIT)
- **Target:** `.agents\skills\supabase-*\`
- **Fungsi:** Praktik terbaik PostgreSQL (strategi indeks, optimasi query, desain skema, *connection pooling*, *locking/concurrency*, migrasi, dan *Row-Level Security*) serta integrasi ekosistem Supabase (Auth, Storage, Edge Functions).
- **Install:**
  ```powershell
  # Khusus optimasi PostgreSQL (cocok untuk semua proyek Postgres):
  npx skills add supabase/agent-skills --skill supabase-postgres-best-practices -a antigravity

  # (Opsional) Jika menggunakan ekosistem Supabase penuh:
  # npx skills add supabase/agent-skills --skill supabase -a antigravity
  ```

---

### F. Browser & Device QA (MCP Servers)

#### 18. Playwright MCP (`playwright-mcp`)
- **Repo:** https://github.com/microsoft/playwright-mcp
- **Tipe:** MCP Server (Semua Web)
- **Target:** `%USERPROFILE%\.gemini\config\mcp_config.json`
- **Fungsi:** Automasi browser berbasis *accessibility tree* untuk menguji alur UI, form, konsol error, dan tata letak responsif secara deterministik dan lebih ringan daripada *screenshot* piksel.
- **Install:** Tambahkan blok `playwright` pada template Bagian 5.

#### 19. Chrome DevTools MCP (`chrome-devtools-mcp`)
- **Repo:** https://github.com/ChromeDevTools/chrome-devtools-mcp
- **Tipe:** MCP Server (Semua Web)
- **Target:** `%USERPROFILE%\.gemini\config\mcp_config.json`
- **Fungsi:** Memberi agent akses langsung ke Chrome DevTools untuk debugging, audit performa, inspeksi jaringan/DOM, dan pengambilan *screenshot* QA visual.
- **Install:** Tambahkan blok `chrome-devtools` pada template Bagian 5 (pilih salah satu dengan `playwright-mcp` saat sesi berjalan agar hemat token).

#### 20. Mobile MCP (`mobile-mcp`)
- **Repo:** https://github.com/mobile-next/mobile-mcp
- **Tipe:** MCP Server (Semua Mobile: Flutter, RN, Kotlin, Java, Swift)
- **Target:** `%USERPROFILE%\.gemini\config\mcp_config.json`
- **Fungsi:** Memungkinkan agent mengoperasikan dan menguji aplikasi mobile langsung di Android Emulator, perangkat fisik (via ADB), atau iOS Simulator.
- **Install:** Tambahkan blok `mobile-mcp` pada template Bagian 5.

---

## 5. Template `mcp_config.json` (Hanya Aktifkan yang Diperlukan)

Simpan ke `%USERPROFILE%\.gemini\config\mcp_config.json` (atau atur via **Customizations > MCP Servers** di Antigravity IDE). Gunakan kredensial database lokal/staging saja—jangan menaruh kredensial produksi langsung di file konfigurasi.

```json
{
  "mcpServers": {
    "dbhub": {
      "command": "npx",
      "args": [
        "-y",
        "@bytebase/dbhub@latest",
        "--transport",
        "stdio",
        "--dsn",
        "postgresql://user:password@localhost:5432/nama_db"
      ]
    },
    "playwright": {
      "command": "npx",
      "args": [
        "-y",
        "@playwright/mcp@latest"
      ]
    },
    "chrome-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "chrome-devtools-mcp@latest"
      ]
    },
    "mobile-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "@mobilenext/mobile-mcp@latest"
      ]
    }
  }
}
```

> **Format DSN Alternatif untuk DBHub:**
> - MySQL / MariaDB: `"mysql://user:password@localhost:3306/nama_db"`
> - SQLite: `"sqlite:///D:/path/ke/database.sqlite"`

---

## 6. Checklist Verifikasi Cepat

Jalankan di root proyek setelah instalasi lalu reload Antigravity IDE:

```powershell
# 1. Cek daftar rules & skills yang terpasang
Get-ChildItem ".agents\rules" -ErrorAction SilentlyContinue
Get-ChildItem ".agents\skills" -Directory -ErrorAction SilentlyContinue

# 2. Pastikan setiap folder skill memiliki SKILL.md
Get-ChildItem ".agents\skills" -Directory | ForEach-Object {
    [PSCustomObject]@{
        Skill = $_.Name
        HasSkillMd = Test-Path (Join-Path $_.FullName "SKILL.md")
    }
}

## Tambahan skills
1. ### Judul / Nama
**Firecrawl Skill (untuk Google Antigravity IDE)**

### Kegunaan
Memberi kemampuan kepada agen AI di [Google Antigravity IDE](https://antigravity.google) untuk menjalankan pencarian web langsung (*live web search*), *scraping* halaman web (termasuk situs berbasis JavaScript), *crawling* dan pemetaan struktur situs (*site mapping*), ekstraksi data terstruktur, pemantauan perubahan halaman, serta interaksi browser—lalu mengubah hasilnya menjadi format Markdown bersih yang siap dibaca agen tanpa memboroskan kuota token.

### Prioritas
**Tinggi** — Sangat penting dipasang sejak awal karena mencegah agen gagal membaca dokumentasi modern yang berat JavaScript dan menghemat penggunaan token/kuota dibanding *web fetch* standar.

### Cara Setup / Install
Pilih salah satu metode instalasi berikut sesuai kebutuhan Anda:

1. **Instalasi via CLI (*Skill* ke `.agents/skills/`)**
   Buka terminal di dalam direktori proyek (*workspace*) Antigravity IDE Anda, lalu jalankan:
   ```bash
   npx skills add firecrawl/skills -a antigravity
   ```
   Perintah ini otomatis menulis file konfigurasi *skill* ke folder `.agents/skills/` yang dibaca langsung oleh Antigravity IDE.

2. **Instalasi sebagai Plugin Resmi Antigravity (Termasuk MCP)**
   Jika Anda juga telah menginstal Antigravity CLI (`agy`), jalankan perintah berikut untuk memasang plugin resmi dari [firecrawl/firecrawl-antigravity-plugin](https://github.com):
   ```bash
   agy plugin install https://github.com
   ```

3. **Autentikasi & Verifikasi**
   * Jalankan `npx -y firecrawl-cli@latest init --browser` untuk masuk ke akun Firecrawl dan menyimpan `FIRECRAWL_API_KEY`.
   * Di Antigravity IDE, buka panel **Customizations** (ikon roda gigi **Settings > Customizations**) untuk memastikan *skill* `firecrawl` sudah aktif, lalu panggil di chat agen dengan mengetik `/firecrawl`.

```

1. Buka ulang `root-project` di **Antigravity IDE**.
2. Periksa sidebar **Customizations > Skills** untuk memastikan tidak ada error YAML frontmatter.
3. Di **Customizations > MCP Servers**, aktifkan hanya MCP yang relevan dengan sesi kerja aktif.
4. Ketik `/` di chat agent untuk memverifikasi *slash command* dari skill yang terpasang.