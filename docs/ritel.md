# RitelSuma untuk Ritel — Gambaran Umum Aplikasi

> Dokumen ini disusun sebagai bahan proposal & materi slide untuk client ritel.
> Semua fitur di bab **"Fitur yang Sudah Ada"** sudah terverifikasi ada di codebase.
> Dokumen ini **tidak memuat roadmap** — hanya fitur yang sudah berjalan.
> Untuk rencana pengembangan ke depan, lihat `ritel-roadmap-internal.md` (internal).

**Terakhir diperbarui:** dari kondisi repo saat ini (v3.1.x)

---

## 1. Ringkasan Eksekutif

**RitelSuma** adalah sistem kasir (Point of Sale) open source berbasis web yang dibangun dengan
Laravel + Inertia + React. Aplikasi sudah berjalan sebagai PWA (bisa dipasang di HP/tablet),
mendukung multi-outlet, multi-gudang, dan bisa dipakai saat internet mati (offline mode).

Walaupun di README disebut sebagai POS untuk **retail dan F&B**, kekuatan intinya justru sangat
cocok untuk **ritel**: manajemen produk & stok per gudang, purchasing ke supplier, piutang,
loyalty member, sampai laporan profit. Modul F&B (dine-in, QR menu, kitchen display) bisa
diabaikan atau dijadikan nilai tambah tanpa mengganggu operasional ritel.

**Poin jual utama untuk client ritel:**

| Kebutuhan Ritel | Status di RitelSuma |
|---|---|
| Kasir cepat dengan barcode | ✅ Siap |
| Stok akurat per cabang/gudang | ✅ Siap |
| Kelola banyak outlet | ✅ Siap |
| Belanja ke supplier & hutang | ✅ Siap |
| Program member & diskon | ✅ Siap |
| Laporan penjualan & profit | ✅ Siap |
| Kasir tetap jalan saat internet mati | ✅ Siap (dengan batasan) |
| Cetak struk thermal | ✅ Siap |
| Pembayaran QRIS / e-wallet | ✅ Siap (via Midtrans/Xendit) |

**Nilai tambah teknis:** open source (AGPL-3.0) — tidak ada biaya lisensi, source code bisa
diaudit dan dimodifikasi, serta bisa di-self-host di server client sendiri (data milik client).

> ⚠️ **Catatan lisensi penting (harus dibahas dengan client):** lisensi **GNU AGPL-3.0**.
> AGPL mewajibkan, jika aplikasi dimodifikasi lalu dijalankan sebagai layanan yang diakses
> pengguna lewat jaringan, source code hasil modifikasi **harus tetap dibuka** dengan lisensi
> yang sama. Ini cocok untuk proyek yang memang terbuka, tapi **perlu dikonfirmasi** bila client
> menginginkan kustomisasi tertutup/proprietary. Alternatif: kontribusi balik ke upstream, atau
> bahas lisensi komersial terpisah dengan pemilik proyek.

---

## 2. Profil Teknis Singkat

| Aspek | Detail |
|---|---|
| Backend | Laravel 13, PHP 8.3+ |
| Frontend | Inertia.js 3 + React 19, Vite 5, Tailwind CSS 3 |
| Database | MySQL (produksi), SQLite (testing) |
| Auth & Hak Akses | Spatie Laravel Permission + Laravel Breeze (RBAC penuh) |
| Payment Gateway | Midtrans, Xendit (webhook otomatis) |
| Mobile | PWA — installable, barcode scan lewat kamera |
| Printer | Thermal ESC/POS via WebUSB (Chrome), fallback print browser |
| API | REST API v1 (Sanctum token) + dokumentasi OpenAPI di `/docs/api` |
| WhatsApp | Gateway mandiri via `whatsapp-service/` (whatsapp-web.js, scan QR) |
| Lisensi | GNU AGPL-3.0 |


---

## 3. Fitur yang Sudah Ada (Fokus Penawaran)

### 3.1 Kasir / POS (Point of Sale)

Ini adalah jantung aplikasi dan bagian yang paling sering dipakai kasir setiap hari.

- **Pencarian produk cepat** — via barcode scanner atau ketik nama/kode produk
- **Scan barcode lewat kamera HP** (mode PWA) — tidak wajib beli scanner khusus
- **Cart multi-item** dengan ubah qty, hapus item, dan hitung otomatis
- **Hold / Resume transaksi** — simpan keranjang sementara saat pelanggan lupa sesuatu,
  lalu panggil kembali tanpa kehilangan isi cart
- **Tambah customer langsung dari layar kasir** (tanpa pindah menu)
- **Multi-satuan** — pcs, box, liter, karton — dengan konversi stok otomatis
  (contoh: jual 1 karton otomatis mengurangi 12 pcs dari stok)
- **Multi-price list per segmen pelanggan** — harga berbeda untuk walk-in, registered, member,
  atau tier tertentu (prioritas harga bisa diatur)
- **Menu modifiers** — opsi tambahan dengan harga sendiri (ukuran, warna, topping, dll.)
  dengan override harga per produk
- **PPN 11%** dengan pilihan exclusive atau inclusive
- **Split payment** — satu transaksi dibayar dengan dua metode (misal tunai + transfer)
- **Retur penjualan (Sales Return)** — retur parsial atau penuh, dengan pilihan:
  refund tunai, **store credit**, dan restock otomatis ke gudang
- **Cetak struk thermal** — format 80mm dan 58mm, via WebUSB
- **Share invoice ke pelanggan** — tombol share, link publik bertoken (aman, tidak bisa ditebak)
- **Mode offline** — transaksi tetap bisa dilakukan saat internet mati, disimpan di browser
  (IndexedDB) lalu disinkronkan otomatis saat online kembali

> **Nilai bisnis:** menghilangkan antrian lambat, mencegah selisih stok akibat salah satuan,
> dan tetap melayani pelanggan walau internet mati.

**Batasan yang perlu disampaikan jujur ke client:**
- Split payment belum tersedia saat mode offline
- Refund pada transaksi split payment dicatat sebagai refund tunai
- Semua transaksi kasir wajib ada **shift aktif** (lihat 3.4)

### 3.2 Manajemen Produk & Stok

- CRUD produk lengkap: nama, SKU/barcode, **foto**, kategori, harga, harga beli
- **Multi-gudang** — stok per gudang/cabang, dengan **agregat global** yang selalu sinkron
- **Transfer stok antar gudang** dengan alur terkontrol: *draft → send → receive*
  (stok dianggap berpindah hanya setelah diterima — mencegah barang "hilang" di jalan)
- **Stock opname** per gudang + **riwayat stock mutation** (audit pergerakan barang)
- **Batch / expiry tracking** dengan metode **FEFO** (First Expired First Out) —
  sangat berguna untuk produk ber-kadaluarsa (makanan kemasan, kosmetik, obat, dll.)
- **Composite products / kits** — produk bundling yang komponennya dipotong otomatis dari stok
- **Reorder point** — batas minimum stok, **auto-suggestion Purchase Order**, dan
  **notifikasi stok rendah**
- **Unit conversion (multi-satuan)** dengan konversi otomatis ke stok dasar

> **Nilai bisnis:** stok akurat per cabang, tidak ada lagi "stok di sistem beda dengan di rak",
> dan barang mendekati kedaluwarsa bisa didahulukan keluar.

### 3.3 Multi-Outlet (Multi Cabang)

- Setiap outlet punya **gudang cabang sendiri**; ada juga **gudang pusat** (non-penjualan)
- **Outlet switcher** — pindah konteks cabang dalam satu klik
- **Pengaturan terpisah per outlet**: profil toko, printer, payment gateway, rekening bank,
  nomor WhatsApp, dan **target penjualan**
- **Akses user dibatasi per outlet** — kasir cabang A tidak bisa melihat/mengubah data cabang B
- Satu **outlet default** ditetapkan saat login
- **Selector outlet terkunci selama shift kasir aktif** — mencegah kasir tidak sengaja
  mencatat transaksi di cabang yang salah (perpindahan stok antar cabang tetap bisa
  lewat modul stock transfer)

> **Nilai bisnis:** satu aplikasi untuk semua cabang, tanpa perlu bayar lisensi per outlet,
> dengan kontrol akses yang rapi.

### 3.4 Shift Kasir & Rekonsiliasi Kas

- **Buka shift** dengan mencatat *opening cash*
- **Tutup shift** dengan input *actual cash* → sistem menghitung **selisih kas otomatis**
- Ringkasan shift: expected cash, actual cash, selisih, jumlah transaksi, dan sales return
- **Cash movement** (kas masuk/keluar di luar transaksi penjualan)
- **Force close** untuk user berwenang (misal kasir lupa tutup shift)
- **Cetak laporan X/Z** ke printer thermal
- Transaksi inti **diblokir jika tidak ada shift aktif**


### 3.5 Pembelian & Supplier (Purchasing)

- **Purchase Order** dengan alur status: draft → ordered → partial → completed → cancelled
- **Goods Receiving** (penerimaan barang) dengan input batch/expiry
- **Supplier Returns** (retur ke supplier)
- **Payables / Hutang supplier** dengan **aging** (umur hutang) dan pembayaran bertahap
- Master data supplier
- Purchase order / penerimaan barang bisa **membuat atau memperbarui hutang otomatis**

> **Nilai bisnis:** kontrol pembelian dari pesanan sampai barang masuk, plus tahu persis
> berapa hutang ke supplier dan mana yang jatuh tempo.

### 3.6 Piutang (Receivables) & Finance

- **Piutang pelanggan** dengan **partial payment** (bayar bertahap)
- **Aging piutang** dan **collection notes** (catatan penagihan)
- Checkout **pay later** otomatis membuat piutang
- **Customer portal** — pelanggan membuka invoice via link publik bertoken dan
  **bisa membayar piutang online** (payment gateway)
- Manajemen **PPN / PPh**, data **NPWP / NIB**
- Manajemen rekening bank

> **Nilai bisnis:** piutang terkelola dan bisa ditagih, bukan hanya dicatat di buku.
> Cocok untuk toko yang melayani pelanggan langganan/borongan.

### 3.7 Harga, Promo & Loyalty

**Promo Engine (Pricing Rules):**
- **Standard Discount** — diskon persen/nominal per produk atau kategori
- **Qty Break** — harga khusus untuk pembelian jumlah tertentu (tiered pricing)
- **Bundle Price** — harga spesial untuk paket produk
- **Buy X Get Y** — beli produk A dapat produk B harga khusus
- **Customer Scope** — promo dibatasi ke: semua, walk-in, registered, member, atau tier tertentu
- **Schedule** — promo terjadwal dengan tanggal mulai/selesai
- **Priority** — urutan prioritas bila beberapa promo tumpang tindih
- **Preview** — lihat dampak promo sebelum checkout
- **Approval workflow** untuk diskon tertentu

**Voucher:**
- Voucher per customer dengan kode unik, minimum order, dan periode berlaku
- Redeem langsung di checkout

**Loyalty Program:**
- **Tier member**: Regular → Silver → Gold → Platinum
- **Poin loyalty**: earn per transaksi, redeem untuk diskon
- **Auto tier sync** — tier naik otomatis berdasarkan total belanja
- Setting earn/redeem: aktif/nonaktif, rate, dan nilai poin

> **Nilai bisnis:** mesin promo yang sudah lengkap (bukan sekadar "diskon 10%"), sehingga
> tim marketing bisa menjalankan program tanpa minta developer.

### 3.8 CRM & Pelanggan

- **Master customer** dengan **alamat wilayah Indonesia lengkap** (provinsi → kabupaten →
  kecamatan → desa) via `laravolt/indonesia`
- **Histori transaksi per customer**
- **Customer segments** — manual dan **otomatis berbasis aturan**
  (High Spender, Frequent Buyer, Inactive, Credit Customer, Overdue)
- **Campaign automation** — reminder, promo, follow-up; log per customer
- **Reminder** otomatis
- **WhatsApp Gateway** — kirim invoice & pesan promo langsung via WhatsApp
  (scan QR, sesi persisten)


### 3.9 Laporan & Dokumen

- **Laporan penjualan**
- **Laporan profit / margin** (profit dihitung per transaksi)
- **Advanced Sales Insights** — performa per jam, performa kasir, repeat customer
- **Export Excel** untuk produk, customer, dan transaksi
- **Import** data (CSV/Excel)
- **PDF dokumen**: invoice, struk 80mm/58mm, **shipping label**, receivable, payable
- Tombol share ke customer portal

> **Nilai bisnis:** pemilik bisa memantau kapan jam sibuk, kasir mana yang perform,
> dan produk mana yang paling menguntungkan.

### 3.10 Administrasi, Keamanan & Integrasi

- **RBAC penuh** — user, role, permission granular; role bawaan `super-admin`, `manager`, `cashier`
- **Audit log** — jejak perubahan dengan *before/after payload*, IP, dan user agent
  (sudah terpasang di aksi sensitif: setting payment, shift, sales return, konfirmasi pembayaran)
- **Settings per outlet** — profil toko, printer, payment, bank, WhatsApp, target
- **REST API v1** dengan Sanctum token + abilities sesuai permission user
  (master data, POS, shift, checkout, offline sync)
- **Dokumentasi API otomatis** (Scramble/OpenAPI) di `/docs/api`
- **Webhook payment gateway** (Midtrans & Xendit)
- **App versioning** (`APP_VERSION`) untuk pelacakan rilis
- **Multi-bahasa** (language switcher)
- **Demo data seeder** — bisa demo aplikasi terisi data realistis dalam hitungan menit

### 3.11 Modul F&B (Bonus, Tidak Wajib Dipakai)

Bila client ritel punya rencana membuka kafe/corner minuman, modul ini **sudah jadi**:

- **QR menu per meja** — pelanggan pesan sendiri dari meja, bayar di kasir
- **Sesi & bill dine-in** — beberapa ronde pesanan menumpuk ke satu bill
- **Kitchen Display System (KDS)** — stasiun dapur, routing per kategori/produk
- **Denah meja per area** dengan kapasitas dan posisi
- Resep produk & pelacakan batch bahan

---

## 4. Kesiapan untuk Industri Ritel

### 4.1 Segmen yang Paling Cocok (Fit)

| Segmen | Kecocokan | Alasan |
|---|---|---|
| **Minimarket / toko kelontong** | ⭐⭐⭐⭐⭐ | Barcode, multi-satuan, FEFO/expiry, reorder point |
| **Toko bangunan / material** | ⭐⭐⭐⭐⭐ | Multi-satuan (karton, sak, batang), harga per segmen, piutang |
| **Toko elektronik / gadget** | ⭐⭐⭐⭐ | Batch tracking, profit per unit (serial/IMEI & garansi perlu pengembangan) |
| **Apotek & toko obat** | ⭐⭐⭐⭐⭐ | Batch/expiry FEFO, retur, piutang |
| **Toko kosmetik / skincare** | ⭐⭐⭐⭐⭐ | Expiry, member tier, promo bundling |
| **Distributor / grosir** | ⭐⭐⭐⭐⭐ | Multi-price list, qty break, piutang, multi-gudang |
| **Retail fashion** | ⭐⭐⭐⭐ | Modifiers (ukuran/warna), member, voucher |
| **Toko hewan / perlengkapan** | ⭐⭐⭐⭐ | Multi-satuan, expiry pakan, member |

> **Apotek** perlu diperhatikan: butuh kepatuhan khusus (resep, obat keras). Fondasinya ada,
> tapi fitur farmasi regulasi **belum ada** — lihat bab 5.

### 4.2 Alur Operasional Harian yang Sudah Tercover (End-to-End)

```
[SUPPLIER]
   ↓ Purchase Order → Goods Receiving (+batch/expiry) → Payable (hutang)
   ↓
[GUDANG PUSAT]
   ↓ Stock Transfer (draft → send → receive) → [GUDANG CABANG]
   ↓
[TOKO / OUTLET]
   ↓ Buka Shift → Scan Barcode → Cart (promo/loyalty/voucher) → Checkout
   ↓ (tunai / QRIS / transfer / split / pay later)
   ↓ Struk thermal + Share invoice + WhatsApp
   ↓
[PASCA-JUAL]
   ↓ Retur / Store Credit / Piutang (aging) / Loyalty poin / Campaign WA
   ↓
[MANAJEMEN]
   ↓ Laporan Penjualan, Profit, Insights, Audit Log
```

Semua tahap di atas **sudah ada di aplikasi saat ini** — ini poin kuat untuk slide penawaran:
bukan sistem kasir yang hanya "potong stok", tapi rantai operasional ritel lengkap.

### 4.3 Kelebihan Dibanding POS Konvensional

1. **Offline mode** — banyak POS cloud mati saat internet putus
2. **Multi-gudang dengan transfer terkontrol** — bukan cuma "stok per toko"
3. **Piutang + portal pembayaran online** — langka di POS kelas UMKM
4. **WhatsApp Gateway mandiri** — tidak perlu langganan pihak ketiga per pesan
5. **Open source** — tidak ada lock-in vendor, bisa self-host

---

## 5. Deck Presentasi

Deck presentasi sudah dibuat dan siap dipakai:

**File:** [`docs/ritelsuma-deck.html`](./ritelsuma-deck.html) — 21 slide, format 16:9
(1280×720), HTML mandiri dengan CSS inline.

**Cara membuka:** buka file di browser, lalu `Ctrl+P` → *Save as PDF* untuk
menghasilkan deck PDF dengan satu slide per halaman (aturan `@page` sudah disiapkan).

### Pemetaan Slide → Screenshot

Seluruh **33 screenshot** terpakai di deck. Path relatif `../public/screenshots/`.

| Slide | Judul | Screenshot |
|---|---|---|
| 1 | Cover | `02-pos-checkout` |
| 2 | Latar Belakang | — |
| 3 | Solusi: Enam Modul | — |
| 4 | Dashboard | `01-dashboard` |
| 5 | Kasir / POS | `02-pos-checkout`, `03-transaction-history` |
| 6 | Produk | `04-products` |
| 7 | Mutasi Stok & Opname | `05-stock-mutations`, `06-stock-opnames` |
| 8 | Multi-Gudang & Transfer | `07-warehouses`, `08-stock-transfers` |
| 9 | Pembelian & Supplier | `09-purchase-orders`, `10-goods-receivings`, `11-supplier-returns` |
| 10 | Piutang, Hutang & Aging | `12-receivables`, `13-payables`, `14-aging` |
| 11 | Pelanggan & CRM | `18-customers`, `19-members`, `20-customer-segments` |
| 12 | Promo & Daftar Harga | `21-pricing-rules`, `22-price-lists` |
| 13 | Loyalty & Approval Diskon | `26-loyalty-settings`, `33-discount-approvals` |
| 14 | Laporan & Analitik | `15-sales-report`, `16-profit-report`, `17-insights` |
| 15 | Shift Kasir | `32-cashier-shifts` |
| 16 | Keamanan & Hak Akses | `28-users`, `29-roles`, `30-permissions`, `31-audit-logs` |
| 17 | Pengaturan & Integrasi | `23-store-profile`, `24-payment-settings`, `25-bank-accounts`, `27-printer-settings` |
| 18 | Keunggulan | — |
| 19 | Alur End-to-End | — |
| 20 | Arsitektur & Teknologi | — |
| 21 | Penutup | — |

### Prinsip penyusunan deck

- **Hanya menjual yang sudah jadi.** Deck tidak memuat roadmap maupun fitur yang
  belum ada. Roadmap dipindahkan ke [`ritel-roadmap-internal.md`](./ritel-roadmap-internal.md)
  (dokumen internal, jangan dibagikan ke client).
- **Semua visual dari aplikasi yang berjalan.** Tidak ada mockup rekaan.
- **Branding netral.** Sidebar screenshot menampilkan inisial toko ("T") dan header
  POS menampilkan nama toko ("Toko Maju Bersama"), bukan nama aplikasi — sehingga
  deck bisa memakai brand **RitelSuma** tanpa perlu mengambil ulang screenshot.
- **Beberapa layar tampil kosong** (`01`, `02`, `08`, `20`, `21`, `22`, `33`) karena
  environment demo belum berisi data. Caption di deck menjelaskannya sebagai
  kondisi instalasi baru. Daftar lengkap ada di `ritel-roadmap-internal.md`.

---

## 6. Catatan Verifikasi & Transparansi

Dokumen ini disusun dengan prinsip **jujur tentang kondisi aplikasi**:

- ✅ Fitur di **bab 3** sudah dikonfirmasi ada di codebase (controller, service, route,
  dan dokumentasi fitur pendukung)
- ✅ Deck presentasi (**bab 5**) hanya memuat fitur yang sudah berjalan — tanpa roadmap
- 📄 Roadmap pengembangan dipisahkan ke `ritel-roadmap-internal.md` (tidak untuk client)
- ⚠️ **Lisensi AGPL-3.0** perlu dikonfirmasi dengan client sebelum kustomisasi tertutup
- ⚠️ Beberapa batasan fungsional disebutkan eksplisit di setiap sub-bab agar tidak
  menimbulkan ekspektasi berlebih saat presentasi

**Dokumentasi pendukung di dalam repo:**

- `docs/feature-index.md` — indeks semua modul
- `docs/architecture-overview.md` — stack & arsitektur
- `docs/screenshots.md` — galeri 33 screenshot
- `docs/ritelsuma-deck.html` — deck presentasi 21 slide (HTML → PDF)
- `docs/ritel-roadmap-internal.md` — roadmap internal (jangan dibagikan ke client)
- `docs/multi-outlet.md` — detail multi-outlet
- `docs/features/*.md` — detail per fitur
- `CHANGELOG.md` — riwayat rilis (sampai v3.1.2)




