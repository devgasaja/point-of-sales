<?php

/**
 * Bootstrap khusus test.
 *
 * Masalah yang dicegah: kalau environment OS berisi APP_ENV / DB_* (mis. sisa
 * `php artisan serve --env=e2e` atau `$env:APP_ENV='e2e'`), Laravel akan membaca
 * nilai itu dari $_SERVER/$_ENV -- dan phpdotenv bersifat immutable sehingga
 * variabel OS menang. Akibatnya RefreshDatabase bisa menjalankan migrate:fresh
 * pada database MySQL asli, bukan sqlite :memory:.
 *
 * File ini memaksa nilai test di $_SERVER/$_ENV/$_GLOBALS/getenv sebelum
 * PHPUnit maupun Laravel membaca konfigurasi apa pun.
 */
$forceEnv = [
    'APP_ENV' => 'testing',
    'APP_MAINTENANCE_DRIVER' => 'file',
    'BCRYPT_ROUNDS' => '4',
    'CACHE_STORE' => 'array',
    'DB_CONNECTION' => 'sqlite',
    'DB_DATABASE' => ':memory:',
    'MAIL_MAILER' => 'array',
    'PULSE_ENABLED' => 'false',
    'QUEUE_CONNECTION' => 'sync',
    'SESSION_DRIVER' => 'array',
    'TELESCOPE_ENABLED' => 'false',
];

foreach ($forceEnv as $name => $value) {
    putenv("{$name}={$value}");
    $_ENV[$name] = $value;
    $_SERVER[$name] = $value;
    $GLOBALS[$name] = $value;
}

// Jaring pengaman: tolak eksekusi test bila koneksi bukan sqlite in-memory.
$connection = $_SERVER['DB_CONNECTION'] ?? null;
$database = $_SERVER['DB_DATABASE'] ?? null;

if ($connection !== 'sqlite' || $database !== ':memory:') {
    fwrite(STDERR, "\nABORTED: test harus berjalan di sqlite :memory:, terdeteksi"
        ." connection={$connection} database={$database}.\n");

    exit(1);
}

require __DIR__.'/../vendor/autoload.php';
