<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * Guards the layering rules from docs/adr/0001-service-action-layering.md and
 * docs/adr/0003-controller-request-structure.md.
 *
 * These are cheap, filesystem-only checks (no DB), so they run fast and catch
 * the "fat controller" drift that the review flagged: controllers accumulating
 * business logic and raw DB/validation calls over time.
 */
class ArchitectureTest extends TestCase
{
    /**
     * Controllers above this size almost always mix HTTP concerns with
     * business logic. Split into a Service/Action instead of raising the cap.
     *
     * TransactionController is currently the largest (~24 KB) after the cart
     * logic moved to App\Services\CartService.
     */
    private const MAX_CONTROLLER_BYTES = 26000;

    private const CONTROLLER_DIR = __DIR__.'/../../app/Http/Controllers';

    public function test_controllers_stay_within_the_size_budget(): void
    {
        $violations = [];

        foreach ($this->controllerFiles() as $file) {
            $size = filesize($file);

            if ($size > self::MAX_CONTROLLER_BYTES) {
                $violations[] = sprintf(
                    '%s is %d bytes (limit %d); extract logic into a Service/Action',
                    $this->relative($file),
                    $size,
                    self::MAX_CONTROLLER_BYTES,
                );
            }
        }

        $this->assertSame([], $violations);
    }

    public function test_controllers_do_not_use_the_db_facade_directly(): void
    {
        $violations = [];

        foreach ($this->controllerFiles() as $file) {
            $source = file_get_contents($file);

            if (preg_match('/\bDB::/', $source)) {
                $violations[] = $this->relative($file).' uses DB:: directly; put the query in a Service or Query class';
            }
        }

        $this->assertSame([], $violations);
    }

    public function test_controllers_do_not_validate_inline(): void
    {
        $violations = [];

        foreach ($this->controllerFiles() as $file) {
            $source = file_get_contents($file);

            if (preg_match('/(\$request|\$this->request)->validate\(/', $source)) {
                $violations[] = $this->relative($file).' calls validate() inline; use a FormRequest';
            }
        }

        $this->assertSame([], $violations);
    }

    /**
     * @return list<string>
     */
    private function controllerFiles(): array
    {
        $files = [];

        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator(self::CONTROLLER_DIR, \FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if ($file->isFile() && $file->getExtension() === 'php') {
                $files[] = $file->getPathname();
            }
        }

        return $files;
    }

    private function relative(string $file): string
    {
        return str_replace('\\', '/', substr($file, strlen(dirname(self::CONTROLLER_DIR)) + 1));
    }
}
