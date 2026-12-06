/**
 * Nama permission di database berbentuk `<modul>-<aksi>`, mis.
 * `products-create`, `stock-opnames-access`, `discounts-approve`.
 *
 * Halaman Hak Akses menampilkannya sebagai tabel per modul, jadi tiap baris
 * butuh tiga potongan: nama modul, aksi, dan kalimat penjelas. Semua label
 * di sini sengaja memakai istilah yang sama dengan sidebar supaya pengguna
 * tidak perlu menerjemahkan dua kosakata berbeda.
 */

const MODULE_LABELS = {
    dashboard: 'Dashboard',
    users: 'Pengguna',
    roles: 'Akses Group',
    permissions: 'Hak Akses',
    categories: 'Kategori',
    products: 'Produk',
    pricing: 'Promo Harga',
    'pricing-rules': 'Promo Harga',
    customers: 'Pelanggan',
    customer: 'Pelanggan',
    'customer-vouchers': 'Voucher Customer',
    'customer-segments': 'Segment Customer',
    crm: 'CRM',
    'crm-campaigns': 'Campaign CRM',
    'crm-reminders': 'Reminder CRM',
    transactions: 'Transaksi',
    pos: 'Kasir (POS)',
    receivables: 'Piutang',
    payables: 'Hutang Supplier',
    suppliers: 'Supplier',
    reports: 'Laporan Penjualan',
    profits: 'Laporan Keuntungan',
    payment: 'Payment Gateway',
    'payment-settings': 'Payment Gateway',
    stock: 'Stok',
    'stock-opnames': 'Stock Opname',
    'stock-mutations': 'Mutasi Stok',
    'stock-transfers': 'Transfer Stok',
    sales: 'Retur Penjualan',
    'sales-returns': 'Retur Penjualan',
    cashier: 'Shift Kasir',
    'cashier-shifts': 'Shift Kasir',
    audit: 'Audit Log',
    'audit-logs': 'Audit Log',
    purchase: 'Purchase Order',
    'purchase-orders': 'Purchase Order',
    goods: 'Penerimaan Barang',
    'goods-receivings': 'Penerimaan Barang',
    supplier: 'Retur Supplier',
    'supplier-returns': 'Retur Supplier',
    discounts: 'Approval Diskon',
    'discounts-approve': 'Approval Diskon',
    price: 'Price List',
    'price-lists': 'Price List',
    warehouses: 'Gudang / Cabang',
    outlets: 'Outlet',
    units: 'Satuan',
    whatsapp: 'WhatsApp',
    dine: 'Dine-In',
    'dine-tables': 'Meja Dine-In',
    'dine-orders': 'Pesanan Dine-In',
    'dine-bills': 'Bill Dine-In',
    kitchen: 'Dapur',
    'kitchen-stations': 'Station Dapur',
    modifiers: 'Modifier',
};

const ACTION_LABELS = {
    access: { label: 'Lihat', tone: 'primary', hint: 'Membuka dan membaca halaman' },
    create: { label: 'Tambah', tone: 'success', hint: 'Membuat data baru' },
    update: { label: 'Ubah', tone: 'warning', hint: 'Mengubah data yang ada' },
    edit: { label: 'Ubah', tone: 'warning', hint: 'Mengubah data yang ada' },
    delete: { label: 'Hapus', tone: 'danger', hint: 'Menghapus data' },
    import: { label: 'Impor', tone: 'success', hint: 'Memasukkan data dari berkas' },
    export: { label: 'Ekspor', tone: 'slate', hint: 'Mengunduh data ke berkas' },
    approve: { label: 'Setujui', tone: 'success', hint: 'Menyetujui pengajuan' },
    manage: { label: 'Kelola', tone: 'warning', hint: 'Mengatur pengaturan modul' },
    process: { label: 'Proses', tone: 'warning', hint: 'Menjalankan proses' },
    payment: { label: 'Pembayaran', tone: 'primary', hint: 'Mencatat pembayaran' },
    pay: { label: 'Bayar', tone: 'primary', hint: 'Mencatat pembayaran' },
    finalize: { label: 'Finalisasi', tone: 'warning', hint: 'Mengunci data final' },
    complete: { label: 'Selesaikan', tone: 'success', hint: 'Menandai selesai' },
    open: { label: 'Buka', tone: 'success', hint: 'Membuka sesi' },
    close: { label: 'Tutup', tone: 'warning', hint: 'Menutup sesi' },
    send: { label: 'Kirim', tone: 'primary', hint: 'Mengirim data' },
    receive: { label: 'Terima', tone: 'success', hint: 'Menerima barang' },
    cancel: { label: 'Batalkan', tone: 'danger', hint: 'Membatalkan data' },
    'force-close': { label: 'Tutup Paksa', tone: 'danger', hint: 'Menutup sesi secara paksa' },
};

/**
 * Permission yang tidak dihitung sebagai aksi CRUD, mis. `kitchen` (2 record
 * dengan nama sama sekali tanpa aksi). Diperlakukan sebagai izin tunggal.
 */
const DEFAULT_ACTION = { label: 'Izin Khusus', tone: 'slate', hint: 'Izin khusus tanpa aksi CRUD' };

/** Label role yang ramah dibaca. */
const ROLE_LABELS = {
    manager: 'Manager',
    cashier: 'Kasir',
    barista: 'Barista',
};

/**
 * Sebagian besar role di database adalah "role per modul" yang namanya sama
 * dengan permission aksesnya: `products-access`, `roles-access`, dan
 * seterusnya. Menampilkannya sebagai "Products Access" tidak berarti apa-apa
 * bagi pembaca non-teknis, jadi dikelompokkan menjadi satu badge.
 */
const MODULE_ROLE_SUFFIX = '-access';

function titleize(value) {
    return String(value)
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/**
 * Ubah daftar nama role mentah menjadi badge siap tampil.
 * `['products-access', 'manager']` -> `[{ key, label, title }]`
 */
export function roleBadges(roles = []) {
    const moduleRoles = roles.filter((role) => role.endsWith(MODULE_ROLE_SUFFIX));
    const namedRoles = roles.filter((role) => !role.endsWith(MODULE_ROLE_SUFFIX));

    const badges = namedRoles
        .sort()
        .map((role) => ({ key: role, label: ROLE_LABELS[role] || titleize(role), title: role }));

    if (moduleRoles.length) {
        badges.push({
            key: '__module-roles__',
            label: 'Group Akses Modul',
            title: moduleRoles
                .map((role) => moduleLabel(role.slice(0, -MODULE_ROLE_SUFFIX.length)))
                .sort()
                .join(', '),
        });
    }

    return badges;
}

export function roleLabel(role) {
    return ROLE_LABELS[role] || titleize(role);
}

/**
 * Beberapa permission memakai aksi dua kata, mis. `cashier-shifts-force-close`.
 * Daftar ini harus dicocokkan lebih dulu supaya modulnya tidak terbaca
 * sebagai "cashier-shifts-force".
 */
const COMPOUND_ACTIONS = ['force-close'];

/**
 * Pecah `stock-opnames-access` menjadi `{ module: 'stock-opnames', action: 'access' }`.
 * Aksi diambil dari segmen terakhir, sisanya adalah nama modul — jadi modul
 * berstrip seperti `dine-tables` tetap utuh.
 */
export function splitPermissionName(name) {
    const value = String(name);

    const compound = COMPOUND_ACTIONS.find((action) => value.endsWith(`-${action}`));
    if (compound) {
        return { module: value.slice(0, -(compound.length + 1)), action: compound };
    }

    const segments = value.split('-').filter(Boolean);
    if (segments.length <= 1) {
        return { module: value, action: null };
    }
    const action = segments[segments.length - 1];
    const module = segments.slice(0, -1).join('-');
    return { module, action: ACTION_LABELS[action] ? action : null };
}

export function moduleLabel(module) {
    if (MODULE_LABELS[module]) return MODULE_LABELS[module];
    return titleize(module);
}

export function actionMeta(action) {
    if (!action) return DEFAULT_ACTION;
    return ACTION_LABELS[action] || DEFAULT_ACTION;
}

/**
 * Urutan aksi di dalam grup mengikuti alur CRUD, bukan abjad, supaya
 * "Lihat → Tambah → Ubah → Hapus" terbaca sebagai satu rangkaian.
 */
const ACTION_ORDER = ['access', 'create', 'update', 'edit', 'delete'];

/**
 * Ubah daftar permission datar menjadi grup per modul, terurut abjad.
 */
export function groupPermissions(permissions = []) {
    const groups = new Map();

    permissions.forEach((permission) => {
        const { module, action } = splitPermissionName(permission.name);
        if (!groups.has(module)) {
            groups.set(module, { module, label: moduleLabel(module), items: [] });
        }
        groups.get(module).items.push({ ...permission, action });
    });

    return [...groups.values()]
        .map((group) => ({
            ...group,
            items: group.items.sort((a, b) => {
                const ai = ACTION_ORDER.indexOf(a.action);
                const bi = ACTION_ORDER.indexOf(b.action);
                if (ai !== bi) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
                return a.name.localeCompare(b.name);
            }),
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
}
