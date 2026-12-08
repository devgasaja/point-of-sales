# Demo Grosir Makanan Ringan (5 Salesman Aktif)

Data demo sudah terpasang di database `ritelsuma` (MySQL, host `point-of-sales.test`).

## Cara pasang ulang

```bash
# Hanya menambah data salesman di atas data demo yang ada (aditif)
php artisan db:seed --class=SalesmanDemoSeeder --force

# Reset total seluruh data demo (grosir snack + salesman)
php artisan db:seed --class=DemoSeeder --force
```

`SalesmanDemoSeeder` aman dijalankan berulang (semua memakai `updateOrCreate`), tetapi
setiap kali jalan ia **menambah** transaksi & komisi baru.

## Akun login

Semua password: `password`

| Peran | Email | Akses |
| --- | --- | --- |
| Super admin / owner | `arya@gmail.com` | Semua menu, semua outlet |
| Manager | `manager@gmail.com` | Tajurhalang + Cibinong, approve & pay komisi |
| Kasir grosir | `cashier@gmail.com` | POS Grosir Snack Tajurhalang |
| Kasir grosir | `barista@gmail.com`, `barista2@gmail.com` | POS Grosir Snack Cibinong, Bogor Tengah |
| Sales 1 – Agus Setiawan | `sales1@gmail.com` | Grosir Jakarta, area JKT/Bekasi |
| Sales 2 – Rina Marlina | `sales2@gmail.com` | Grosir Bogor, area Bogor/Depok |
| Sales 3 – Dedi Kurniawan | `sales3@gmail.com` | Grosir Bandung |
| Sales 4 – Siti Nurhaliza | `sales4@gmail.com` | Lintas outlet (akun grosir besar) |
| Sales 5 – Rudi Hartono | `sales5@gmail.com` | Grosir Jakarta, area Tangerang |
| Sales nonaktif | `sales6@gmail.com` | Demo filter "nonaktif" saja |

## Skema komisi

| Kode | Salesman | Rate | Target bulan ini |
| --- | --- | --- | --- |
| SLM-01 | Agus Setiawan | 2,50% | Rp 15.000.000 / 120 trx |
| SLM-02 | Rina Marlina | 3,00% | Rp 12.000.000 / 100 trx |
| SLM-03 | Dedi Kurniawan | 2,75% | Rp 9.000.000 / 80 trx |
| SLM-04 | Siti Nurhaliza | 3,25% | Rp 20.000.000 / 150 trx |
| SLM-05 | Rudi Hartono | 2,00% | Rp 8.000.000 / 70 trx |

Salesman login dengan role `cashier` + izin `salesmen-access` dan
`salesman-commissions-access`, sehingga bisa melihat halaman komisi/laporan tetapi
**tidak** bisa membuat, mengedit, atau mengubah status komisi.

## Katalog produk (khusus grosir snack)

Tidak ada lagi menu cafe. Seluruh katalog berisi produk grosir makanan ringan:

| Kategori | Isi | Jumlah SKU |
| --- | --- | --- |
| Snack | Keripik kentang, snack ekstrusi (KOP-0001 … 0009) | 9 |
| Minuman | Air mineral, teh kemasan, kopi sachet, isotonik (NCP-0001 … 0006) | 6 |
| Biskuit & Wafer | Biskuit, wafer, cookies kemasan (SNK-0001 … 0006) | 6 |
| Camilan Tradisional | Kerupuk, makaroni, basreng, emping (MKN-0001 … 0007) | 7 |
| Permen & Jelly | Permen, gummy, cokelat batang (DSR-0001 … 0004) | 4 |
| Kemasan & Bahan Baku | Kardus, lakban, plastik, sembako tambahan (BBK-0001 … 0012) | 12 |
| Sembako & Paket | Paket grosir siap jual (RTL-0001 … 0003) | 3 |

Total 47 SKU. Harga jual diset dalam satuan grosir (per dus/renceng/pak) sehingga nilai
transaksi salesman realistis. Contoh: `SNK-0003 Oreo 133g` per dus Rp 118.000,
`NCP-0002 Teh Pucuk 350ml` per dus Rp 65.000.

Outlet demo: **Gudang Pusat Grosir Snack** (non-POS) + **Grosir Snack Tajurhalang**,
**Cibinong**, **Bogor Tengah** (POS aktif) + 3 outlet salesman **GRS-JKT**, **GRS-BGR**,
**GRS-BDG**.

Pelanggan demo berupa warung/toko/kios, mis. `Warung Bu Andi`, `Toko Eko Grosir`,
`CV Gina Snack Distribusi`, `Minimarket Sentul Jaya`.

## Alur demo yang disarankan

1. Login `arya@gmail.com` → menu **Salesman** → lihat 5 aktif + 1 nonaktif.
2. Menu **Komisi** → approve dan pay sebagian komisi (status awal: 2 pending, 4 approved, 2 paid).
3. Menu **Laporan** → bandingkan pencapaian omzet vs target per salesman.
4. Login `sales1@gmail.com` → buka **Komisi** → hanya bisa melihat, tombol aksi tidak tersedia.
5. Login `sales1@gmail.com` lalu buka POS → shift sudah terbuka, pilih salesman di
   dropdown → checkout → komisi baru muncul sebagai pending.
6. Menu **Produk** → tunjukkan katalog grosir: harga per dus, konversi satuan
   (pcs/dus/karton), dan paket grosir komposit (`RTL-0001` memotong stok kardus,
   paper bag, dan stiker).

## Catatan

- Shift kasir dibiarkan **terbuka** untuk semua akun supaya POS langsung bisa dipakai.
- Outlet salesman = outlet tempat ia tercatat; dropdown POS memakai relasi outlet
  agar salesman hanya muncul di outlet yang sesuai (SLM-04 muncul di semua outlet).
- Penjualan grosir salesman memakai SKU camilan grosir (SNK-0001 … 0006, NCP-0006).
- Modifier demo memakai konteks grosir: `Ukuran Kemasan`, `Suhu Penyajian`,
  `Varian Rasa`, `Pilihan Kemasan Ekstra`, `Bonus Grosir`, `Tipe Grosir`.
- Kitchen station per outlet: **Packing**, **Gudang Kering**, **Minuman**.
