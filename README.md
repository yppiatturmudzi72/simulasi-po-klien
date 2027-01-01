# ProcureFlow PO v2.0 (Laravel 13 + Inertia + React TS + PostgreSQL 16)

Repository ini berisi **Aplikasi Produksi Purchase Order, Kontrol Proyek, Akuntansi Double-Entry & Pajak DJP** berbasis **Laravel 13 + Inertia.js + React (TypeScript) + Tailwind CSS v4 + PostgreSQL 16** yang mendukung **4 desain sekaligus** dalam satu basis kode dan satu database, sekaligus tetap mempertahankan **Pratinjau Simulasi HTML Live** di GitHub Pages.

---

## Link Live Pratinjau (GitHub Pages · 4 Desain)
* **Galeri Pilihan Desain:** https://yppiatturmudzi72.github.io/simulasi-po-klien/
* **Desain 01 · LedgerFlow Editorial:** https://yppiatturmudzi72.github.io/simulasi-po-klien/editorial.html
* **Desain 02 · Apex Ledger (Light & Dark):** https://yppiatturmudzi72.github.io/simulasi-po-klien/apex-ledger.html
* **Desain 03 · ProcureFlow Emerald Workspace:** https://yppiatturmudzi72.github.io/simulasi-po-klien/emerald.html
* **Desain 04 · Prism Glass (Emerald Glassmorphism + 18 Ikon SVG):** https://yppiatturmudzi72.github.io/simulasi-po-klien/glass.html

---

## Struktur Produksi Laravel 13 + Inertia + React TS + PostgreSQL

```text
app/
  Http/Controllers/      # AuthController, AppController, DocumentController, ExportController
  Http/Middleware/       # HandleInertiaRequests (share RBAC, theme, mode, policy)
  Models/                # 15 Eloquent models (User, Project, Vendor, PurchaseOrder, dll.)
  Services/              # TaxService, AccountingService, ExportService
database/
  migrations/            # Skema PostgreSQL 16 (BIGINT presisi, zero FLOAT)
  seeders/               # 7 akun demo RBAC, vendor PKP/Non-PKP, katalog, proyek & PO
resources/
  css/app.css            # Token 4 desain (editorial, apex, emerald, glass) + WCAG AA
  js/
    Components/GlassIcon.tsx  # 18 ikon SVG Glassmorphism (useId() bebas bentrok)
    Layouts/AppShell.tsx      # Shell adaptif Top Bar / Sidebar / Floating Glass
    Pages/                    # Landing, Login, Dashboard, Workspace 5 Tahap, PO, Approvals, Receiving, FinanceTax, Vendors, Catalog, PolicyEngine
  views/documents/       # Cetak PDF resmi PO, BAST/GRN & verifikasi publik QR Code
routes/web.php           # Rute Inertia, RBAC, OCR, revisi PO, PDF/QR & 6 ekspor DJP
docker-compose.yml       # PostgreSQL 16 ready
```

## 4 Desain Terpadu di Laravel
Ganti desain langsung dari bilah atas aplikasi (tersimpan di PostgreSQL per pengguna):
1. `editorial` : **LedgerFlow Editorial** (Monokrom tajam `0px`, Top Bar)
2. `apex` : **Apex Ledger** (Sidebar `240px`, Light & Dark Mode)
3. `emerald` : **ProcureFlow Emerald Workspace** (Workspace 5 Tahap, Light & Dark Mode)
4. `glass` : **Prism Glass** (Emerald Glassmorphism, sidebar mengambang `26px`, 18 ikon SVG, Light & Dark Mode)

## Fitur Utama
* **Multi-Tipe Item**: Material, Jasa Subkon, Labour/Pegawai, atau Gabungan (MIXED).
* **Mesin Pajak DJP (`TaxService`)**: PMK 131/2024 (`DPP Nilai Lain 11/12`), kunci PPN `0%` Non-PKP, PPh 21 TER (`0% / 0,5% / 2,5%`), PPh 21 Borongan (`2,5%`), PPh 23 (`2%`), PPh Final SBU (`1,75% / 2,65% / 4%`), Bea Materai `Rp 10.000`, dan Retensi `5%`.
* **Akuntansi Double-Entry (`AccountingService`)**: Buku Kas & Aging Hutang, Laba Rugi (P&L), Jurnal Umum Otomatis (grouped voucher + COA + `SEIMBANG`), dan Neraca.
* **6 Ekspor (`ExportService`)**: XML Coretax (`PMK-131-2024`), CSV e-Faktur FM, CSV e-Bupot PPh, CSV Buku Kas, CSV Accurate, CSV Mekari Jurnal.
* **Monitoring & Produktivitas**: Upload foto bukti nyata (GRN/BAST/QC/Kasbon), scan struk otomatis (OCR), cetak PDF resmi + QR verifikasi (`/verify/{code}`), aksi 1-klik (Duplikat PO, Konversi PR ke PO), revisi/addendum PO (`v1 -> v2`), onboarding wizard 3 langkah (kop surat & logo PT), pengingat WA/Email, serta PWA + offline draft.

## Deploy Preview Online (1-Klik Tanpa PostgreSQL · Pakai SQLite)
Repository ini sudah dilengkapi **`Dockerfile`**, **`docker-entrypoint.sh`**, dan **`render.yaml`** yang otomatis membuat database SQLite, menjalankan migrasi, serta mengisi data demo 7 akun RBAC saat server menyala:

* **Render (Gratis / Blueprint 1-Klik):**
  1. Buka https://render.com lalu login dengan GitHub.
  2. Klik **New + → Blueprint** (atau **Web Service → Docker**).
  3. Pilih repo **`yppiatturmudzi72/simulasi-po-klien`**.
  4. Render otomatis membaca `render.yaml`, membangun Docker, dan menerbitkan URL publik `https://procureflow-po-preview.onrender.com`.
* **Railway (Alternatif Super Cepat):**
  1. Buka https://railway.app → **New Project → Deploy from GitHub Repo**.
  2. Pilih **`yppiatturmudzi72/simulasi-po-klien`** (Dockerfile langsung terdeteksi dengan SQLite default).
  3. Klik **Generate Domain** di tab *Settings* untuk mendapatkan link publik HTTPS.

> Saat siap pindah ke **PostgreSQL 16** di produksi nanti, cukup ubah environment variable `DB_CONNECTION=pgsql` beserta `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` (ekstensi `pdo_pgsql` sudah terpasang di dalam `Dockerfile`).

## Cara Menjalankan Aplikasi Produksi (PostgreSQL 16)

```bash
cp .env.example .env
composer install
npm install

# Jalankan PostgreSQL 16 via Docker
docker compose up -d

# Migrasi & seed data demo
php artisan key:generate
php artisan storage:link
php artisan migrate:fresh --seed

# Build frontend & jalankan server
npm run build
php artisan serve
```

> Catatan: file HTML statis (`index.html`, `editorial.html`, `apex-ledger.html`, `emerald.html`, `glass.html`) tetap berada di root khusus untuk GitHub Pages dan tidak mengganggu Laravel (karena Laravel melayani dari folder `public/`).

## Akun Demo RBAC
Password semua akun demo: **`password`**
* `admin@procureflow.id` (`ADMIN`)
* `direktur@procureflow.id` (`DIRECTOR`)
* `finance@procureflow.id` (`FINANCE`)
* `pm@procureflow.id` (`PM`)
* `lapangan@procureflow.id` (`FIELD_OPS`)
* `vendor@bangunjaya.id` (`VENDOR`)
* `klien@sinarindustri.id` (`CLIENT`)

## Uji Otomatis
```bash
npx tsc --noEmit
npm run build
php artisan test
```
