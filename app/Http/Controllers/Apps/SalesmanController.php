<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Salesman\SalesmanRequest;
use App\Http\Requests\Salesman\SalesmanTargetRequest;
use App\Models\Outlet;
use App\Models\Salesman;
use App\Models\SalesmanCommission;
use App\Models\SalesmanTarget;
use App\Models\User;
use App\Services\SalesmanCommissionService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SalesmanController extends Controller
{
    public function __construct(
        private readonly SalesmanCommissionService $commissionService,
    ) {}

    public function index()
    {
        $salesmen = Salesman::query()
            ->search(request()->search)
            ->with('outlet:id,name')
            ->withCount('transactions')
            ->when(request()->status === 'active', fn ($q) => $q->where('is_active', true))
            ->when(request()->status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->orderBy('name')
            ->paginate($this->perPage())
            ->withQueryString();

        return Inertia::render('Dashboard/Salesmen/Index', [
            'salesmen' => $salesmen,
            'filters' => [
                'search' => request()->search,
                'status' => request()->status,
            ],
        ]);
    }

    public function create()
    {
        return Inertia::render('Dashboard/Salesmen/Create', [
            'outlets' => $this->outletOptions(),
            'users' => $this->userOptions(),
        ]);
    }

    public function store(SalesmanRequest $request)
    {
        Salesman::create($request->validated());

        return redirect()->route('salesmen.index')->with('success', 'Salesman berhasil ditambahkan.');
    }

    public function edit(Salesman $salesman)
    {
        return Inertia::render('Dashboard/Salesmen/Edit', [
            'salesman' => $salesman->only([
                'id', 'code', 'name', 'phone', 'email', 'user_id',
                'outlet_id', 'commission_percent', 'is_active', 'notes',
            ]),
            'outlets' => $this->outletOptions(),
            'users' => $this->userOptions(),
        ]);
    }

    public function update(SalesmanRequest $request, Salesman $salesman)
    {
        $salesman->update($request->validated());

        return redirect()->route('salesmen.index')->with('success', 'Salesman berhasil diperbarui.');
    }

    public function destroy(Salesman $salesman)
    {
        if ($salesman->transactions()->exists()) {
            return back()->with('error', 'Salesman sudah memiliki transaksi, nonaktifkan saja agar histori tetap utuh.');
        }

        $salesman->delete();

        return back()->with('success', 'Salesman berhasil dihapus.');
    }

    /**
     * Daftar komisi dengan filter periode / salesman / status.
     */
    public function commissions()
    {
        $period = request()->period ?: now()->format('Y-m');

        $commissions = SalesmanCommission::query()
            ->with(['salesman:id,name,code', 'transaction:id,invoice,grand_total,created_at'])
            ->when(request()->salesman_id, fn ($q, $id) => $q->where('salesman_id', $id))
            ->when(request()->status, fn ($q, $status) => $q->where('status', $status))
            ->when($period !== 'all', fn ($q) => $q->where('period', $period))
            ->latest('id')
            ->paginate($this->perPage())
            ->withQueryString();

        return Inertia::render('Dashboard/Salesmen/Commissions', [
            'commissions' => $commissions,
            'salesmen' => Salesman::active()->orderBy('name')->get(['id', 'name', 'code']),
            'filters' => [
                'period' => $period,
                'salesman_id' => request()->salesman_id,
                'status' => request()->status,
            ],
            'totals' => [
                'pending' => (int) SalesmanCommission::where('period', $period)->where('status', 'pending')->sum('commission_amount'),
                'approved' => (int) SalesmanCommission::where('period', $period)->where('status', 'approved')->sum('commission_amount'),
                'paid' => (int) SalesmanCommission::where('period', $period)->where('status', 'paid')->sum('commission_amount'),
            ],
        ]);
    }

    public function approveCommissions(Request $request)
    {
        $data = $request->validate(['ids' => ['required', 'array'], 'ids.*' => ['integer']]);

        $count = $this->commissionService->approve($data['ids'], $request->user()->id);

        return back()->with('success', "{$count} komisi disetujui.");
    }

    public function payCommissions(Request $request)
    {
        $data = $request->validate(['ids' => ['required', 'array'], 'ids.*' => ['integer']]);

        $count = $this->commissionService->pay($data['ids'], $request->user()->id);

        return back()->with('success', "{$count} komisi ditandai sudah dibayar.");
    }

    /**
     * Laporan performa salesman per periode.
     */
    public function report()
    {
        $period = request()->period ?: now()->format('Y-m');

        $salesmen = Salesman::query()
            ->when(request()->salesman_id, fn ($q, $id) => $q->where('id', $id))
            ->orderBy('name')
            ->get();

        $rows = $salesmen
            ->map(fn (Salesman $salesman) => $this->commissionService->summary($salesman, $period))
            ->sortByDesc('omzet')
            ->values();

        return Inertia::render('Dashboard/Salesmen/Report', [
            'rows' => $rows,
            'salesmen' => Salesman::orderBy('name')->get(['id', 'name', 'code']),
            'filters' => [
                'period' => $period,
                'salesman_id' => request()->salesman_id,
            ],
            'totals' => [
                'omzet' => (int) $rows->sum('omzet'),
                'transaction_count' => (int) $rows->sum('transaction_count'),
                'commission_total' => (int) $rows->sum('commission_total'),
                'commission_paid' => (int) $rows->sum('commission_paid'),
            ],
        ]);
    }

    /**
     * Simpan / perbarui target bulanan seorang salesman.
     */
    public function storeTarget(SalesmanTargetRequest $request, Salesman $salesman)
    {
        $data = $request->validated();

        SalesmanTarget::updateOrCreate(
            ['salesman_id' => $salesman->id, 'period' => $data['period']],
            [
                'target_amount' => $data['target_amount'],
                'target_transactions' => $data['target_transactions'] ?? null,
            ],
        );

        return back()->with('success', 'Target salesman berhasil disimpan.');
    }

    public function destroyTarget(Salesman $salesman, SalesmanTarget $target)
    {
        abort_if($target->salesman_id !== $salesman->id, 404);

        $target->delete();

        return back()->with('success', 'Target salesman berhasil dihapus.');
    }

    private function outletOptions()
    {
        return Outlet::query()->orderBy('name')->get(['id', 'name']);
    }

    private function userOptions()
    {
        return User::query()->orderBy('name')->get(['id', 'name']);
    }
}
