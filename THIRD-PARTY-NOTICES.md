# Third-Party Notices

RitelSuma is distributed under the GNU Affero General Public License v3.0
(AGPL-3.0). See `LICENSE` and `COPYRIGHT`.

RitelSuma depends on third-party open-source packages that are **not** covered
by the AGPL license of this project. Each remains the property of its
respective copyright holders and is used under the terms of its own license.

This file is provided for transparency and license compliance. It is
generated from `composer.lock` (PHP) and `package.json` (JavaScript).

Last reviewed: 2026-06 (composer.lock: 111 runtime packages, 33 dev packages).

---

## A note on LGPL dependencies

Several runtime dependencies are licensed under the GNU Lesser General Public
License (LGPL). **The LGPL permits use in a proprietary or closed-source
application**, provided that:

1. The library is used as a separate, dynamically-loaded or namespaced
   component, and is not statically merged into the application's own source;
2. The library's own source files are not modified (if they are modified, the
   modifications must be released under the LGPL); and
3. This notice and the applicable license texts are retained.

RitelSuma uses these packages **unmodified** as Composer dependencies. The
vendored code lives in `vendor/`, which is excluded from version control and
re-installed from the upstream registry. No LGPL-licensed file in this
repository has been patched.

If you intend to ship a modified version of an LGPL dependency, you must
publish your changes to that library under the LGPL.

---

## Copyleft / share-alike dependencies

The following packages carry copyleft licenses and require attention.

| Package | Version | License | Notes |
|---|---|---|---|
| `dompdf/dompdf` | v3.1.5 | LGPL-2.1 | PDF rendering for invoices and labels |
| `dompdf/php-svg-lib` | 1.0.2 | LGPL-3.0-or-later | SVG rendering backend for dompdf |
| `ezyang/htmlpurifier` | v4.19.0 | LGPL-2.1-or-later | HTML sanitisation |
| `picqer/php-barcode-generator` | v3.2.4 | LGPL-3.0-or-later | Barcode generation for labels |
| `nette/schema` | v1.3.5 | BSD-3-Clause **or** GPL-2.0-only **or** GPL-3.0-only | Triple-licensed — RitelSuma relies on **BSD-3-Clause** |
| `nette/utils` | v4.1.5 | BSD-3-Clause **or** GPL-2.0-only **or** GPL-3.0-only | Triple-licensed — RitelSuma relies on **BSD-3-Clause** |

`nette/schema` and `nette/utils` offer a permissive option and are therefore
used under **BSD-3-Clause**, avoiding the GPL terms entirely.

`dompdf/php-font-lib` (1.0.2, LGPL-2.1-or-later) is a transitive dependency of
dompdf and is covered by the same LGPL obligations.

---

## Runtime dependency licenses (summary)

| License | Count |
|---|---|
| MIT | 96 |
| BSD-3-Clause | 7 |
| BSD-2-Clause | 2 |
| Apache-2.0 | 1 |
| LGPL-2.1 | 1 |
| LGPL-2.1-or-later | 2 |
| LGPL-3.0-or-later | 2 |
| GPL-2.0-only / GPL-3.0-only | 2 / 2 (all triple-licensed, used as BSD) |

All MIT, BSD and Apache-2.0 licensed packages are permissive and impose no
obligation beyond retaining their copyright notice and license text, which
are included in each package's directory under `vendor/`.

Notable permissive dependencies include:

- `laravel/framework` (MIT)
- `laravel/breeze` (MIT)
- `inertiajs/inertia-laravel` (MIT)
- `spatie/laravel-permission` (MIT)
- `maatwebsite/excel` (MIT)
- `barryvdh/laravel-dompdf` (MIT)
- `laravel/sanctum` (MIT)

---

## Advertising clause note (BSD-2-Clause / BSD-3-Clause)

BSD-3-Clause licensed packages include a non-endorsement clause: the names of
their copyright holders may not be used to endorse or promote derived
products without specific prior written permission.

---

## Full license texts

The complete license text for every dependency is shipped inside its own
directory under `vendor/` after running `composer install`. JavaScript
packages carry their license in their `package.json` and LICENSE file under
`node_modules/`.

To regenerate an up-to-date list of installed licenses, run:

```bash
composer licenses
```

---

## Reporting a licensing concern

If you believe a file in this repository contains third-party code that is not
properly attributed, please open an issue at
<https://github.com/aryadwiputra/point-of-sales/issues>.

---

*This file is a good-faith record and does not constitute legal advice. For
commercial distribution or legal certification of your installation, consult
a qualified lawyer.*
