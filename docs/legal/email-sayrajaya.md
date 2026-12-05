# Draft: Permintaan Konfirmasi Kontribusi — Sayrajaya

File ini berisi draft email untuk meminta konfirmasi tertulis atas commit
`389aae2` ("update from file manager", 2025-12-30). Setelah balasan diterima,
simpan buktinya (PDF/email) dan ubah baris `Status:` pada `NOTICE`.

---

## Email

**Kepada:** sayrajaya@gmail.com
**Subjek:** Konfirmasi kontribusi kode — repositori RitelSuma (point-of-sales)

---

Halo Sayrajaya,

Saya Arya Dwi Putra, maintainer proyek **RitelSuma** (sebelumnya dikenal sebagai
*aplikasi point of sales*) di <https://github.com/aryadwiputra/point-of-sales>.

Saya sedang merapikan catatan provenance dan lisensi proyek. Dalam riwayat
repositori terdapat satu commit atas nama Anda:

- Commit: `389aae2`
- Tanggal: 30 Desember 2025
- Pesan: *"update from file manager"*
- File: `.htaccess`, `resources/views/pdf/invoice.blade.php`,
  `resources/views/pdf/shipping_label.blade.php`, dan cache font dompdf

Saya ingin memastikan status kontribusi ini tercatat dengan benar. Mohon
konfirmasi salah satu dari dua hal berikut, mana yang sesuai:

**(A)** Commit tersebut saya buat sendiri sebagai bagian dari pekerjaan saya
untuk proyek ini, dan saya tidak keberatan proyek ini dilisensikan ulang
(termasuk untuk lisensi komersial) di kemudian hari.

**(B)** Commit tersebut saya buat atas nama/instruksi Arya Dwi Putra sebagai
bagian dari pekerjaan deployment, sehingga hak ciptanya tetap berada pada
Arya Dwi Putra.

Cukup balas dengan "Saya konfirmasi opsi A" atau "Saya konfirmasi opsi B"
beserta nama lengkap Anda. Tidak ada tindakan lain yang diperlukan — ini
semata-mata untuk kelengkapan dokumentasi proyek.

Terima kasih atas waktunya, dan terima kasih atas bantuan Anda pada proyek ini.

Salam,
**Arya Dwi Putra**
Maintainer RitelSuma
<https://ritel.edusuma.id> · <https://github.com/aryadwiputra/point-of-sales>

---

## Catatan internal (jangan dikirim)

- Jika balasan **(A)** atau **(B)** diterima → risiko tertutup. Update `NOTICE`
  menjadi `Status: clarified` dan simpan bukti di `docs/legal/`.
- Jika **tidak ada balasan** dalam 14 hari → kirim satu follow-up. Jika tetap
  tidak ada balasan, `.htaccess` saat ini sudah ditulis ulang sepenuhnya
  (komentar + format) dan berisi boilerplate Apache yang fungsional, sehingga
  risiko klaim hak cipta sangat kecil. Catat upaya komunikasi di `NOTICE`.
- Jika balasan menolak → ganti `.htaccess` dengan konfigurasi yang ditulis
  sendiri dari dokumentasi Laravel/Apache, tanpa melihat versi lama.
