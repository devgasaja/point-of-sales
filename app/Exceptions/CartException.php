<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * A cart operation was rejected for a business reason (stock, unit, product).
 *
 * Controllers translate this into either a JSON error (POS/XHR) or a redirect
 * back with an `error` flash (classic form post).
 */
class CartException extends RuntimeException
{
    public function __construct(string $message, int $status = 422)
    {
        parent::__construct($message);
        $this->status = $status;
    }

    public int $status;
}
