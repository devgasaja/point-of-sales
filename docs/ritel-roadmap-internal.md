# Roadmap Internal — Pengembangan Lanjutan

> ⚠️ **DOKUMEN INTERNAL — JANGAN DIBERIKAN KE CLIENT**
>
> Dokumen ini berisi daftar fitur yang **belum ada** di aplikasi. Dipisahkan dari
> `docs/ritel.md` (materi client) agar presentasi hanya menjual fitur yang sudah
> benar-benar berjalan. Dipakai untuk scoping, estimasi, dan perencanaan internal.
>
> Dokumen client: [`ritel.md`](./ritel.md) · Deck presentasi: [`kasirsuma-deck.html`](./kasirsuma-deck.html)

---

## Mengapa dipisah

Materi presentasi ke client **tidak memuat roadmap**. Alasannya:

- Client menilai dari apa yang bisa dipakai hari ini, bukan rencana
- Janji fitur yang belum jadi menciptakan ekspektasi dan risiko komersial
- Daftar kekurangan (catatan teknis) berpotensi dibaca sebagai kelemahan produk

Roadmap tetap dipakai **internal** untuk: menyusun penawaran bertahap,
mengestimasi effort kustomisasi, dan menjawab bila client bertanya
"bisa ditambah X?" saat sesi scoping.

---

## Prioritas Tinggi — Sangat Sering Diminta di Ritel

| # | Fitur | Mengapa Penting | Fondasi yang Sudah Ada | Estimasi |
|---|---|---|---|---|
| 1 | **Serial Number / IMEI Tracking** | Wajib untuk elektronik & gadget — lacak unit, garansi, dan klaim | Batch/expiry tracking, stock mutation | 2–3 minggu |
| 2 | **Manajemen Garansi & Klaim** | Retail elektronik butuh lacak garansi per unit | Sales return, serial number (setelah #1) | 1–2 minggu |
| 3 | **Loyalty berbasis kartu fisik / struk** | Member tanpa smartphone tetap terlayani | Loyalty tier & poin sudah ada | 1 minggu |
| 4 | **Integrasi Kalkulator Timbangan (scale)** | Minimarket buah/sayur & toko material butuh timbang langsung | Multi-satuan sudah ada | 1–2 minggu |
| 5 | **Customer Display (layar pelanggan)** | Tampilkan item & total ke pembeli, mengurangi salah paham | Cart & checkout sudah ada | 1 minggu |
| 6 | **Update Harga Massal (bulk pricing)** | Update harga ribuan SKU saat supplier naikkan harga | Import/export Excel sudah ada | 1 minggu |
| 7 | **Otorisasi diskon di POS (PIN supervisor)** | Cegah kasir memberi diskon sembarangan | Discount approval workflow sudah ada | 3–5 hari (penyempurnaan) |
| 8 | **Dashboard Pemilik (mobile view)** | Pemilik pantau omzet real-time dari HP | Laporan & insights sudah ada | 1 minggu |

## Prioritas Menengah — Nilai Tambah Kompetitif

| # | Fitur | Manfaat |
|---|---|---|
| 9 | **Apps Mobile Native (Android/iOS)** | Akses lebih stabil dari PWA, akses hardware lebih luas |
| 10 | **E-commerce / Marketplace Sync** | Sinkron stok & order dengan Tokopedia, Shopee, TikTok Shop |
| 11 | **Akuntansi Dasar (jurnal, COA, neraca)** | Laporan keuangan siap audit; saat ini baru profit & arus kas sederhana |
| 12 | **Print via jaringan (Network Printer)** | Saat ini baru WebUSB; toko butuh printer LAN/WiFi bersama |
| 13 | **Penjadwalan promo berulang** | Promo "diskon Jumat Berkah" berulang tanpa input ulang |
| 14 | **Kiosk / Self-Checkout** | Antrian lebih cepat di toko besar |
| 15 | **Laporan custom date & perbandingan periode** | Analisa YoY / MoM untuk pengambilan keputusan |
| 16 | **Budgeting & target per kategori** | Manajemen target lebih rinci dari target outlet |

## Prioritas Lanjut / Sesuai Kebutuhan

| # | Fitur | Catatan |
|---|---|---|
| 17 | **Multi-currency** | Bila toko melayani turis |
| 18 | **RFID** | Untuk toko fashion besar / gudang skala besar |
| 19 | **E-Faktur / integrasi DJP Online** | Kepatuhan pajak Indonesia skala menengah |
| 20 | **Business Intelligence (BI) & data warehouse** | Bila data sudah besar dan butuh analisa lanjut |
| 21 | **Manajemen resep dokter (khusus apotek)** | Kepatuhan farmasi — perlu kajian regulasi |
| 22 | **Portal Supplier (self-service PO)** | Supplier input sendiri konfirmasi & pengiriman |

---

## Catatan Teknis untuk Pengembangan

Hal-hal kecil yang perlu dibereskan bila lanjut ke tahap implementasi:

- **Print via network printer** belum ada (`NetworkPrintConnector` / `WindowsPrintConnector`
  belum diimplementasi) — perlu ditambahkan untuk toko dengan printer bersama
- **Tukar barang (exchange)** belum termasuk di sales return — saat ini baru retur & refund
- **Shipping cost** belum menjadi bagian nominal retur
- **Split payment** tidak tersedia saat offline
- **Coverage audit log** belum otomatis di semua CRUD — bergantung pada pemanggilan manual
  `AuditLogService`, jadi perlu diperluas bila client butuh audit ketat
- **Override harga / diskon per item** perlu ditinjau untuk kebutuhan negosiasi lapangan

---

## Catatan Status Screenshot (untuk perencanaan demo)

Sebagian fitur di atas belum punya data contoh di environment demo, sehingga
screenshot-nya tampil kosong. Ini normal untuk instalasi baru — bukan kerusakan.
Bila butuh tampilan berisi data untuk demo lanjutan, jalankan seeder demo lebih dulu:

```bash
php artisan migrate:fresh --seed --seeder=DemoSeeder
```

| Screenshot | Kondisi saat ini | Perlu data |
|---|---|---|
| `01-dashboard.png` | Rp 0, grafik tren kosong | Transaksi hari berjalan |
| `02-pos-checkout.png` | Keranjang kosong | Item di keranjang |
| `08-stock-transfers.png` | "Belum ada transfer stok" | Dokumen transfer |
| `20-customer-segments.png` | 5 segmen, seluruhnya 0 anggota | Transaksi pelanggan |
| `21-pricing-rules.png` | "Belum ada rule promo harga" | Aturan harga |
| `22-price-lists.png` | "Belum ada price list" | Price list |
| `33-discount-approvals.png` | "Semua transaksi sudah diverifikasi" | Transaksi diskon di atas ambang |
