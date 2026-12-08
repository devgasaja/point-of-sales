<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Salesman\SalesmanRequest;
use App\Http\Requests\Salesman\SalesmanTargetRequest;
use App\Http\Resources\SalesmanResource;
use App\Http\Traits\ApiResponder;
use App\Models\Salesman;
use App\Models\SalesmanCommission;
use App\Models\SalesmanTarget;
use App\Services\SalesmanCommissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalesmanController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly SalesmanCommissionService $commissionService,
    ) {}

    /**
     * GET /api/v1/salesmen
     */
    public function index(Request $request): JsonResponse
    {
        $salesmen = Salesman::query()
            ->search($request->string('search')->toString())
            ->with('outlet:id,name')
            ->when($request->boolean('active_only'), fn ($q) => $q->where('is_active', true))
            ->forOutlet($request->integer('outlet_id') ?: null)
            ->orderBy('name')
            ->paginate($this->perPage());

        return $this->paginated($salesmen, SalesmanResource::collection($salesmen));
    }

    /**
     * POST /api/v1/salesmen
     */
    public function store(SalesmanRequest $request): JsonResponse
    {
        $salesman = Salesman::create($request->validated());

        return $this->created(new SalesmanResource($salesman), 'Salesman berhasil dibuat');
    }

    /**
     * GET /api/v1/salesmen/{salesman}
     */
    public function show(Salesman $salesman): JsonResponse
    {
        $salesman->load('outlet:id,name');

        return $this->ok(new SalesmanResource($salesman));
    }

    /**
     * PUT /api/v1/salesmen/{salesman}
     */
    public function update(SalesmanRequest $request, Salesman $salesman): JsonResponse
    {
        $salesman->update($request->validated());

        return $this->ok(new SalesmanResource($salesman), 'Salesman berhasil diperbarui');
    }

    /**
     * DELETE /api/v1/salesmen/{salesman}
     */
    public function destroy(Salesman $salesman): JsonResponse
    {
        if ($salesman->transactions()->exists()) {
            return $this->error('Salesman sudah memiliki transaksi dan tidak bisa dihapus.', 422);
        }

        $salesman->delete();

        return $this->noContent();
    }

    /**
     * GET /api/v1/salesmen/{salesman}/summary?period=YYYY-MM
     */
    public function summary(Request $request, Salesman $salesman): JsonResponse
    {
        $period = $request->string('period')->toString() ?: now()->format('Y-m');

        return $this->ok($this->commissionService->summary($salesman, $period));
    }

    /**
     * GET /api/v1/salesmen/commissions?period=YYYY-MM&status=pending
     */
    public function commissions(Request $request): JsonResponse
    {
        $period = $request->string('period')->toString() ?: now()->format('Y-m');

        $commissions = SalesmanCommission::query()
            ->with('transaction:id,invoice,grand_total,created_at')
            ->when($request->integer('salesman_id'), fn ($q, $id) => $q->where('salesman_id', $id))
            ->when($request->string('status')->toString(), fn ($q, $status) => $q->where('status', $status))
            ->when($period !== 'all', fn ($q) => $q->where('period', $period))
            ->latest('id')
            ->paginate($this->perPage());

        return $this->paginated($commissions, $commissions->through(fn (SalesmanCommission $c) => [
            'id' => $c->id,
            'salesman_id' => $c->salesman_id,
            'transaction_id' => $c->transaction_id,
            'invoice' => $c->transaction?->invoice,
            'base_amount' => $c->base_amount,
            'commission_percent' => (float) $c->commission_percent,
            'commission_amount' => $c->commission_amount,
            'period' => $c->period,
            'status' => $c->status,
            'approved_at' => $c->approved_at?->toIso8601String(),
            'paid_at' => $c->paid_at?->toIso8601String(),
        ]));
    }

    /**
     * POST /api/v1/salesmen/commissions/approve
     */
    public function approveCommissions(Request $request): JsonResponse
    {
        $data = $request->validate(['ids' => ['required', 'array'], 'ids.*' => ['integer']]);

        $count = $this->commissionService->approve($data['ids'], $request->user()->id);

        return $this->ok(['updated' => $count], "{$count} komisi disetujui");
    }

    /**
     * POST /api/v1/salesmen/commissions/pay
     */
    public function payCommissions(Request $request): JsonResponse
    {
        $data = $request->validate(['ids' => ['required', 'array'], 'ids.*' => ['integer']]);

        $count = $this->commissionService->pay($data['ids'], $request->user()->id);

        return $this->ok(['updated' => $count], "{$count} komisi ditandai dibayar");
    }

    /**
     * PUT /api/v1/salesmen/{salesman}/targets
     */
    public function storeTarget(SalesmanTargetRequest $request, Salesman $salesman): JsonResponse
    {
        $data = $request->validated();

        $target = SalesmanTarget::updateOrCreate(
            ['salesman_id' => $salesman->id, 'period' => $data['period']],
            [
                'target_amount' => $data['target_amount'],
                'target_transactions' => $data['target_transactions'] ?? null,
            ],
        );

        return $this->ok($target->only(['period', 'target_amount', 'target_transactions']), 'Target salesman disimpan');
    }
}
