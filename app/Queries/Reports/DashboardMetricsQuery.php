<?php

namespace App\Queries\Reports;

use App\Models\CashierShift;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Profit;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Services\CashierShiftService;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Builds every figure the dashboard renders.
 *
 * Moved out of DashboardController per ADR 0001: controllers resolve the
 * request and hand it to a Query; they do not hold query building or `DB::`
 * calls.
 */
class DashboardMetricsQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
        private readonly CashierShiftService $cashierShiftService,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function forRequest(Request $request): array
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $activeOutlet = $this->outletAccessService->activeOutlet($request);

        if ($activeOutlet) {
            $warehouseIds = $this->outletAccessService->warehousesFor($request->user())
                ->where('outlet_id', $activeOutlet->id)
                ->pluck('id');
        }

        // Single-outlet installs still carry rows written before warehouses
        // existed (null warehouse_id); they must count towards the dashboard.
        $includeLegacy = Outlet::active()->count() <= 1;

        $scope = fn ($query, $column = 'warehouse_id') => $query->where(function ($q) use ($warehouseIds, $includeLegacy, $column) {
            $q->whereIn($column, $warehouseIds);
            if ($includeLegacy) {
                $q->orWhereNull($column);
            }
        });

        $scopeTransactions = fn ($query) => $scope($query);
        $scopeProfits = fn ($query) => $query->whereHas('transaction', fn ($q) => $scope($q));
        $scopeDetails = fn ($query) => $query->whereHas('transaction', fn ($q) => $scope($q));

        $todayStart = Carbon::today()->startOfDay();
        $todayEnd = Carbon::today()->endOfDay();
        $monthStart = Carbon::now()->startOfMonth();
        $monthEnd = Carbon::now()->endOfMonth();

        $totals = [
            'totalCategories' => Category::count(),
            'totalProducts' => Product::count(),
            'totalTransactions' => $scopeTransactions(Transaction::query())->count(),
            'totalCustomers' => Customer::count(),
            'totalRevenue' => (int) $scopeTransactions(Transaction::query())->sum('grand_total'),
            'totalProfit' => (int) $scopeProfits(Profit::query())->sum('total'),
            'averageOrder' => (int) round($scopeTransactions(Transaction::query())->avg('grand_total') ?? 0),
        ];

        $todayTransactions = $scopeTransactions(
            Transaction::where('created_at', '>=', $todayStart)->where('created_at', '<=', $todayEnd)
        )->count();

        $todaySales = $scopeTransactions(
            Transaction::where('created_at', '>=', $todayStart)->where('created_at', '<=', $todayEnd)
        )->sum('grand_total');

        $todayProfit = $scopeProfits(
            Profit::where('created_at', '>=', $todayStart)->where('created_at', '<=', $todayEnd)
        )->sum('total');

        $monthlyTarget = Setting::getForOutlet('monthly_sales_target', $activeOutlet, 0);

        $currentMonthSales = $scopeTransactions(
            Transaction::where('created_at', '>=', $monthStart)->where('created_at', '<=', $monthEnd)
        )->sum('grand_total');

        $revenueTrend = $scopeTransactions(Transaction::selectRaw('DATE(created_at) as date, SUM(grand_total) as total'))
            ->groupBy('date')
            ->orderBy('date', 'desc')
            ->take(12)
            ->get()
            ->map(fn ($row) => [
                'date' => $row->date,
                'label' => Carbon::parse($row->date)->format('d M'),
                'total' => (int) $row->total,
            ])
            ->reverse()
            ->values();

        $topProducts = $scopeDetails(
            TransactionDetail::select('product_id', DB::raw('SUM(qty) as qty'), DB::raw('SUM(price) as total'))
        )
            ->with('product:id,title,sku')
            ->groupBy('product_id')
            ->orderByDesc('qty')
            ->take(3)
            ->get()
            ->map(fn ($detail) => [
                'name' => $detail->product?->title ?? 'Produk terhapus',
                'sku' => $detail->product?->sku ?? '-',
                'qty' => (int) $detail->qty,
                'total' => (int) $detail->total,
            ]);

        $metrics = [
            'todayTransactions' => (int) $todayTransactions,
            'todaySales' => (int) $todaySales,
            'todayProfit' => (int) $todayProfit,
            'monthlyTarget' => (int) $monthlyTarget,
            'currentMonthSales' => (int) $currentMonthSales,
            'revenueTrend' => $revenueTrend,
            'topProducts' => $topProducts,
        ];

        return [
            ...$totals,
            ...$metrics,
            ...$this->stockAndCustomerMetrics($scopeTransactions, $scopeDetails, $warehouseIds, $includeLegacy),
            'activeShifts' => $this->activeShifts($warehouseIds),
            'setupChecklist' => $this->setupChecklist(),
        ];
    }

    /**
     * Stock health and customer breakdown widgets.
     *
     * @return array<string, mixed>
     */
    private function stockAndCustomerMetrics($scopeTransactions, $scopeDetails, $warehouseIds, bool $includeLegacy): array
    {
        $warehouseTotals = fn () => DB::table('product_warehouse')
            ->select('product_id', DB::raw('SUM(stock) as warehouse_stock'))
            ->whereIn('warehouse_id', $warehouseIds)
            ->groupBy('product_id');

        $lowStockProducts = Product::query()
            ->joinSub(
                $warehouseTotals(),
                'warehouse_totals',
                fn ($join) => $join->on('warehouse_totals.product_id', '=', 'products.id')
            )
            ->where(function ($q) use ($includeLegacy) {
                $q->where('warehouse_totals.warehouse_stock', '<', 10);
                if ($includeLegacy) {
                    $q->orWhere(function ($legacy) {
                        $legacy->whereNull('warehouse_totals.warehouse_stock')->where('products.stock', '<', 10);
                    });
                }
            })
            ->orderBy('warehouse_totals.warehouse_stock')
            ->take(5)
            ->get(['products.*', DB::raw('COALESCE(warehouse_totals.warehouse_stock, products.stock) as warehouse_stock')])
            ->map(fn ($product) => [
                'name' => $product->title,
                'stock' => (int) $product->warehouse_stock,
                'image' => $product->image,
            ]);

        $recentlySoldProductIds = $scopeDetails(
            TransactionDetail::where('transaction_details.created_at', '>=', Carbon::now()->subDays(30))
        )
            ->distinct()
            ->pluck('product_id');

        $slowMovingProducts = Product::query()
            ->joinSub(
                $warehouseTotals(),
                'warehouse_totals',
                fn ($join) => $join->on('warehouse_totals.product_id', '=', 'products.id')
            )
            ->whereNotIn('products.id', $recentlySoldProductIds)
            ->where('warehouse_totals.warehouse_stock', '>', 0)
            ->take(5)
            ->get(['products.*', 'warehouse_totals.warehouse_stock'])
            ->map(fn ($product) => [
                'name' => $product->title,
                'stock' => (int) $product->warehouse_stock,
                'image' => $product->image,
            ]);

        return [
            'lowStockProducts' => $lowStockProducts,
            'slowMovingProducts' => $slowMovingProducts,
            ...$this->customerMetrics($scopeTransactions),
        ];
    }

    /**
     * Recent transactions plus the customer/location leaderboards.
     *
     * @return array<string, mixed>
     */
    private function customerMetrics($scopeTransactions): array
    {
        $recentTransactions = $scopeTransactions(Transaction::with('cashier:id,name', 'customer:id,name'))
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($transaction) => [
                'invoice' => $transaction->invoice,
                'date' => Carbon::parse($transaction->created_at)->format('d M Y'),
                'customer' => $transaction->customer?->name ?? '-',
                'cashier' => $transaction->cashier?->name ?? '-',
                'total' => (int) $transaction->grand_total,
            ]);

        $topCustomers = $scopeTransactions(
            Transaction::select('customer_id', DB::raw('COUNT(*) as orders'), DB::raw('SUM(grand_total) as total'))
        )
            ->with('customer:id,name')
            ->whereNotNull('customer_id')
            ->groupBy('customer_id')
            ->orderByDesc('total')
            ->take(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->customer?->name ?? 'Pelanggan',
                'orders' => (int) $row->orders,
                'total' => (int) $row->total,
            ]);

        $topLocations = $scopeTransactions(Transaction::join('customers', 'transactions.customer_id', '=', 'customers.id'))
            ->select('customers.village_name', DB::raw('COUNT(*) as orders'))
            ->whereNotNull('customers.village_name')
            ->groupBy('customers.village_name')
            ->orderByDesc('orders')
            ->take(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->village_name ?? 'Lainnya',
                'orders' => (int) $row->orders,
            ]);

        return [
            'recentTransactions' => $recentTransactions,
            'topCustomers' => $topCustomers,
            'topLocations' => $topLocations,
        ];
    }

    /** Currently open cashier shifts for the visible warehouses. */
    private function activeShifts($warehouseIds)
    {
        return CashierShift::query()
            ->with('user:id,name')
            ->open()
            ->whereIn('warehouse_id', $warehouseIds)
            ->latest('opened_at')
            ->take(5)
            ->get()
            ->map(function (CashierShift $shift) {
                $summary = $this->cashierShiftService->calculateSummary($shift);

                return [
                    'id' => $shift->id,
                    'opened_at' => optional($shift->opened_at)?->toISOString(),
                    'opening_cash' => (int) $shift->opening_cash,
                    'expected_cash' => $summary['expected_cash'],
                    'transactions_count' => $summary['transactions_count'],
                    'cash_sales_total' => $summary['cash_sales_total'],
                    'user' => [
                        'id' => $shift->user?->id,
                        'name' => $shift->user?->name,
                    ],
                ];
            })
            ->values();
    }

    /**
     * First-run checklist shown on an empty dashboard.
     *
     * @return array<string, bool>
     */
    private function setupChecklist(): array
    {
        return [
            'store_profile' => (bool) Setting::get('app_setup_completed'),
            'category' => Category::exists(),
            'product' => Product::exists(),
            'customer' => Customer::exists(),
            'transaction' => Transaction::exists(),
        ];
    }
}
