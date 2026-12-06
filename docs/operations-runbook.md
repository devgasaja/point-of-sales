# Operations Runbook — Ritel POS

Panduan operasional untuk menjaga aplikasi tetap sehat dalam pemakaian jangka
panjang. Bagian ini **bukan** dokumentasi fitur, melainkan hal-hal yang harus
dijaga agar data toko tidak hilang dan proses latar tetap berjalan.

---

## 1. Backup Database

Perintah: `php artisan backup:database --verify --keep=30`

| Aspek | Keterangan |
|---|---|
| Lokasi | `storage/app/backups/backup-YYYY-MM-DD_HHMMSS.sql.gz` |
| Jadwal | Setiap hari pukul **03:00** (lihat `routes/console.php`) |
| Retensi | 30 backup terakhir (otomatis dipangkas) |
| Verifikasi | `--verify` menolak backup yang kosong/rusak |
| Format | `mysqldump --single-transaction` (konsisten tanpa mengunci tabel) |

Backup dianggap **gagal** (exit code ≠ 0) bila file < 1 KB atau tidak bisa
dibaca kembali. Ini disengaja: backup kosong yang tampak berhasil lebih
berbahaya daripada tidak ada backup sama sekali.

> ⚠️ Backup di server yang sama **bukan** pengaman dari kerusakan disk.
> Salin minimal harian ke lokasi lain (`rclone`, S3, atau `scp` ke server kedua).

### Menguji backup (wajib, minimal sebulan sekali)

Backup yang belum pernah di-restore belum terbukti bisa dipakai:

```bash
./deploy/restore-backup.sh storage/app/backups/backup-XXXX.sql.gz --yes
```

Uji di staging, **bukan** di produksi. Script ini membuat safety backup
otomatis sebelum menimpa database.

---

## 2. Proses Latar (Supervisor)

Dua proses wajib hidup di VPS:

| Program | Fungsi | Bila mati |
|---|---|---|
| `ritel-queue-worker` | Kirim WhatsApp, job antrian | Job menumpuk diam-diam |
| `ritel-scheduler` | Backup, rekonsiliasi stok, CRM, reorder | **Backup & laporan berhenti tanpa error** |

```bash
sudo cp deploy/supervisor/*.conf /etc/supervisor/conf.d/
sudo supervisorctl reread && sudo supervisorctl update
sudo supervisorctl status
```

Pemantauan: `php artisan queue:monitor default --max=100` dijadwalkan tiap 15
menit dan menulis peringatan ke log bila antrian macet.

---

## 3. Konsistensi Stok

`products.stock` adalah **total global** (denormalisasi), sedangkan stok per
gudang ada di tabel pivot `product_warehouse`. Keduanya seharusnya selalu sama.

```bash
php artisan inventory:reconcile          # laporan saja (dijadwalkan harian)
php artisan inventory:reconcile --fix    # samakan ke total per-gudang
```

Perintah ini dijadwalkan pukul **03:30** dalam mode laporan. Bila muncul
selisih, jangan langsung `--fix` — telusuri dulu apakah ada transaksi yang
menyimpang, karena `--fix` akan menimpa `products.stock` dengan total pivot.

---

## 4. Nomor Invoice

`transactions.invoice` memiliki **unique index** sejak migrasi
`2026_12_06_000001`. Nomor dibuat oleh `App\Support\InvoiceNumber` yang
memastikan tidak ada tabrakan. Migrasi tersebut otomatis mengganti nama
invoice duplikat lama (suffix `-DUP1`, `-DUP2`) sebelum indeks dipasang.

---

## 5. Rutinitas Pemeliharaan

| Frekuensi | Tindakan |
|---|---|
| Harian | Cek `storage/logs/` untuk error; pastikan backup 03:00 terbentuk |
| Mingguan | `sudo supervisorctl status` — kedua proses `RUNNING` |
| Bulanan | Uji restore di staging; tinjau hasil `inventory:reconcile` |
| Bulanan | Salin backup ke lokasi off-site; uji koneksi |
| Per rilis | `php artisan test` hijau di CI sebelum deploy |
