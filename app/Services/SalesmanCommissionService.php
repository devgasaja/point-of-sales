<?php

namespace App\Services;

use App\Models\Salesman;
use App\Models\SalesmanCommission;
use App\Models\Transaction;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class SalesmanCommissionService
{
    /**
     * Catat komisi untuk sebuah transaksi.
     *
     * Idempoten: transaksi yang sudah punya baris komisi dilewati, sehingga retry
     * checkout maupun sinkronisasi offline tidak menggandakan komisi.
     */
    public function recordForTransaction(Transaction $transaction): ?SalesmanCommission
    {
        if (! $transaction->salesman_id) {
            return null;
        }

        $salesman = Salesman::query()->find($transaction->salesman_id);

        if (! $salesman) {
            return null;
        }

        $percent = (float) $salesman->commission_percent;

        if ($percent <= 0) {
            return null;
        }

        $existing = SalesmanCommission::query()
            ->where('salesman_id', $salesman->id)
            ->where('transaction_id', $transaction->id)
            ->first();

        if ($existing) {
            return $existing;
        }

        $baseAmount = (int) $transaction->grand_total;
        $baseDate = $transaction->created_at instanceof CarbonInterface
            ? $transaction->created_at
            : now();

        return SalesmanCommission::create([
            'salesman_id' => $salesman->id,
            'transaction_id' => $transaction->id,
            'base_amount' => $baseAmount,
            'commission_percent' => $percent,
            'commission_amount' => $this->calculate($baseAmount, $percent),
            'period' => $baseDate->format('Y-m'),
            'status' => SalesmanCommission::STATUS_PENDING,
        ]);
    }

    /**
     * Komisi dibulatkan ke rupiah penuh, ke bawah, agar tidak melebihi nilai riil.
     */
    public function calculate(int $baseAmount, float $percent): int
    {
        if ($baseAmount <= 0 || $percent <= 0) {
            return 0;
        }

        return (int) floor($baseAmount * $percent / 100);
    }

    /**
     * Setujui komisi (batch). Hanya baris berstatus pending yang diproses.
     *
     * @param  array<int, int>  $ids
     */
    public function approve(array $ids, int $userId): int
    {
        return SalesmanCommission::query()
            ->whereIn('id', $ids)
            ->where('status', SalesmanCommission::STATUS_PENDING)
            ->update([
                'status' => SalesmanCommission::STATUS_APPROVED,
                'approved_at' => now(),
                'approved_by' => $userId,
                'updated_at' => now(),
            ]);
    }

    /**
     * Tandai komisi sudah dibayar ke salesman (batch).
     *
     * @param  array<int, int>  $ids
     */
    public function pay(array $ids, int $userId): int
    {
        return SalesmanCommission::query()
            ->whereIn('id', $ids)
            ->whereIn('status', [SalesmanCommission::STATUS_PENDING, SalesmanCommission::STATUS_APPROVED])
            ->update([
                'status' => SalesmanCommission::STATUS_PAID,
                'paid_at' => now(),
                'paid_by' => $userId,
                'updated_at' => now(),
            ]);
    }

    /**
     * Batalkan komisi milik transaksi yang di-void / dibatalkan.
     */
    public function cancelForTransaction(Transaction $transaction): int
    {
        return SalesmanCommission::query()
            ->where('transaction_id', $transaction->id)
            ->whereIn('status', [SalesmanCommission::STATUS_PENDING, SalesmanCommission::STATUS_APPROVED])
            ->update([
                'status' => SalesmanCommission::STATUS_CANCELLED,
                'updated_at' => now(),
            ]);
    }

    /**
     * Ringkasan performa satu salesman pada satu periode (YYYY-MM).
     *
     * @return array<string, mixed>
     */
    public function summary(Salesman $salesman, string $period): array
    {
        [$start, $end] = $this->periodBounds($period);

        $transactionAgg = DB::table('transactions')
            ->where('salesman_id', $salesman->id)
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw('COUNT(*) as trx_count, COALESCE(SUM(grand_total), 0) as omzet')
            ->first();

        $commissionAgg = DB::table('salesman_commissions')
            ->where('salesman_id', $salesman->id)
            ->where('period', $period)
            ->where('status', '!=', SalesmanCommission::STATUS_CANCELLED)
            ->selectRaw("
                COALESCE(SUM(commission_amount), 0) as total,
                COALESCE(SUM(CASE WHEN status = 'pending' THEN commission_amount ELSE 0 END), 0) as pending,
                COALESCE(SUM(CASE WHEN status = 'approved' THEN commission_amount ELSE 0 END), 0) as approved,
                COALESCE(SUM(CASE WHEN status = 'paid' THEN commission_amount ELSE 0 END), 0) as paid
            ")
            ->first();

        $target = $salesman->targets()->where('period', $period)->first();
        $targetAmount = (int) ($target->target_amount ?? 0);
        $omzet = (int) ($transactionAgg->omzet ?? 0);

        return [
            'salesman_id' => $salesman->id,
            'salesman_name' => $salesman->name,
            'salesman_code' => $salesman->code,
            'period' => $period,
            'transaction_count' => (int) ($transactionAgg->trx_count ?? 0),
            'omzet' => $omzet,
            'target_amount' => $targetAmount,
            'target_transactions' => $target?->target_transactions,
            'achievement_percent' => $targetAmount > 0
                ? round($omzet / $targetAmount * 100, 2)
                : null,
            'commission_percent' => (float) $salesman->commission_percent,
            'commission_total' => (int) ($commissionAgg->total ?? 0),
            'commission_pending' => (int) ($commissionAgg->pending ?? 0),
            'commission_approved' => (int) ($commissionAgg->approved ?? 0),
            'commission_paid' => (int) ($commissionAgg->paid ?? 0),
        ];
    }

    /**
     * Batas awal & akhir periode (YYYY-MM) sebagai timestamp.
     *
     * @return array{0: \Carbon\Carbon, 1: \Carbon\Carbon}
     */
    public function periodBounds(string $period): array
    {
        $start = \Carbon\Carbon::createFromFormat('Y-m', $period)->startOfMonth();

        return [$start, $start->copy()->endOfMonth()];
    }
}
