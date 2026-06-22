import { useState, useEffect } from "react";
import "../styles.css";

const SystemIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 18a5 5 0 0 0-10 0" />
        <line x1="3" y1="18" x2="21" y2="18" />
        <line x1="12" y1="3" x2="12" y2="6" />
        <line x1="5.2" y1="9.2" x2="6.6" y2="10.6" />
        <line x1="18.8" y1="9.2" x2="17.4" y2="10.6" />
        <line x1="2" y1="14" x2="4" y2="14" />
        <line x1="20" y1="14" x2="22" y2="14" />
    </svg>
);

const LightIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
);

const DarkIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        <path d="M18 4.5l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="currentColor" stroke="none" />
    </svg>
);

const OPTIONS = [
    { value: "system", label: "System theme", Icon: SystemIcon },
    { value: "light", label: "Light theme", Icon: LightIcon },
    { value: "dark", label: "Dark theme", Icon: DarkIcon },
];

const ThemeToggle = () => {
    const [theme, setTheme] = useState(() => {
        try {
            return localStorage.getItem("theme") || "system";
        } catch (e) {
            return "system";
        }
    });

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        try {
            localStorage.setItem("theme", theme);
        } catch (e) {
            // ignore storage errors (e.g. private mode)
        }
    }, [theme]);

    return (
        <div className="theme-switch" role="group" aria-label="Color theme">
            {OPTIONS.map(({ value, label, Icon }) => (
                <button
                    key={value}
                    type="button"
                    className={theme === value ? "active" : ""}
                    aria-label={label}
                    aria-pressed={theme === value}
                    data-tooltip={label}
                    onClick={() => setTheme(value)}
                >
                    <Icon />
                </button>
            ))}
        </div>
    );
};

export default ThemeToggle;
