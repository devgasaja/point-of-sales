<?php

namespace Tests\Feature\Operations;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class BackupDatabaseCommandTest extends TestCase
{
    use RefreshDatabase;

    private string $backupDir;

    protected function setUp(): void
    {
        parent::setUp();

        $this->backupDir = storage_path('app/backups');
        File::ensureDirectoryExists($this->backupDir);
        File::delete(File::glob($this->backupDir.'/backup-*.sql.gz') ?: []);
    }

    protected function tearDown(): void
    {
        File::delete(File::glob($this->backupDir.'/backup-*.sql.gz') ?: []);

        parent::tearDown();
    }

    public function test_command_creates_a_verifiable_backup(): void
    {
        $this->artisan('backup:database', ['--verify' => true])
            ->assertSuccessful();

        $files = File::glob($this->backupDir.'/backup-*.sql.gz');

        $this->assertCount(1, $files, 'Expected exactly one backup file.');
        $this->assertGreaterThan(1024, filesize($files[0]), 'Backup file is suspiciously small.');

        $contents = gzdecode((string) file_get_contents($files[0]));

        $this->assertNotFalse($contents, 'Backup is not valid gzip data.');
        $this->assertStringContainsString('INSERT INTO', (string) $contents);
    }

    public function test_old_backups_are_pruned_to_the_retention_limit(): void
    {
        foreach (range(1, 4) as $i) {
            File::put(
                $this->backupDir.'/backup-2020-01-0'.$i.'_000000.sql.gz',
                gzencode('-- placeholder backup '.$i)
            );
        }

        $this->artisan('backup:database', ['--keep' => 2])
            ->assertSuccessful();

        $this->assertCount(2, File::glob($this->backupDir.'/backup-*.sql.gz'));
    }
}
