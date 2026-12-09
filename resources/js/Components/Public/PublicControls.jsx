import { useTranslation } from "react-i18next";
import { IconMoon, IconSun } from "@tabler/icons-react";
import { useTheme } from "@/Context/ThemeSwitcherContext";
import { IconButton } from "@/Components/UI/Button";

const BUTTON_CLASS =
    "p-2.5 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors";

export function ThemeToggle() {
    const { darkMode, themeSwitcher } = useTheme();
    const { t } = useTranslation("landing");
    const label = darkMode ? t("nav.themeToLight") : t("nav.themeToDark");

    return (
        <IconButton
            label={label}
            variant="ghost"
            onClick={themeSwitcher}
            title={label}
            className={BUTTON_CLASS}
        >
            {darkMode ? (
                <IconSun size={20} strokeWidth={1.5} className="text-amber-500" />
            ) : (
                <IconMoon size={20} strokeWidth={1.5} />
            )}
        </IconButton>
    );
}
