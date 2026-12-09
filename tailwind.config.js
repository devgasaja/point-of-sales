/*
 * Tailwind v4 configuration.
 *
 * v4 is CSS-first: the theme lives in `resources/css/app.css` inside `@theme`,
 * not in a JS object. This file only tells the compiler where to look for
 * class names, since our Blade views and JSX build class strings that the CSS
 * file itself cannot see.
 */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],
};
