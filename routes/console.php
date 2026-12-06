<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote')->hourly();

Schedule::command('crm:sync-segments')->dailyAt('01:00');
Schedule::command('crm:generate-reminders')->dailyAt('01:15');
Schedule::command('reorder:generate')->dailyAt('02:00');
Schedule::command('transactions:expire')->hourly();

// Long-term data safety: a nightly backup (retained 30 days) and a daily
// drift report for products.stock versus the per-warehouse totals. The
// reconcile runs in report-only mode so it never silently rewrites stock.
Schedule::command('backup:database --verify --keep=30')
    ->dailyAt('03:00')
    ->withoutOverlapping()
    ->onOneServer();

Schedule::command('inventory:reconcile')
    ->dailyAt('03:30')
    ->withoutOverlapping()
    ->onOneServer();

// Surfaces a silently dead queue worker: pending jobs older than 15 minutes
// mean nothing is consuming the queue.
Schedule::command('queue:monitor default --max=100')
    ->everyFifteenMinutes()
    ->withoutOverlapping();
