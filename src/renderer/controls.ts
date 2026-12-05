// Shared YBZ form controls for the panels and dialogs: a select with an outline chevron, and a
// segmented control (radiogroup, arrow keys move the choice).
import { icon } from './icons';

export function selectControl<T extends string | number>(
    options: [string, T][],
    value: T,
    onChange: (v: T) => void
): { wrap: HTMLElement; select: HTMLSelectElement } {
    const wrap = document.createElement('span');
    wrap.className = 'select-wrap';
    const s = document.createElement('select');
    options.forEach(([text], i) => s.append(new Option(text, String(i))));
    s.selectedIndex = Math.max(
        0,
        options.findIndex(([, v]) => v === value)
    );
    s.addEventListener('change', () => onChange(options[s.selectedIndex]![1]));
    wrap.append(s, icon('chevronDown', 14));
    return { wrap, select: s };
}

// A labelled row: text on the left, a select on the right.
export function selectField<T extends string | number>(
    label: string,
    options: [string, T][],
    value: T,
    onChange: (v: T) => void,
    className = 'field'
): HTMLLabelElement {
    const l = document.createElement('label');
    l.className = className;
    const text = document.createElement('span');
    text.textContent = label;
    l.append(text, selectControl(options, value, onChange).wrap);
    return l;
}

export function checkField(
    label: string | (Node | string)[],
    checked: boolean,
    onChange: (v: boolean) => void
): HTMLLabelElement {
    const l = document.createElement('label');
    l.className = 'check';
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.checked = checked;
    c.addEventListener('change', () => onChange(c.checked));
    l.append(c, ...(typeof label === 'string' ? [label] : label));
    return l;
}

export function segmented<T extends string>(
    label: string,
    options: [string, T][],
    value: T,
    onChange: (v: T) => void
): HTMLElement {
    const group = document.createElement('div');
    group.className = 'segmented';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', label);
    const buttons = options.map(([text, v]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.textContent = text;
        b.dataset.value = v;
        b.addEventListener('click', () => choose(v, false));
        return b;
    });
    const choose = (v: T, focus: boolean): void => {
        buttons.forEach((b) => {
            const on = b.dataset.value === v;
            b.setAttribute('aria-checked', String(on));
            b.tabIndex = on ? 0 : -1;
            if (on && focus) b.focus();
        });
        if (v !== value) {
            value = v;
            onChange(v);
        }
    };
    group.addEventListener('keydown', (e) => {
        const step =
            e.key === 'ArrowRight' || e.key === 'ArrowDown'
                ? 1
                : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
                  ? -1
                  : 0;
        if (!step) return;
        e.preventDefault();
        const i = options.findIndex(([, v]) => v === value);
        const next = options[(i + step + options.length) % options.length]!;
        choose(next[1], true);
    });
    group.append(...buttons);
    // Initial state without firing onChange.
    buttons.forEach((b) => {
        const on = b.dataset.value === value;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
    });
    return group;
}

// A settings row: label on the left, any control on the right.
export function settingRow(label: string, control: HTMLElement): HTMLElement {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const text = document.createElement('span');
    text.textContent = label;
    const id = `row-${Math.random().toString(36).slice(2, 9)}`;
    text.id = id;
    const target =
        control.querySelector('select, [role="radiogroup"]') ?? control;
    target.setAttribute('aria-labelledby', id);
    row.append(text, control);
    return row;
}
