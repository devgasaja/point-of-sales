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
SMOKE_URL=https://staging.example.com \
  ./deploy/restore-backup.sh storage/app/backups/backup-XXXX.sql.gz --yes
```

Uji di staging, **bukan** di produksi. Script ini membuat safety backup
otomatis sebelum menimpa database.

`SMOKE_URL` opsional; bila kosong dipakai `config('app.url')`.

**Exit code** membedakan dua jenis kegagalan:

| Exit | Arti | Tindakan |
|---|---|---|
| `0` | Restore sukses, situs menjawab | — |
| `1` | Restore gagal (dump rusak / `mysql` error) | Situs sudah otomatis `up`. Pulihkan dari safety backup yang dicetak di log. |
| `2` | Restore sukses, smoke check tidak bisa menghubungi situs | Periksa nginx/php-fpm; data sudah benar. |

Script selalu menjalankan `php artisan up`, termasuk saat restore gagal, agar
situs tidak tertinggal dalam maintenance mode.

> ✅ **Sudah diuji** (2026-12-09) terhadap MySQL 8.4: restore dari backup nyata
> memulihkan baris yang dihapus, aplikasi kembali live, dan ketiga exit code
> (0/1/2) terverifikasi. Uji ulang di staging setelah perubahan skema besar.

---

## 2. Deploy & Rollback (atomic release)

Deploy memakai **release directory + symlink**, bukan pull langsung ke folder
aplikasi. Alasannya: `composer install` atau `npm run build` yang gagal di
folder live meninggalkan situs setengah terupdate tanpa jalan pulang.

```
/var/www/ritel/
  releases/20260119-101500/   # satu folder per deploy
  shared/.env                 # dipakai bersama semua release
  shared/storage/             # upload, log, backup
  current -> releases/...     # symlink yang di-serve nginx
```

Deploy:

```bash
APP_DIR=/var/www/ritel REPO_URL=git@github.com:org/ritel.git \
  ./deploy/deploy.sh main
```

Yang dilakukan script:

1. clone release baru ke folder bertimestamp (folder live tidak disentuh),
2. symlink `.env` + `storage` dari `shared/`,
3. `composer install --no-dev`, `npm ci`, `npm run build`,
4. cache config/route/view/event,
5. `migrate --force` — **sebelum** symlink dipindah, karena migrasi bersifat
   additive sehingga release lama tetap jalan dengan skema baru,
6. pindahkan symlink `current` secara atomik (`mv -Tf`),
7. `queue:restart` lalu smoke check HTTP 200,
8. simpan 5 release terakhir (`KEEP_RELEASES`).

Rollback (satu perintah, tanpa build ulang):

```bash
./deploy/rollback.sh                 # ke release sebelumnya
./deploy/rollback.sh 20260119-101500 # ke release tertentu
```

Rollback **tidak** membatalkan migrasi. Karena itu migrasi wajib additive:
jangan `dropColumn`/rename kolom di release yang sama dengan perubahan kode
yang memakainya — hapus kolomnya satu release kemudian.

Bila smoke check gagal, `deploy.sh` otomatis memanggil `rollback.sh`.

---

## 3. Proses Latar (Supervisor)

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

## 4. Konsistensi Stok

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

## 5. Nomor Invoice

`transactions.invoice` memiliki **unique index** sejak migrasi
`2026_12_06_000001`. Nomor dibuat oleh `App\Support\InvoiceNumber` yang
memastikan tidak ada tabrakan. Migrasi tersebut otomatis mengganti nama
invoice duplikat lama (suffix `-DUP1`, `-DUP2`) sebelum indeks dipasang.

---

## 6. Rutinitas Pemeliharaan

| Frekuensi | Tindakan |
|---|---|
| Harian | Cek `storage/logs/` untuk error; pastikan backup 03:00 terbentuk |
| Mingguan | `sudo supervisorctl status` — kedua proses `RUNNING` |
| Bulanan | Uji restore di staging; tinjau hasil `inventory:reconcile` |
| Bulanan | Salin backup ke lokasi off-site; uji koneksi |
| Per rilis | `php artisan test` hijau di CI sebelum deploy |
