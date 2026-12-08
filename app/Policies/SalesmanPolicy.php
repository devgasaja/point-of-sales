<?php

namespace App\Policies;

use App\Models\Salesman;
use App\Models\User;
use App\Services\OutletAccessService;

class SalesmanPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, Salesman $salesman): bool
    {
        return $this->canAccess($user, $salesman);
    }

    public function update(User $user, Salesman $salesman): bool
    {
        return $this->canAccess($user, $salesman) && $user->can('salesmen-edit');
    }

    public function delete(User $user, Salesman $salesman): bool
    {
        return $this->canAccess($user, $salesman) && $user->can('salesmen-delete');
    }

    /**
     * Salesman tanpa outlet terikat boleh dipakai di outlet mana pun.
     */
    private function canAccess(User $user, Salesman $salesman): bool
    {
        if ($salesman->outlet_id === null) {
            return true;
        }

        return $this->outletAccess->accessibleOutlets($user)->contains('id', $salesman->outlet_id);
    }
}
