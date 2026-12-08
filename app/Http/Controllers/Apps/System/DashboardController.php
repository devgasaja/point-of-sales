<?php

namespace App\Http\Controllers\Apps\System;

use App\Http\Controllers\Controller;
use App\Queries\Reports\DashboardMetricsQuery;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardMetricsQuery $dashboardMetricsQuery,
    ) {}

    public function index()
    {
        return Inertia::render('Dashboard/Index', $this->dashboardMetricsQuery->forRequest(request()));
    }
}
