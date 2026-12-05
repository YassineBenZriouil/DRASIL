import type { WebContents } from 'electron';
import type { Worker } from 'node:worker_threads';
import { log } from '../log';
import type { SearchEvent } from '../../shared/fs-types';
import { currentSettings } from '../settings';
import type { SearchRequest } from './search-worker';
import createWorker from './search-worker?nodeWorker';

let worker: Worker | null = null;
let nextId = 1;
// One search runs at a time; the window that started the latest one gets its results. The worker
// sees its own ids, so a reloaded page reusing an old id can't receive (or restart) an old search.
let current: { id: number; clientId: number; owner: WebContents } | null = null;

function post(msg: SearchRequest): void {
    if (!worker) {
        const w = createWorker({});
        w.on('message', (event: SearchEvent) => {
            const c = current;
            // Replies for older searches are stale; the page only shows its latest one.
            if (!c || event.id !== c.id) return;
            if (event.type === 'done') current = null;
            if (!c.owner.isDestroyed())
                c.owner.send('search:event', { ...event, id: c.clientId });
        });
        w.on('error', (err) => log('Search worker failed:', err));
        w.on('exit', () => {
            worker = null;
            const c = current;
            current = null;
            // End the running search honestly instead of leaving it "searching" forever.
            if (c && !c.owner.isDestroyed())
                c.owner.send('search:event', {
                    id: c.clientId,
                    type: 'done',
                    coverage: {
                        folders: 0,
                        unreadable: 0,
                        unreadableSamples: [],
                        excluded: 0,
                        limited: false,
                        cancelled: true,
                    },
                } satisfies SearchEvent);
        });
        worker = w;
    }
    worker.postMessage(msg);
}

export function startSearch(
    sender: WebContents,
    id: number,
    root: string,
    query: string
): void {
    current = { id: nextId++, clientId: id, owner: sender };
    post({
        type: 'search',
        id: current.id,
        root,
        query,
        excludes: currentSettings()?.excludes ?? [],
    });
}

export function cancelSearch(sender: WebContents, id: number): void {
    // The cancelled search still reports 'done' (marked cancelled), so it stays current until then.
    if (current && current.owner === sender && current.clientId === id)
        post({ type: 'cancel', id: current.id });
}

// The page reloaded or closed: stop its search and drop the rest of its replies.
export function forgetSearch(owner: WebContents): void {
    if (!current || current.owner !== owner) return;
    if (worker) worker.postMessage({ type: 'cancel', id: current.id });
    current = null;
}
