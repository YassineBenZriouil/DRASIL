// One modal <dialog> for every prompt: rename, new folder, confirmations, name conflicts.
// Requests are queued, so prompts from several operations never overlap.

export interface DialogButton {
    label: string;
    value: string;
    kind?: 'primary' | 'danger';
}

export interface DialogOptions {
    title: string;
    body?: string[];
    input?: {
        value: string;
        // Characters to preselect from the start (e.g. the name without its extension).
        select?: number;
        validate?: (value: string) => string | null;
    };
    checkbox?: string;
    buttons: DialogButton[];
    // Returned when the dialog is dismissed with Escape.
    cancelValue?: string;
}

export interface DialogResult {
    value: string;
    input: string;
    checked: boolean;
}

const dialog = document.getElementById('dialog') as HTMLDialogElement;
let queue: Promise<unknown> = Promise.resolve();

export function isDialogOpen(): boolean {
    return dialog.open;
}

export function showDialog(o: DialogOptions): Promise<DialogResult | null> {
    const run = queue.then(() => present(o));
    queue = run.catch(() => {});
    return run;
}

function present(o: DialogOptions): Promise<DialogResult | null> {
    return new Promise((resolve) => {
        const form = document.createElement('form');
        form.method = 'dialog';
        const title = document.createElement('h2');
        title.id = 'dialog-title';
        title.textContent = o.title;
        form.append(title);
        dialog.setAttribute('aria-labelledby', 'dialog-title');
        for (const line of o.body ?? []) {
            const p = document.createElement('p');
            p.textContent = line;
            form.append(p);
        }

        let input: HTMLInputElement | null = null;
        const error = document.createElement('p');
        error.className = 'field-error';
        error.id = 'dialog-error';
        error.setAttribute('role', 'alert');
        // Invalid input: red border, a shake and words (never the colour alone).
        const showError = (problem: string | null, shake = false): void => {
            error.textContent = problem ?? '';
            if (!input) return;
            if (problem) {
                input.setAttribute('aria-invalid', 'true');
                input.setAttribute('aria-describedby', error.id);
                if (shake) {
                    input.style.animation = 'none';
                    void input.offsetWidth;
                    input.style.animation = '';
                }
            } else {
                input.removeAttribute('aria-invalid');
                input.removeAttribute('aria-describedby');
            }
        };
        if (o.input) {
            input = document.createElement('input');
            input.type = 'text';
            input.value = o.input.value;
            input.spellcheck = false;
            input.setAttribute('aria-label', o.title);
            const check = (): void =>
                showError(o.input!.validate?.(input!.value) ?? null);
            input.addEventListener('input', check);
            // Enter submits with the primary action (Cancel comes first in the row, so the
            // browser's implicit submit would pick it).
            input.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' || e.isComposing) return;
                e.preventDefault();
                form.requestSubmit(preferred ?? undefined);
            });
            form.append(input, error);
        }

        let checkbox: HTMLInputElement | null = null;
        if (o.checkbox) {
            const label = document.createElement('label');
            checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            label.className = 'check';
            label.append(checkbox, o.checkbox);
            form.append(label);
        }

        const row = document.createElement('div');
        row.className = 'buttons';
        // YBZ order: Cancel first, the one primary (or the danger action) last on the right.
        // In a destructive confirm the safe choice is a ghost button that still gets focus.
        const hasDanger = o.buttons.some((b) => b.kind === 'danger');
        const isCancelValue = (v: string): boolean =>
            v === 'cancel' || v === o.cancelValue;
        const rank = (b: DialogButton): number =>
            b.kind === 'danger' || (b.kind === 'primary' && !hasDanger)
                ? 2
                : isCancelValue(b.value)
                  ? 0
                  : 1;
        let preferred: HTMLButtonElement | null = null;
        for (const b of [...o.buttons].sort((a, c) => rank(a) - rank(c))) {
            const button = document.createElement('button');
            button.type = 'submit';
            button.value = b.value;
            button.textContent = b.label;
            if (b.kind === 'danger') button.className = 'danger';
            else if (b.kind === 'primary' && !hasDanger)
                button.className = 'primary';
            if (b.kind === 'primary') preferred = button;
            row.append(button);
        }
        form.append(row);

        const finish = (result: DialogResult | null): void => {
            dialog.removeEventListener('cancel', onCancel);
            dialog.close();
            resolve(result);
        };
        const onCancel = (e: Event): void => {
            e.preventDefault();
            finish(
                o.cancelValue === undefined
                    ? null
                    : {
                          value: o.cancelValue,
                          input: input?.value ?? '',
                          checked: checkbox?.checked ?? false,
                      }
            );
        };
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitter = (e as SubmitEvent)
                .submitter as HTMLButtonElement | null;
            // Enter in the text field acts as the primary button.
            const value =
                submitter?.value ??
                o.buttons.find((b) => b.kind === 'primary')?.value ??
                o.buttons[0]!.value;
            const isCancel = value === o.cancelValue || value === 'cancel';
            if (input && !isCancel) {
                const problem = o.input!.validate?.(input.value) ?? null;
                if (problem) {
                    showError(problem, true);
                    input.focus();
                    return;
                }
            }
            if (isCancel && o.cancelValue === undefined) return finish(null);
            finish({
                value,
                input: input?.value ?? '',
                checked: checkbox?.checked ?? false,
            });
        });
        dialog.addEventListener('cancel', onCancel);
        dialog.replaceChildren(form);
        dialog.showModal();
        if (input) {
            input.focus();
            input.setSelectionRange(0, o.input!.select ?? input.value.length);
        } else {
            (preferred ?? row.querySelector('button'))?.focus();
        }
    });
}
