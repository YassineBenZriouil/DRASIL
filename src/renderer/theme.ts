// Theme: the saved setting (Settings -> Appearance) is the source of truth. It is applied as the
// YBZ `light` class on <html> and mirrored to localStorage.theme ('dark' | 'light' | 'auto'),
// which the pre-paint script in index.html reads so the first frame already has the right theme.
import type { Settings } from '../shared/settings';

type ThemePref = Settings['theme'];

const prefersLight = matchMedia('(prefers-color-scheme: light)');
const listeners = new Set<() => void>();
let pref: ThemePref = 'system';

function effective(): 'dark' | 'light' {
    if (pref === 'system') return prefersLight.matches ? 'light' : 'dark';
    return pref;
}

function apply(): void {
    const light = effective() === 'light';
    const root = document.documentElement;
    if (root.classList.contains('light') !== light) {
        root.classList.toggle('light', light);
    }
    // Always notify: canvases re-read their tokens even if only the OS scheme changed.
    for (const fn of listeners) fn();
}

export function setTheme(next: ThemePref): void {
    const changed = next !== pref;
    pref = next;
    try {
        localStorage.setItem('theme', next === 'system' ? 'auto' : next);
    } catch {
        // Storage can be unavailable; the setting itself is saved by the main process.
    }
    if (
        changed ||
        document.documentElement.classList.contains('light') !==
            (effective() === 'light')
    )
        apply();
}

// Called after the theme (or the OS scheme in Auto) changes: re-read CSS tokens here.
export function onThemeChange(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

prefersLight.addEventListener('change', () => {
    if (pref === 'system') apply();
});

// Read a CSS custom property as resolved for the current theme.
export function token(name: string): string {
    return getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim();
}
