# Modul Salesman

Salesman adalah entitas master terpisah (bukan `User`), dengan relasi opsional `user_id`
bila salesman juga login ke aplikasi.

## Skema

| Tabel | Keterangan |
| --- | --- |
| `salesmen` | `code` (unik), `name`, `phone`, `email`, `user_id`, `outlet_id` (null = semua outlet), `commission_percent`, `is_active`, `notes` |
| `salesman_targets` | Target per periode `YYYY-MM`; unik pada (`salesman_id`, `period`) |
| `salesman_commissions` | Satu baris per (salesman, transaksi); unik pada (`salesman_id`, `transaction_id`) |
| `transactions.salesman_id` | Nullable — transaksi tanpa salesman tetap sah |

## Aturan komisi

- Komisi = **persen dari `grand_total`**, rate diambil dari `salesmen.commission_percent` saat transaksi terjadi.
- `commission_percent` dan `base_amount` **disnapshot** ke `salesman_commissions`, sehingga mengubah
  rate salesman tidak mengubah histori komisi.
- Pembulatan ke bawah (`floor`) ke rupiah penuh.
- Rate `0` → tidak ada baris komisi dibuat.

## Alur status

```
pending ──approve──> approved ──pay──> paid
   └──────────────pay──────────────┘
        (pending/approved) ──void──> cancelled
```

## Titik integrasi

`CheckoutService::execute()` memanggil `SalesmanCommissionService::recordForTransaction()`
di dalam DB transaction yang sama setelah `Transaction::create()`. Bila checkout gagal,
komisi ikut rollback — tidak ada komisi tanpa penjualan.

Idempotensi: `recordForTransaction()` mengembalikan baris yang sudah ada bila
(`salesman_id`, `transaction_id`) sudah tercatat, sehingga retry checkout maupun
sinkronisasi offline tidak menggandakan komisi.

## Permission

| Permission | Cakupan |
| --- | --- |
| `salesmen-access` | Lihat daftar salesman |
| `salesmen-create` / `salesmen-edit` / `salesmen-delete` | CRUD salesman |
| `salesman-commissions-access` | Lihat komisi & laporan |
| `salesman-commissions-approve` | Setujui komisi |
| `salesman-commissions-pay` | Tandai komisi dibayar |
| `salesman-targets-manage` | Atur target bulanan |

Role `manager` otomatis mendapat semua permission di atas.

## Endpoint

Web (`dashboard/*`): `salesmen.index|create|store|edit|update|destroy`, `salesmen.commissions`
(+ `.approve`, `.pay`), `salesmen.report`, `salesmen.targets.store|destroy`.

API (`/api/v1`): `apiResource salesmen`, `GET salesmen/{id}/summary?period=YYYY-MM`,
`PUT salesmen/{id}/targets`, `GET salesman-commissions`, `POST salesman-commissions/approve|pay`.

## Halaman

`resources/js/Pages/Dashboard/Salesmen/{Index,Create,Edit,Form,Commissions,Report}.jsx`

Kasir: dropdown salesman opsional di `Components/POS/SalesmanSelect.jsx`, terhubung lewat
`usePosCheckout` → `CheckoutContext::salesmanId` → `transactions.salesman_id`.
