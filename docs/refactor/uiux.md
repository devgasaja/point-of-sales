# Audit UI/UX — Standar Konsistensi & Kepadatan

> Dokumen hidup. Setiap item punya ceklis. Status: `[ ]` belum, `[x]` selesai,
> `[~]` sengaja tidak dikerjakan (dengan alasan).
>
> Lingkup: `resources/js` (127 halaman, 27.332 baris) + `resources/css/tokens`.
> Acuan aturan: `resources/js/architecture.test.js` (17 aturan) + `Components/UI/Primitives.test.jsx`.

---

## 1. Ringkasan Eksekutif

Aplikasi ini sudah punya **fondasi desain yang baik**: token warna/brand di
`design-tokens.css`, 34 primitif di `Components/UI`, dark mode menyeluruh, dan
test arsitektur yang menjaga aturan. Masalahnya bukan "belum ada standar",
melainkan **standar belum ditegakkan** di lapisan halaman.

Angka hasil audit otomatis:

| Metrik | Angka | Arti |
| --- | --- | --- |
| Halaman memakai `<PageHeader>` | 91 / 127 | Sisanya form/detail/partial yang sah |
| **Kartu diketik manual** (`div rounded-* border-*`) | **216 di 89 file** | Hanya 8 file memakai `<Card>` |
| Pola kelas kartu berbeda | 15+ varian | `rounded-xl` vs `-2xl` vs `-lg`, dgn/tanpa `shadow-sm` |
| `space-y-6` / `gap-6` (longgar) | 75 / 24 | Boros ruang vertikal |
| `p-6`/`py-6` (longgar) | 52 | Boros ruang |
| `text-2xl` ke atas | 60 di 19 file | Judul tidak seragam |
| `formatCurrency` (id-ID hardcoded) | **252 di 42 file** | Tidak mengikuti brand |
| `useCurrency()` dipakai | **0 file** | Hook ada tapi mati (dead code) |
| Tombol mentah `<button>` | 4 file | Melanggar aturan arsitektur |
| Formatter lokal (duplikat) | 1 file | `Roadmap.jsx` |
| `Rp` hardcoded | 4 file | Inkonsistensi mata uang |

**Diagnosis utama:** ada **tiga sumber kebenaran** yang tidak sinkron:

1. **Kartu** — primitif `<Card>` ada, tapi 216 tempat mengetik kelas manual.
2. **Spasi/kepadatan** — tidak ada skala tetap; hasilnya 75 `space-y-6`.
3. **Mata uang/format** — `formatCurrency()` mengabaikan brand, `useCurrency()` tidak terpakai.

**Keputusan arsitektur (final, tidak ada opsi):**

- **Densitas "comfortable-compact"** sebagai default harian: padding kartu
  `px-4 py-4` (dari `px-5 py-5`), jarak antar-blok `space-y-4` (dari `-6`),
  judul halaman `text-xl` (dari `text-2xl`), tabel `density` `sm`/`md`.
- **Mata uang dikunci Rupiah (IDR).** Ini keputusan produk: tidak ada opsi
  currency di pengaturan region. Format uang ada di satu tempat
  (`Utils/format.js`, konstanta `CURRENCY`) sehingga mustahil berbeda antar
  layar. Tanggal/angka tetap mengikuti locale & zona waktu brand.
- **Satu jalur format:** `formatCurrency()`/`formatDate()` mengikuti brand
  global yang di-set sekali oleh `BrandProvider` lewat `setFormatContext()`.
  `useCurrency()` dihapus (dead code).
- **Kartu wajib** `<Card>`. Kartu manual hanya untuk panel berwarna
  (info/warning/success) yang mendapat primitif baru `<Callout>`.

---

## 2. Standar yang Ditetapkan

### 2.1 Skala spasi
| Konteks | Nilai |
| --- | --- |
| Jarak antar-blok dalam halaman | `space-y-4` |
| Jarak antar-field form | `space-y-4`, grid `gap-3`/`gap-4` |
| Padding body kartu | `px-4 py-4` (padat) / `px-5 py-4` (detail lega) |
| Padding header/tabel kartu | `px-4 py-3` |
| Jarak elemen header halaman | `gap-3` |

### 2.2 Tipografi
| Peran | Kelas |
| --- | --- |
| Judul halaman (`PageHeader`) | `text-xl font-semibold` |
| Judul kartu | `text-sm font-semibold` |
| Judul seksi dalam kartu | `SectionTitle` (11px, uppercase, tracking) |
| Body | `text-sm` |
| Metadata | `text-xs text-slate-500` |

### 2.3 Kontrol & aksi
- Tombol: `size="sm"` di tabel & toolbar; `size="md"` untuk aksi utama halaman.
- Aksi baris tabel: `IconButton size="sm" variant="ghost"`. Maks 3 ikon.
- Tidak ada `<button>`/`<input>`/`<select>`/`<textarea>` mentah di luar `Components/UI`.

### 2.4 Format angka & tanggal
- Uang: `formatCurrency()` — **selalu Rupiah** (`Rp 150.000`), dikunci di
  `CURRENCY`. Simbol/desimal/pemisah tidak dapat diubah dari UI.
- Angka: `formatNumber()`. Persen: `formatPercentage()`.
- Tanggal: `formatDate()` / `formatDateTime()`. **Dilarang** `toLocaleString` ad-hoc.

---

## 3. Ceklis Pekerjaan

### A. Fondasi & Primitif
- [x] A1. `Card` — densitas baru (body `px-4 py-4`, header `px-4 py-3`) + prop `density`.
- [x] A2. `PageHeader` — `text-xl`, rapikan `gap`, dukung breadcrumb ringkas.
- [x] A3. `Table` — prop `density` (`sm`/`md`), header sticky opsional.
- [x] A4. Primitif baru `Callout` (info/warning/success/danger).
- [x] A5. Primitif baru `SectionTitle`.
- [x] A6. Test primitif diperluas (density, Callout, SectionTitle).

### B. Standar Format (mata uang/locale/tanggal)
- [x] B1. `Utils/format.js`: satu jalur `formatCurrency()` + `setFormatContext()`.
- [x] B2. `BrandProvider` memanggil `setFormatContext()` (locale/timezone/tanggal).
- [x] B3. Hapus `useCurrency()` (dead code) — 0 referensi.
- [x] B4. Ganti `Rp` hardcoded → `formatCurrency()` (`DineIn/Orders`, `Modifiers`, `Printer`).
- [x] B5. Ganti `toLocaleString('id-ID')` ad-hoc di halaman terkait → util.
- [x] B6. Hapus logika format duplikat di `BrandRegionalTab.jsx` → util bersama.
- [x] B7. Test `format.test.js`: Rupiah konsisten & override currency diabaikan.
- [x] B8. **Kunci mata uang ke IDR**: hapus 6 setting currency (migration
  `drop_currency_brand_settings`), validasi request, `SettingController`,
  `BrandService`, form `Store.jsx`, dan field currency di tab Regional
  (sekarang hanya info read-only).

### C. Pelanggaran Aturan Arsitektur (target: 7 gagal → 0) — **SELESAI**
- [x] C0. **Akar masalah:** `architecture.test.js` memakai `path.relative()`
  yang menghasilkan backslash di Windows, sehingga allowlist `Components/UI/...`
  tidak pernah cocok. Test melaporkan primitif UI sendiri sebagai pelanggaran.
  Diperbaiki dengan helper `rel()`/`isUiPrimitive()` (path selalu POSIX).
  Setelah itu 7 → 2 kegagalan nyata.
- [x] C1. `Pages/Auth/Login.jsx` — tombol akun demo → `<Button variant="secondary">`.
- [x] C2. `Pages/Dashboard/Settings/Store.jsx` — tombol tab → `<Button variant="ghost">`
  (`aria-current`, tinggi auto).
- [x] C3. `Pages/Public/Roadmap.jsx` — tombol expand → `<Button variant="ghost" size="sm">`.
- [x] C4. `Components/Public/PublicControls.jsx` — `ThemeToggle` → `<IconButton>`,
  item menu bahasa → `<Menu.Item as={Button}>` (butuh render-prop Headless UI).
- [x] C5. `Roadmap.jsx` formatter lokal dihapus → `formatDate()` bersama
  (prop `lang` yatim ikut dibuang). C6 ternyata tidak perlu: `fixed inset-0`
  hanya ada di `Components/UI/` dan `Layouts/`, sudah lolos.

Hasil: `architecture.test.js` **14/14 file test hijau**, tanpa pengecualian baru.

### D. Konsistensi Halaman (kepadatan & kartu) — **SELESAI**
Dikerjakan bertahap per modul (dry-run → tulis → diff ditinjau → test/build).
Konversi dilakukan dengan parser JSX (`@babel/parser`), bukan regex, karena
tag JSX multi-baris dan atribut berisi `>`/string mirip tag membuat regex tidak
aman. Skrip sementara dihapus setelah selesai.

- [x] D1. Kelas kartu manual → `<Card>`. **Dashboard 167 → 1** (sisa 1 di
  `Transactions/Print.jsx`, khusus cetak). Total ~130 kartu dikonversi.
  - `<section>`/`<article>` → `<Card as="section"|"article">` (semantik tetap).
  - `<form>` berkartu → `<Card><form>…</form></Card>` (form tetap submit).
  - `<Link>` berkartu → `<Card as={Link}>` (`Access.jsx`, `Payables/Index.jsx`).
  - `Fieldset` berkartu → dibungkus `<Card>` (agar `space-y-3` internal utuh).
  - `EmptyState` diberi prop baru `card` (+6 halaman) alih-alih kelas manual.
  - CTA halaman publik (`Documentation`, `Features`, `Roadmap`) → `<Card>`.
- [x] D2. `space-y-6` → `space-y-4` di `Pages`: **69 → 0** (Dashboard),
  0 sisa di seluruh `Pages` (termasuk `Auth/ResetPassword`, `Profile/*`).
- [x] D3. Padding kartu kini milik `<Card density>`; `p-5`/`p-6` manual dibuang
  saat konversi (body `px-4 py-4`, header `px-4 py-3`).
- [x] D4. Form Create/Edit memakai `<Card>` sebagai satu-satunya panel isi.
- [x] D5. Halaman Show (`Customers`, `Members`) memakai `<Card as="section">`
  sehingga kartu ringkasan/informasi seragam.

Catatan yang sengaja **tidak** diubah:
- `Public/DineMenu`, `DineOrderStatus`, `TransactionDetail`, `Documentation`
  (kartu produk), `Roadmap` (kartu peta jalan), `Welcome`, `Error` — memakai
  palet publik (`dark:bg-slate-800/60`, `dark:border-slate-700`) atau
  translusen (`bg-white/80`) dan tata letak khusus, bukan permukaan dashboard.
- `Transactions/Print.jsx` — tata letak kertas (`print:*`), bukan layar.

### E. Penjaga (agar tidak meluruh lagi) — **SELESAI**
- [x] E1. Test `does not hand-style card surfaces in pages` — menolak resep
  permukaan kartu lengkap (bg putih + border slate + radius di kedua tema).
  Aman terhadap `bg-white/80` (translusen); pengecualian hanya
  `Transactions/Print.jsx` dan `Welcome.jsx`.
- [x] E2. Test `uses the compact vertical rhythm` — menolak `space-y-6` di `Pages`.
- [x] E3. Test `does not format dates or amounts with ad-hoc Intl/toLocaleString`
  — 6 pelanggaran nyata ditemukan & diperbaiki (`Customers`, `Members`,
  `CustomerVouchers`, `PricingRules`, `Kitchen`, `Reports/Sales`) → `formatDate`,
  `formatDateTime`, `formatTime`, `formatNumber`.
- [x] E4. Aturan terdokumentasi di dokumen ini + komentar di test.
- [x] E5. Test `lays filter bars out in one row on desktop` — filter bar
  (ada `SearchInput`/`Field` + `items-end`) wajib: jumlah sel (field + tombol
  submit) **≤** kolom terbanyak, dan baris tunggal baru boleh dimulai pada
  breakpoint sesuai jumlah field: 2 `sm`, 3 `md`, 4–5 `lg`. Pelanggaran awal
  ditemukan 6 (`StockOpnames`, `StockMutations`, `AuditLogs`, `CashierShifts`,
  `PricingRules`, `Receivables`) — semuanya `md:grid-cols-5` sehingga tiap field
  hanya dapat ~106px di 768–1023px dan nilainya terpotong.
- [x] E6. Test yang sama juga menolak grid di `className` milik `<Card>`.
  `Card` merender `className` di cangkang luar lalu membungkus children di
  `<div>` body sendiri, jadi grid di `className` hanya punya **satu** anak dan
  `grid-cols-*`/`items-end` tidak pernah sampai ke field. 6 filter bar
  (`StockOpnames`, `StockMutations`, `PurchaseOrders`, `SupplierReturns`,
  `AuditLogs`, `CashierShifts`) dipindah ke `bodyClassName`.

- [x] E7. Test `gives every filter-bar control the same height and one label` —
  penyebab tampilan "pencarian lebih besar dari yang lain": `SearchInput`
  memaksa `h-11` (44px) sementara `Input`/`Select`/`DateInput`/`Combobox` hanya
  `px-3 py-2` (≈38px). Aturannya sekarang: **primitif pemilik tinggi** —
  kelimanya `h-11` (`Select` `sm` = `h-9`), dan pemanggil dilarang mengulang
  `className="h-11"` (sebelumnya tidak berefek apa-apa). `px-3 py-2` → `px-3 py-0`
  agar tinggi murni dari `h-11`, bukan akumulasi padding. Guard juga menolak
  `SearchInput` berlabel di dalam `Field` berlabel (label tercetak dua kali —
  ditemukan nyata di `AuditLogs`). `inputClassName="h-11"` di 11 file dihapus
  karena nilainya kini identik dengan default.
- [x] E8. Pemakaian POS/touch (`ProductGrid` `h-12`, `CustomerSelect` `h-10`,
  `PosOrderDetails` `h-11`) meng-override tinggi secara eksplisit sehingga
  tidak terpengaruh E7. `Textarea` dan opsi dropdown sengaja dibiarkan
  `px-3 py-2` karena bukan kontrol satu baris.

`architecture.test.js` kini **22 test**, semuanya hijau.

---

## 3b. Normalisasi Form (Fase 1–4)

Audit menemukan bahwa footer form disalin manual di 10 halaman, dan **tidak
satu pun** memakai prop `footer` milik `Card`. Hasilnya padding
(`pt-6 border-slate-100` / `pt-4 border-slate-200` / `mt-6 pt-6` / `px-6 py-4`),
urutan tombol, dan gaya tombol Cancel berbeda antar halaman.

- [x] **F1 — Bug fungsional (kritis).** Delapan file mengimpor `FormButton`
  dari `Components/UI/Button`, yang tidak pernah mengekspornya (hanya
  `default Button`, `buttonStyles`, `IconButton`). Bundler diam-diam
  menghasilkan `undefined`, jadi tombol simpan **tidak dirender sama sekali**
  pada `CrmCampaigns`, `CustomerSegments`, `CustomerVouchers`,
  `PricingRules/Form` dan 4 `Components/PricingRules/*Section`. Kedelapan
  impor diganti ke `Button`. Guard baru
  `only imports names that its UI primitive actually exports` menolak impor
  yang tidak ada di file primitif — diverifikasi dengan mengembalikan bug
  (`FormButton`) lalu memastikan test gagal.
- [x] **F2 — `FormActions`.** Primitif footer tunggal: `border-t`, padding
  seragam, `justify-end`, urutan Cancel → Simpan, dan `flex-col-reverse` di
  mobile agar aksi utama paling dekat jempol. Varian `align="between"` dipakai
  `Settings/Store` yang punya aksi reset di sisi kiri. **14 footer** diseragamkan
  (9 hasil codemod + 4 temuan guard + Outlets yang memakai `variant="ghost"`
  untuk Cancel, satu-satunya di codebase).
- [x] **F3 — `Button as={Link}`.** Prop `as` baru melepas 19 pemakaian
  `<Link className={buttonStyles(...)}>` (dari 71 total di codebase, sisanya
  non-form dan dimigrasi bertahap). Atribut khusus tombol (`type`,
  `disabled`) tidak diteruskan ke anchor; versi `disabled` memakai
  `aria-disabled`.
- [x] **F4 — Tinggi kontrol.** 14 override `h-10` dihapus. Tabel input
  (GoodsReceivings, PurchaseOrders, SalesReturns, StockOpnames, StockTransfers,
  SupplierReturns) kini memakai `<Table density="sm">` — itulah tuas yang benar
  untuk baris rapat, bukan mengecilkan input. Dua override liar (`h-12` di
  `Settings/Target` dan `StockOpnames/Show`) dibuang. Guard
  `never overrides control heights` mengecualikan POS (target jempol) dan
  `Pages/Auth` (input besar sengaja), serta mengabaikan `Textarea`
  (`h-20` = jumlah baris) dan `min-h-*`.
- [x] **F5 — `PageHeader` memiliki margin.** `mb-6` dipindah ke dalam
  komponen. **25** prop `className="mb-6"` dihapus, dan **33** pembungkus
  `<div>` yang hanya ada untuk membawa `mb-6` di-unwrap (link "Kembali" tetap
  sebagai sibling dengan `mb-3` miliknya).
- [x] **F6 — Ritme vertikal.** `space-y-5`/`space-y-6` → `space-y-4` pada
  `<form>`/`<section>`/`<div>` (Login, Register, ForgotPassword,
  ConfirmPassword, StepShell, BrandAppearanceTab, Kitchen/Stations).
  `Roles/Index` mengubah dua pembungkus `mb-4` menjadi `space-y-4` pada form
  modal agar tombol simpan ikut berirama. Daftar prosa di `Public/Roadmap`
  sengaja dikecualikan.

`architecture.test.js` kini **26 test**; total suite **86 test** (14 file),
`npm run build` sukses.

---

## 4. Log Pengerjaan

- **A — Primitif:** `Card`/`PageHeader`/`Table` diberi densitas baru, `Callout`
  dan `SectionTitle` ditambahkan. Test primitif hijau.
- **B — Format:** `format.js` dikunci ke `CURRENCY = IDR`; `setFormatContext()`
  hanya menerima `locale`/`timezone`/`date_format`; `useCurrency()` dihapus;
  setting currency dibuang dari UI, backend, dan database (migration
  `drop_currency_brand_settings`, sudah dijalankan, 0 baris `currency_*` sisa).
- **C — Arsitektur:** akar kegagalan adalah bug path Windows di
  `architecture.test.js` (`path.relative()` → backslash). Diperbaiki lewat
  `rel()`/`isUiPrimitive()`. 2 pelanggaran nyata diperbaiki (tombol mentah →
  `<Button>`/`<IconButton>`/`Menu.Item as={Button}`; formatter lokal `Roadmap`
  → `formatDate()`).
- **D — Konsistensi halaman:** dikerjakan per modul. Kartu manual Dashboard
  **167 → 1**, `space-y-6` di `Pages` **→ 0**. ~130 kartu dikonversi ke `<Card>`
  termasuk `as="section"`, pembungkusan `<form>`, dan `<Card as={Link}>`.
- **E — Penjaga:** 3 test arsitektur baru (kartu manual, `space-y-6`,
  `toLocaleString`) menutup celah yang dulu membuat standar meluruh. Saat
  dijalankan, test ini langsung menemukan 6 pemakaian `toLocaleString` dan
  beberapa kartu manual yang lolos audit awal.

Status akhir: **14/14 file test hijau (architecture 21 test)**, `npm run build`
sukses.

**Pelajaran teknis (Windows):** konversi JSX harus lewat parser
(`@babel/parser`), bukan regex — tag multi-baris dan atribut berisi `>`
membuat stack tag melenceng. Verifikasi hasil dengan parse ulang + hitung
`<Card>`/`</Card>` seimbang sebelum menulis file.

