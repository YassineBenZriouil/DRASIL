import { app, nativeTheme, webContents } from 'electron';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { sanitizeSettings, type Settings } from '../shared/settings';
import { log } from './log';

const file = (): string => join(app.getPath('userData'), 'settings.json');
let current: Settings | null = null;
let loading: Promise<Settings> | null = null;
// Writes run one at a time, so two quick changes can't race on the temp file.
let writing: Promise<void> = Promise.resolve();

async function readSaved(): Promise<unknown> {
    let text: string;
    try {
        text = await readFile(file(), 'utf8');
    } catch {
        return {}; // First run, or unreadable: defaults.
    }
    try {
        return JSON.parse(text) as unknown;
    } catch (err) {
        // A damaged file must not stop the app from starting. Keep a copy for troubleshooting;
        // the next change writes a fresh file.
        log('The settings file was damaged; using defaults', err);
        await rename(file(), file() + '.damaged').catch(() => {});
        return {};
    }
}

export function loadSettings(): Promise<Settings> {
    if (current) return Promise.resolve(current);
    loading ??= readSaved().then((raw) => {
        current ??= sanitizeSettings(raw);
        applySettings(current);
        return current;
    });
    return loading;
}

async function save(s: Settings): Promise<void> {
    // Write to a temp file first, so a crash mid-write can't leave a broken settings file.
    const tmp = file() + '.tmp';
    await mkdir(dirname(tmp), { recursive: true });
    await writeFile(tmp, JSON.stringify(s, null, 2));
    await rename(tmp, file());
}

export async function updateSettings(patch: unknown): Promise<Settings> {
    const base = await loadSettings();
    const p = patch && typeof patch === 'object' ? patch : {};
    const next = sanitizeSettings({ ...base, ...p });
    current = next;
    applySettings(next);
    const done = writing.then(() => save(next));
    // Keep the queue going after a failed write; this caller still sees the error.
    writing = done.catch((err: unknown) => log('Could not save settings', err));
    await done;
    return next;
}

export function currentSettings(): Settings | null {
    return current;
}

// Theme drives prefers-color-scheme in the page and the native menus; scale is the zoom factor.
export function applySettings(s: Settings): void {
    nativeTheme.themeSource = s.theme;
    for (const wc of webContents.getAllWebContents())
        if (!wc.isDestroyed()) wc.setZoomFactor(s.uiScale);
}
