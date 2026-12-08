<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('salesmen', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 150);
            $table->string('phone', 30)->nullable();
            $table->string('email', 150)->nullable();
            // Akun login opsional: salesman lapangan boleh tidak punya akses aplikasi.
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            // Null = salesman lintas outlet (boleh melayani semua outlet).
            $table->foreignId('outlet_id')->nullable()->constrained('outlets')->nullOnDelete();
            // Komisi persen dari grand_total (rate per salesman).
            $table->decimal('commission_percent', 5, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['is_active', 'name']);
        });

        Schema::create('salesman_targets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('salesman_id')->constrained()->cascadeOnDelete();
            // Periode dalam format YYYY-MM.
            $table->char('period', 7);
            $table->bigInteger('target_amount')->default(0);
            $table->unsignedInteger('target_transactions')->nullable();
            $table->timestamps();

            $table->unique(['salesman_id', 'period']);
        });

        Schema::create('salesman_commissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('salesman_id')->constrained()->cascadeOnDelete();
            $table->foreignId('transaction_id')->constrained()->cascadeOnDelete();
            // Disimpan saat transaksi terjadi agar perubahan rate tidak mengubah histori.
            $table->bigInteger('base_amount')->default(0);
            $table->decimal('commission_percent', 5, 2)->default(0);
            $table->bigInteger('commission_amount')->default(0);
            $table->char('period', 7);
            $table->string('status', 20)->default('pending'); // pending, approved, paid, cancelled
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('paid_at')->nullable();
            $table->foreignId('paid_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            // Idempoten: retry checkout / offline sync tidak boleh menggandakan komisi.
            $table->unique(['salesman_id', 'transaction_id']);
            $table->index(['period', 'status']);
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignId('salesman_id')->nullable()->after('customer_id')
                ->constrained('salesmen')->nullOnDelete();
            $table->index(['salesman_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['salesman_id', 'created_at']);
            $table->dropConstrainedForeignId('salesman_id');
        });

        Schema::dropIfExists('salesman_commissions');
        Schema::dropIfExists('salesman_targets');
        Schema::dropIfExists('salesmen');
    }
};
