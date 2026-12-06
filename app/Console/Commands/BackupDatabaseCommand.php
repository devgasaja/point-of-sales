<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Process\Process;

class BackupDatabaseCommand extends Command
{
    protected $signature = 'backup:database
        {--keep=30 : Number of most recent backups to retain}
        {--verify : Decompress the dump to prove it is readable}';

    protected $description = 'Create a gzipped database backup, prune old copies, and optionally verify the dump';

    public function handle(): int
    {
        $disk = Storage::disk('local');
        $directory = 'backups';
        $filename = $directory.'/backup-'.now()->format('Y-m-d_His').'.sql.gz';
        $path = $disk->path($filename);

        if (! is_dir(dirname($path))) {
            mkdir(dirname($path), 0755, true);
        }

        $this->info('Creating database backup...');

        try {
            $this->dumpTo($path);
        } catch (\Throwable $e) {
            report($e);
            $this->error('Backup failed: '.$e->getMessage());

            return self::FAILURE;
        }

        $size = is_file($path) ? filesize($path) : 0;

        // An empty or truncated dump is worse than no backup: it looks safe.
        if ($size < 1024) {
            $this->error('Backup looks empty ('.number_format($size).' bytes). Treating as failure.');

            return self::FAILURE;
        }

        $this->info(sprintf('Backup written: %s (%s)', $filename, $this->humanSize($size)));

        if ($this->option('verify') && ! $this->verify($path)) {
            $this->error('Verification failed: the dump could not be read back.');

            return self::FAILURE;
        }

        $this->prune($disk, $directory, (int) $this->option('keep'));

        return self::SUCCESS;
    }

    /**
     * Prefer the native client (consistent snapshot, handles WAL) and fall back
     * to a PHP-level dump so the command still works on shared hosting.
     */
    /**
     * Prefer the native client (consistent snapshot, handles WAL) and fall back
     * to a PHP-level dump so the command still works on shared hosting.
     */
    private function dumpTo(string $path): void
    {
        $driver = DB::connection()->getDriverName();

        match ($driver) {
            'mysql', 'mariadb' => $this->dumpMysql($path),
            'sqlite' => $this->dumpSqlite($path),
            default => throw new \RuntimeException("Unsupported database driver for backup: {$driver}"),
        };
    }

    private function dumpMysql(string $path): void
    {
        $config = config('database.connections.mysql');
        $binary = $this->findBinary('mysqldump');

        if (! $binary) {
            $this->warn('mysqldump not found; falling back to PHP-level dump (slower).');
            $this->writeGzip($path, $this->phpDumpSql());

            return;
        }

        $process = new Process([
            $binary,
            '--host='.($config['host'] ?? '127.0.0.1'),
            '--port='.($config['port'] ?? 3306),
            '--user='.($config['username'] ?? ''),
            '--single-transaction',
            '--quick',
            '--skip-lock-tables',
            '--no-tablespaces',
            $config['database'],
        ], null, ['MYSQL_PWD' => (string) ($config['password'] ?? '')]);

        $process->setTimeout(3600);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new \RuntimeException('mysqldump failed: '.$process->getErrorOutput());
        }

        $this->writeGzip($path, $process->getOutput());
    }

    private function dumpSqlite(string $path): void
    {
        $source = DB::connection()->getDatabaseName();
        $binary = $this->findBinary('sqlite3');

        if (is_file($source) && $binary) {
            $process = new Process([$binary, $source, '.dump']);
            $process->setTimeout(3600);
            $process->run();

            if (! $process->isSuccessful()) {
                throw new \RuntimeException('sqlite3 dump failed: '.$process->getErrorOutput());
            }

            $this->writeGzip($path, $process->getOutput());

            return;
        }

        $this->writeGzip($path, $this->phpDumpSql());
    }

    private function writeGzip(string $path, string $contents): void
    {
        $gzip = gzopen($path, 'wb');

        if ($gzip === false) {
            throw new \RuntimeException("Cannot open {$path} for writing.");
        }

        try {
            gzwrite($gzip, $contents);
        } finally {
            gzclose($gzip);
        }
    }

    /**
     * Portable dump used when no native client is installed.
     */
    private function phpDumpSql(): string
    {
        $driver = DB::connection()->getDriverName();
        $sql = $driver === 'sqlite' ? "PRAGMA foreign_keys=OFF;\n" : "SET FOREIGN_KEY_CHECKS=0;\n";

        $tables = $driver === 'sqlite'
            ? collect(DB::select("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"))->pluck('name')
            : collect(DB::select('SHOW TABLES'))->map(fn ($row) => array_values((array) $row)[0]);

        foreach ($tables as $table) {
            $sql .= "\n-- {$table}\n";
            $quote = $driver === 'sqlite' ? '"' : '`';

            foreach (DB::table($table)->cursor() as $row) {
                $values = collect((array) $row)
                    ->map(fn ($value) => is_null($value)
                        ? 'NULL'
                        : (is_int($value) || is_float($value) ? $value : "'".str_replace("'", "''", (string) $value)."'"))
                    ->implode(', ');

                $sql .= "INSERT INTO {$quote}{$table}{$quote} VALUES ({$values});\n";
            }
        }

        return $sql.($driver === 'sqlite' ? "\nPRAGMA foreign_keys=ON;\n" : "\nSET FOREIGN_KEY_CHECKS=1;\n");
    }

    private function verify(string $path): bool
    {
        $this->info('Verifying backup integrity...');

        $contents = @gzdecode((string) file_get_contents($path));

        if ($contents === false || trim($contents) === '') {
            return false;
        }

        return str_contains($contents, 'CREATE TABLE') || str_contains($contents, 'INSERT INTO');
    }

    private function prune(FilesystemAdapter $disk, string $directory, int $keep): void
    {
        $keep = max(1, $keep);

        $files = collect($disk->files($directory))
            ->filter(fn ($file) => str_ends_with($file, '.sql.gz'))
            ->sortDesc()
            ->values();

        $stale = $files->slice($keep);

        foreach ($stale as $file) {
            $disk->delete($file);
        }

        if ($stale->isNotEmpty()) {
            $this->info("Pruned {$stale->count()} old backup(s), keeping {$keep}.");
        }
    }

    private function findBinary(string $name): ?string
    {
        $process = new Process(PHP_OS_FAMILY === 'Windows' ? ['where', $name] : ['which', $name]);
        $process->run();

        if (! $process->isSuccessful()) {
            return null;
        }

        $path = trim(strtok($process->getOutput(), "\n") ?: '');

        return $path !== '' ? $path : null;
    }

    private function humanSize(int $bytes): string
    {
        $units = ['B', 'KB', 'MB', 'GB'];
        $power = $bytes > 0 ? min((int) floor(log($bytes, 1024)), count($units) - 1) : 0;

        return round($bytes / (1024 ** $power), 2).' '.$units[$power];
    }
}
