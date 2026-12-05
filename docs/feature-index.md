# Feature Index

Peta fitur RitelSuma: **fitur -> dokumen -> permission**.

Halaman ini melengkapi [`README.md`](README.md). README menjawab *"dokumen apa
saja yang ada"*; halaman ini menjawab *"fitur X butuh permission apa"*.

> Saat menambah fitur baru: tambahkan baris di tabel yang sesuai **dan**
> tambahkan dokumennya di tabel Modul Fitur pada [`README.md`](README.md).

## Konvensi

- **Permission** mengikuti format `modul-aksi` dari
  [`database/seeders/PermissionSeeder.php`](../database/seeders/PermissionSeeder.php)
  (total 118 permission). Daftar di bawah adalah permission yang relevan per fitur,
  bukan daftar lengkap.
- Tanda `-` berarti fitur tidak memakai permission khusus (publik, atau
  mengikuti permission modul induk).
- **Status** "Selesai" berarti fitur berjalan di `main` dan sudah terdokumentasi.

---

## POS & Transaksi

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Akses POS & checkout multi-payment | [pos-transactions.md](features/pos-transactions.md) | `pos-access`, `transactions-access` | Selesai |
| Konfirmasi pembayaran (QRIS/transfer) | [pos-transactions.md](features/pos-transactions.md) | `transactions-confirm-payment` | Selesai |
| Diskon dengan approval | [discount-approval.md](features/discount-approval.md) | `discounts-approve` | Selesai |
| Retur penjualan & refund | [sales-returns.md](features/sales-returns.md) | `sales-returns-access`, `sales-returns-create`, `sales-returns-complete` | Selesai |
| Buka / tutup shift kasir | [cashier-shifts.md](features/cashier-shifts.md) | `cashier-shifts-open`, `cashier-shifts-close`, `cashier-shifts-force-close` | Selesai |
| Offline queue + auto-sync | [offline-mode.md](features/offline-mode.md) | `pos-access` | Selesai (batasan: cart server-side) |
| Mobile POS / PWA + kamera | [mobile-pos.md](features/mobile-pos.md) | `pos-access` | Selesai |
| Customer portal (self-service) | [customer-portal.md](features/customer-portal.md) | - (publik, signed URL) | Selesai |

## F&B

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Dine-in table & QR menu | [dine-in.md](features/dine-in.md) | `dine-tables-*`, `dine-orders-access` | Selesai |
| Proses order & table bills | [dine-in.md](features/dine-in.md) | `dine-orders-process`, `dine-bills-access`, `dine-bills-process` | Selesai |
| Kitchen Display System (KDS) | [kitchen.md](features/kitchen.md) | `kitchen-access`, `kitchen-process`, `kitchen-manage` | Selesai |
| Menu modifiers & price override | [modifiers.md](features/modifiers.md) | `modifiers-access`, `modifiers-create`, `modifiers-edit`, `modifiers-delete` | Selesai |

## Inventory & Warehouse

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Produk | [inventory-stock.md](features/inventory-stock.md) | `products-access`, `products-create`, `products-edit`, `products-delete` | Selesai |
| Kategori | [inventory-stock.md](features/inventory-stock.md) | `categories-access`, `categories-create`, `categories-edit`, `categories-delete` | Selesai |
| Stock opname | [inventory-stock.md](features/inventory-stock.md) | `stock-opnames-access`, `stock-opnames-create`, `stock-opnames-finalize` | Selesai |
| Stock mutation ledger | [inventory-stock.md](features/inventory-stock.md) | `stock-mutations-access` | Selesai |
| Batch / expiry (FEFO) & composite | [inventory-stock.md](features/inventory-stock.md) | `products-access` | Selesai |
| Multi-warehouse & stock transfer | [multi-warehouse.md](features/multi-warehouse.md) | `warehouses-*`, `stock-transfers-*` | Selesai |
| Multi-satuan (unit conversion) | [unit-conversion.md](features/unit-conversion.md) | `units-access`, `units-create`, `units-update`, `units-delete` | Selesai |
| Isolasi data per outlet | [multi-outlet.md](multi-outlet.md) | `outlets-access`, `outlets-create`, `outlets-update`, `outlets-delete` | Selesai |

## Purchasing & Finance

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Purchase order | [purchasing-chain.md](features/purchasing-chain.md) | `purchase-orders-*` | Selesai |
| Goods receiving | [purchasing-chain.md](features/purchasing-chain.md) | `goods-receivings-access`, `goods-receivings-create` | Selesai |
| Supplier return | [purchasing-chain.md](features/purchasing-chain.md) | `supplier-returns-*` | Selesai |
| Supplier master | [payables-suppliers.md](features/payables-suppliers.md) | `suppliers-access` | Selesai |
| Payables (hutang) | [payables-suppliers.md](features/payables-suppliers.md) | `payables-access`, `payables-pay` | Selesai |
| Receivables (piutang) & aging | [receivables.md](features/receivables.md) | `receivables-access`, `receivables-pay` | Selesai |
| PPN, NPWP, NIB | [tax-management.md](features/tax-management.md) | `payment-settings-access`, `payment-settings-update` | Selesai |

## Pricing, Loyalty & CRM

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Pricing rules | [promotions-loyalty.md](features/promotions-loyalty.md) | `pricing-rules-*` | Selesai |
| Voucher pelanggan | [promotions-loyalty.md](features/promotions-loyalty.md) | `customer-vouchers-*` | Selesai |
| Loyalty tiers & points | [promotions-loyalty.md](features/promotions-loyalty.md) | `customers-access` | Selesai |
| Multi price list | [promotions-loyalty.md](features/promotions-loyalty.md) | `price-lists-*` | Selesai |
| Member management | [member-management.md](features/member-management.md) | `customers-*` | Selesai |
| Customer segments | [crm-segments.md](features/crm-segments.md) | `customer-segments-*` | Selesai |
| Campaigns & reminders | [crm-segments.md](features/crm-segments.md) | `crm-campaigns-*`, `crm-reminders-access` | Selesai |
| Customers & regions | [customers-regions.md](features/customers-regions.md) | `customers-access`, `customers-create`, `customers-edit`, `customers-delete` | Selesai |

## Settings & Admin

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Payment gateway & bank account | [settings-payments.md](features/settings-payments.md) | `payment-settings-access`, `payment-settings-update` | Selesai |
| Store profile & sales target | [settings-payments.md](features/settings-payments.md) | `payment-settings-update` | Selesai |
| Users | [rbac-users-roles.md](features/rbac-users-roles.md) | `users-*` | Selesai |
| Roles & permissions | [rbac-users-roles.md](features/rbac-users-roles.md) | `roles-*`, `permissions-*` | Selesai |
| Audit logs | [audit-logs.md](features/audit-logs.md) | `audit-logs-access` | Selesai |

## Laporan, Dokumen & Perangkat

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Sales report | [reports-documents.md](features/reports-documents.md) | `reports-access` | Selesai |
| Profit report | [reports-documents.md](features/reports-documents.md) | `profits-access` | Selesai |
| Advanced sales insights | [reports-documents.md](features/reports-documents.md) | `reports-access` | Selesai |
| PDF invoice / receipt / shipping | [reports-documents.md](features/reports-documents.md) | `transactions-access` | Selesai |
| PDF receivable / payable | [reports-documents.md](features/reports-documents.md) | `receivables-access`, `payables-access` | Selesai |
| Thermal printer ESC/POS + auto-print | [thermal-printer.md](features/thermal-printer.md) | `payment-settings-update` | Selesai |

## Tools & Integrations

| Fitur | Dokumen | Permission | Status |
|---|---|---|---|
| Import produk / pelanggan | [import-export.md](features/import-export.md) | `products-import`, `customers-import` | Selesai |
| Export produk / pelanggan | [import-export.md](features/import-export.md) | `products-export`, `customers-export` | Selesai |
| WhatsApp gateway & kirim struk | [whatsapp-gateway.md](features/whatsapp-gateway.md) | `whatsapp-settings-access`, `whatsapp-settings-update` | Selesai |
| REST API v1 | [api-integration.md](features/api-integration.md) | Sanctum token | Selesai |
| App versioning (APP_VERSION) | [app-versioning.md](features/app-versioning.md) | - | Selesai |

---

## Referensi Arsitektur

| Topik | Dokumen |
|---|---|
| Overview arsitektur & lapisan aplikasi | [architecture-overview.md](architecture-overview.md) |
| Service + Action + Query layering | [ADR 0001](adr/0001-service-action-layering.md) |
| API v1 tidak mewarisi controller dashboard | [ADR 0002](adr/0002-api-v1-decoupling.md) |
| Struktur controller & form request | [ADR 0003](adr/0003-controller-request-structure.md) |
| Struktur UI frontend | [ADR 0004](adr/0004-frontend-ui-structure.md) |
| Konfigurasi environment | [configuration.md](configuration.md) |
| Manual QA checklist | [testing-manual.md](testing-manual.md) |

## Release & Roadmap

- `CHANGELOG.md` - riwayat rilis sampai `v3.1.2`
- `/roadmap` - timeline rilis dan arah pengembangan publik
- [`ritel-roadmap-internal.md`](ritel-roadmap-internal.md) - roadmap internal (belum dirilis)