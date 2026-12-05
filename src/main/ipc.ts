import {
    app,
    clipboard,
    ipcMain,
    shell,
    type IpcMainEvent,
    type IpcMainInvokeEvent,
    type WebContents,
} from 'electron';
import { lstat } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { cancel, forgetListings, list } from './fs/engine';
import { getLocations } from './fs/locations';
import { cancelSearch, forgetSearch, startSearch } from './fs/search';
import { cacheInfo, clearCache, startSizes, watchSizes } from './fs/sizes';
import {
    appInfo,
    LINK_KINDS,
    openLink,
    openLogFolder,
    type LinkKind,
} from './about';
import { log } from './log';
import { checkForUpdates } from './updates';
import { loadSettings, updateSettings } from './settings';
import { forgetWatched, setWatched } from './watch';
import { isMenuEntries, popupMenu } from './menu';
import { deleteItems, makeFolder, renameItem, trashItems } from './ops/simple';
import {
    cancelTransfer,
    forgetTransfers,
    hasTransfer,
    resolveConflict,
    transfer,
} from './ops/transfer';

const isId = (v: unknown): v is number => Number.isSafeInteger(v);
// Absolute, no NUL bytes, and a sane length. Paths are normalised with `clean` before use, so
// "/a/.." can't slip past checks like "is this a drive root?".
const MAX_PATH = 32_767;
const isPath = (v: unknown): v is string =>
    typeof v === 'string' &&
    v.length <= MAX_PATH &&
    !v.includes('\0') &&
    isAbsolute(v);
const clean = (p: string): string => resolve(p);
const MAX_WATCH = 10_000;
const isPathList = (v: unknown): v is string[] =>
    Array.isArray(v) &&
    v.length > 0 &&
    v.length <= MAX_WATCH &&
    v.every(isPath);
const isName = (v: unknown): v is string =>
    typeof v === 'string' && v.length <= 1024;
const MODES = new Set(['move', 'copy']);
const CHOICES = new Set(['replace', 'merge', 'keepBoth', 'skip', 'cancel']);
const invalid = { error: 'Invalid request' };

// Returns an error message for the UI, or '' on success.
async function withExisting(
    path: unknown,
    action: (path: string) => Promise<string> | void
): Promise<string> {
    if (!isPath(path)) return 'Invalid path';
    const p = clean(path);
    try {
        await lstat(p);
    } catch {
        return 'This item no longer exists';
    }
    return (await action(p)) ?? '';
}

// Only the app's own page may use the API: the top frame, loaded from the app's files (or the
// local dev server while developing). Navigation is already blocked; this is a second lock.
const devUrl = process.env['ELECTRON_RENDERER_URL'];
const devOrigin = devUrl ? new URL(devUrl).origin : null;
function trusted(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
    const frame = event.senderFrame;
    if (!frame || frame !== event.sender.mainFrame) return false;
    try {
        const url = new URL(frame.url);
        return (
            url.protocol === 'file:' ||
            (devOrigin !== null && url.origin === devOrigin)
        );
    } catch {
        return false;
    }
}

type Args = unknown[];
function handle(
    channel: string,
    fn: (event: IpcMainInvokeEvent, ...args: Args) => unknown
): void {
    ipcMain.handle(channel, (event, ...args: Args) => {
        if (!trusted(event)) throw new Error('Request refused');
        return fn(event, ...args);
    });
}
function on(
    channel: string,
    fn: (event: IpcMainEvent, ...args: Args) => void
): void {
    ipcMain.on(channel, (event, ...args: Args) => {
        if (trusted(event)) fn(event, ...args);
    });
}

// A page that reloads (or a window that closes) starts with fresh request ids, so anything still
// running for the old page is cancelled and its late replies are dropped instead of being mistaken
// for the new page's.
function forgetPage(wc: WebContents): void {
    forgetListings(wc);
    forgetSearch(wc);
    forgetTransfers(wc);
    forgetWatched(wc);
}

export function registerIpc(): void {
    app.on('web-contents-created', (_, wc) => {
        wc.on('did-start-navigation', (details) => {
            if (details.isMainFrame && !details.isSameDocument) forgetPage(wc);
        });
        wc.once('destroyed', () => forgetPage(wc));
    });

    handle('fs:locations', () => getLocations());

    handle('fs:list', (event, path: unknown, id: unknown) => {
        if (!isPath(path) || !isId(id)) throw new Error('Invalid list request');
        list(clean(path), event.sender, id);
    });

    on('fs:cancel', (event, id: unknown) => {
        if (isId(id)) cancel(event.sender, id);
    });

    handle('size:start', (event, root: unknown) => {
        if (!isPath(root)) throw new Error('Invalid size request');
        startSizes(clean(root), event.sender);
    });

    // Watched paths are only compared with what the page already has, so they're passed unchanged.
    on('size:watch', (event, paths: unknown) => {
        if (
            Array.isArray(paths) &&
            paths.length <= MAX_WATCH &&
            paths.every(isPath)
        )
            watchSizes(paths, event.sender);
    });

    handle('shell:open', (_, path: unknown) =>
        withExisting(path, (p) => shell.openPath(p))
    );

    handle('shell:reveal', (_, path: unknown) =>
        withExisting(path, (p) => shell.showItemInFolder(p))
    );

    handle('op:mkdir', (_, parent: unknown, name: unknown) =>
        isPath(parent) && isName(name)
            ? makeFolder(clean(parent), name)
            : invalid
    );

    handle('op:rename', (_, path: unknown, name: unknown) =>
        isPath(path) && isName(name) ? renameItem(clean(path), name) : invalid
    );

    handle('op:trash', (_, paths: unknown) => {
        if (!isPathList(paths)) throw new Error('Invalid request');
        return trashItems(paths.map(clean));
    });

    handle('op:delete', (_, paths: unknown) => {
        if (!isPathList(paths)) throw new Error('Invalid request');
        return deleteItems(paths.map(clean));
    });

    handle(
        'op:transfer',
        (
            event,
            id: unknown,
            mode: unknown,
            sources: unknown,
            dest: unknown
        ) => {
            if (
                !isId(id) ||
                typeof mode !== 'string' ||
                !MODES.has(mode) ||
                !isPathList(sources) ||
                !isPath(dest)
            )
                throw new Error('Invalid request');
            // A second job with the same id would take over the first one's conflict answers.
            if (hasTransfer(event.sender, id))
                throw new Error('This operation is already running');
            void transfer(
                event.sender,
                id,
                mode as 'move' | 'copy',
                sources.map(clean),
                clean(dest)
            );
        }
    );

    on('op:resolve', (event, id: unknown, choice: unknown, all: unknown) => {
        if (isId(id) && typeof choice === 'string' && CHOICES.has(choice))
            resolveConflict(
                event.sender,
                id,
                choice as Parameters<typeof resolveConflict>[2],
                all === true
            );
    });

    on('op:cancel', (event, id: unknown) => {
        if (isId(id)) cancelTransfer(event.sender, id);
    });

    handle(
        'search:start',
        (event, id: unknown, root: unknown, query: unknown) => {
            if (
                !isId(id) ||
                !isPath(root) ||
                typeof query !== 'string' ||
                !query.trim() ||
                query.length > 255
            )
                throw new Error('Invalid search');
            startSearch(event.sender, id, clean(root), query.trim());
        }
    );

    on('search:cancel', (event, id: unknown) => {
        if (isId(id)) cancelSearch(event.sender, id);
    });

    on('watch:set', (event, paths: unknown) => {
        if (
            Array.isArray(paths) &&
            paths.length <= MAX_WATCH &&
            paths.every(isPath)
        )
            setWatched(event.sender, paths);
    });

    // Errors in the window go to the local log too.
    on('log:error', (_, message: unknown) => {
        if (typeof message === 'string')
            log('Window error', message.slice(0, 4000));
    });

    handle('app:info', () => appInfo());
    on('app:checkUpdates', () => void checkForUpdates());
    on('app:openLogs', () => openLogFolder());
    on('app:link', (_, kind: unknown) => {
        if (LINK_KINDS.includes(kind as LinkKind)) openLink(kind as LinkKind);
    });

    handle('settings:get', () => loadSettings());
    // The patch is merged and fully re-validated in sanitizeSettings.
    handle('settings:set', (_, patch: unknown) => updateSettings(patch));
    handle('cache:info', () => cacheInfo());
    handle('cache:clear', () => clearCache());

    on('clipboard:write', (_, text: unknown) => {
        if (typeof text === 'string' && text.length <= 10_000_000)
            clipboard.writeText(text);
    });

    handle('menu:popup', (event, entries: unknown, x: unknown, y: unknown) =>
        isMenuEntries(entries)
            ? popupMenu(
                  event.sender,
                  entries,
                  Number.isFinite(x) ? Math.round(x as number) : undefined,
                  Number.isFinite(y) ? Math.round(y as number) : undefined
              )
            : null
    );
}
