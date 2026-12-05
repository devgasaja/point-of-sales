# Dokumentasi RitelSuma

Dokumentasi untuk developer yang ingin melakukan setup, memahami alur modul, dan
maintain aplikasi. Halaman ini adalah **satu-satunya daftar isi** dokumentasi
internal. Untuk peta fitur beserta modul dan permission-nya, lihat
[`feature-index.md`](feature-index.md).

- Versi aplikasi saat ini: **v3.1.2** (lihat `CHANGELOG.md` dan `APP_VERSION`)
- Stack: Laravel 13 + Inertia 3 + React 19
- Lisensi: AGPL-3.0 (lihat `LICENSE`, `COPYRIGHT`, `THIRD-PARTY-NOTICES.md`)

---

## Mulai dari Sini

| Kebutuhan | Dokumen |
|---|---|
| Menjalankan aplikasi dari nol | [`getting-started.md`](getting-started.md) |
| Mengisi data demo (brand Cafeatrya) | [`demo-data.md`](demo-data.md) |
| Konfigurasi environment, payment, tax, printer | [`configuration.md`](configuration.md) |
| Memahami arsitektur & lapisan aplikasi | [`architecture-overview.md`](architecture-overview.md) |
| Mengerjakan task multi-langkah (agent/contributor) | [`../AGENTS.md`](../AGENTS.md) |

## Modul Fitur

Semua dokumen modul berada di [`features/`](features/).

### POS & Transaksi

| Dokumen | Cakupan |
|---|---|
| [`features/pos-transactions.md`](features/pos-transactions.md) | Cart, hold/resume, checkout multi-payment |
| [`features/sales-returns.md`](features/sales-returns.md) | Retur penjualan, refund, store credit |
| [`features/cashier-shifts.md`](features/cashier-shifts.md) | Buka/tutup shift kasir |
| [`features/discount-approval.md`](features/discount-approval.md) | Approval diskon di atas threshold |
| [`features/customer-portal.md`](features/customer-portal.md) | Invoice publik, bayar piutang online |
| [`features/offline-mode.md`](features/offline-mode.md) | Antrean IndexedDB + auto-sync |
| [`features/mobile-pos.md`](features/mobile-pos.md) | PWA, barcode scanner kamera |

### F&B (Dine-In, Kitchen, Modifiers)

| Dokumen | Cakupan |
|---|---|
| [`features/dine-in.md`](features/dine-in.md) | QR menu, self-order, floor plan, table bills |
| [`features/kitchen.md`](features/kitchen.md) | Kitchen Display System (KDS), routing station |
| [`features/modifiers.md`](features/modifiers.md) | Option group, price override, snapshot pricing |

### Inventory & Warehouse

| Dokumen | Cakupan |
|---|---|
| [`features/inventory-stock.md`](features/inventory-stock.md) | Produk, kategori, stock opname, mutation, batch/expiry, composite |
| [`features/multi-warehouse.md`](features/multi-warehouse.md) | Multi-gudang, stock transfer |
| [`features/unit-conversion.md`](features/unit-conversion.md) | Multi-satuan (pcs, box, kg) |
| [`multi-outlet.md`](multi-outlet.md) | Isolasi data per outlet + audit produksi |

### Purchasing & Finance

| Dokumen | Cakupan |
|---|---|
| [`features/purchasing-chain.md`](features/purchasing-chain.md) | PO, goods receiving, supplier return |
| [`features/payables-suppliers.md`](features/payables-suppliers.md) | Supplier & hutang |
| [`features/receivables.md`](features/receivables.md) | Piutang pelanggan & aging |
| [`features/tax-management.md`](features/tax-management.md) | PPN, NPWP, NIB |

### Pricing, Loyalty & CRM

| Dokumen | Cakupan |
|---|---|
| [`features/promotions-loyalty.md`](features/promotions-loyalty.md) | Pricing rules, voucher, loyalty, price list |
| [`features/member-management.md`](features/member-management.md) | Member CRUD |
| [`features/crm-segments.md`](features/crm-segments.md) | Segments, campaigns, reminders |
| [`features/customers-regions.md`](features/customers-regions.md) | Data pelanggan & wilayah |

### Settings & Admin

| Dokumen | Cakupan |
|---|---|
| [`features/settings-payments.md`](features/settings-payments.md) | Payment gateway, bank account, store profile, target |
| [`features/rbac-users-roles.md`](features/rbac-users-roles.md) | Users, roles, permissions |
| [`features/audit-logs.md`](features/audit-logs.md) | Audit trail |

### Laporan & Dokumen

| Dokumen | Cakupan |
|---|---|
| [`features/reports-documents.md`](features/reports-documents.md) | Sales, profit, insights, PDF invoice/receipt |
| [`features/thermal-printer.md`](features/thermal-printer.md) | ESC/POS WebUSB, auto-print, cash drawer |

### Tools & Integrations

| Dokumen | Cakupan |
|---|---|
| [`features/import-export.md`](features/import-export.md) | Import/export CSV & Excel |
| [`features/whatsapp-gateway.md`](features/whatsapp-gateway.md) | WhatsApp gateway, kirim struk |
| [`features/api-integration.md`](features/api-integration.md) | REST API v1, token, kontrak endpoint |
| [`features/app-versioning.md`](features/app-versioning.md) | APP_VERSION, release identity |

## Arsitektur & Keputusan Teknis

| Dokumen | Cakupan |
|---|---|
| [`architecture-overview.md`](architecture-overview.md) | Stack, middleware, service layer |
| [`adr/0001-service-action-layering.md`](adr/0001-service-action-layering.md) | Service + Action + Query layering |
| [`adr/0002-api-v1-decoupling.md`](adr/0002-api-v1-decoupling.md) | API v1 tidak mewarisi controller dashboard |
| [`adr/0003-controller-request-structure.md`](adr/0003-controller-request-structure.md) | Struktur controller & form request |
| [`adr/0004-frontend-ui-structure.md`](adr/0004-frontend-ui-structure.md) | Struktur UI frontend |
| [`superpowers/specs/`](superpowers/specs/) | Dokumen desain per fitur (F&B) |
| [`superpowers/plans/`](superpowers/plans/) | Rencana implementasi per fitur |

## QA & Operasional

| Dokumen | Cakupan |
|---|---|
| [`testing-manual.md`](testing-manual.md) | Checklist QA manual (QRIS, printer, offline) |
| [`configuration.md`](configuration.md) | Environment, queue, scheduler, WhatsApp service |

## Materi Komersial

| Dokumen | Cakupan |
|---|---|
| [`ritel.md`](ritel.md) | Proposal & gambaran produk untuk client ritel |
| [`ritel-roadmap-internal.md`](ritel-roadmap-internal.md) | Roadmap internal (fitur yang belum ada, estimasi) |
| [`ritelsuma-deck.html`](ritelsuma-deck.html) | Deck presentasi client (brand RitelSuma, dalam proses rebranding) |

> Dokumen di bagian ini adalah materi komersial, bukan dokumentasi teknis.
> Roadmap internal jangan dicampur ke materi yang diberikan ke client - lihat
> catatan di bagian atas `ritel-roadmap-internal.md`.

## Screenshot

[`screenshots.md`](screenshots.md) - 33 screenshot aplikasi di `public/screenshots/`.

## Legal

[`legal/`](legal/) - dokumen dan korespondensi terkait lisensi & provenance
kontribusi. Lihat juga [`../COPYRIGHT`](../COPYRIGHT), [`../NOTICE`](../NOTICE),
dan [`../THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md).

## Release & Roadmap

- `CHANGELOG.md` - riwayat rilis aplikasi
- Halaman publik `/roadmap` - rilis selesai dan arah pengembangan berikutnya

---

## Cara Membaca Dokumentasi

1. **Baru pertama kali?** Mulai dari [`getting-started.md`](getting-started.md).
2. **Ingin paham struktur?** Baca [`architecture-overview.md`](architecture-overview.md),
   lalu [`feature-index.md`](feature-index.md) untuk peta modul.
3. **Mengerjakan modul tertentu?** Cari di tabel Modul Fitur di atas, lalu buka
   dokumennya.
4. **Butuh tahu permission yang diperlukan?** Cek [`feature-index.md`](feature-index.md)
   atau [`features/rbac-users-roles.md`](features/rbac-users-roles.md).
5. **Task multi-langkah?** Baca [`../AGENTS.md`](../AGENTS.md), lalu cek
   [`superpowers/specs/`](superpowers/specs/) dan
   [`superpowers/plans/`](superpowers/plans/) untuk fitur terkait.
6. **Menyentuh area yang tidak bisa diotomasi?** Jalankan checklist
   [`testing-manual.md`](testing-manual.md).

## Kontrak Dokumen Fitur

Setiap dokumen di `features/` mengikuti struktur berikut agar konsisten dan
mudah dicari:

1. **Tujuan** - masalah yang diselesaikan modul ini
2. **Route / Endpoint** - route web & API yang terlibat
3. **Permission** - permission yang diperlukan (rujuk ke `rbac-users-roles.md`)
4. **Alur User** - langkah operasional dari sudut pandang pengguna
5. **Model & Skema** - tabel dan relasi utama
6. **Batasan** - hal yang sengaja belum didukung, agar ekspektasi tetap akurat
7. **Test** - lokasi test terkait bila ada

Saat menambah modul baru: buat dokumen di `features/`, lalu **tambahkan ke
tabel Modul Fitur di README ini dan ke `feature-index.md`**. Dua indeks harus
selalu konsisten.

## Catatan

- Dokumentasi mencakup fitur yang **sudah ada** di repo dan menyebutkan batasan
  operasionalnya. Fitur yang belum ada hanya dicatat di
  `ritel-roadmap-internal.md`.
- Release identity mengikuti Git tag dan `APP_VERSION`.
- Semua gambar di `screenshots.md` merujuk ke `public/screenshots/` di repo ini.