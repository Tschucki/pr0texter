import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    Bold,
    Code,
    Heading1,
    Heading2,
    Heading3,
    Italic,
    List,
    ListOrdered,
    Minus,
    Pilcrow,
    Quote,
    Redo2,
    RemoveFormatting,
    Strikethrough,
    Underline,
    Undo2,
} from '@lucide/vue';
import type { ChainedCommands, Editor } from '@tiptap/vue-3';
import type { Component } from 'vue';
import { fontFamilyOptions, fontSizeOptions } from './options';
import { useEditorState } from './useEditorState';

/** Alle Werkzeuge des Editors. Desktop-Leiste und mobile Leiste zeigen dieselben, nur anders angeordnet. */
export type Tool = {
    name: string;
    label: string;
    icon: Component;
    active?: (editor: Editor) => boolean;
    run: (chain: ChainedCommands, editor: Editor) => ChainedCommands;
};
type Action = Pick<Tool, 'label' | 'run'>;

export const styles: Tool[] = [
    { name: 'paragraph', label: 'Absatz', icon: Pilcrow, active: (e) => e.isActive('paragraph'), run: (c) => c.setParagraph() },
    ...([Heading1, Heading2, Heading3] as Component[]).map((icon, index): Tool => {
        const level = (index + 1) as 1 | 2 | 3;

        return {
            name: `h${level}`,
            label: `Überschrift ${level}`,
            icon,
            active: (e) => e.isActive('heading', { level }),
            run: (c) => c.toggleHeading({ level }),
        };
    }),
];

export const marks: Tool[] = [
    { name: 'bold', label: 'Fett', icon: Bold, active: (e) => e.isActive('bold'), run: (c) => c.toggleBold() },
    { name: 'italic', label: 'Kursiv', icon: Italic, active: (e) => e.isActive('italic'), run: (c) => c.toggleItalic() },
    { name: 'underline', label: 'Unterstrichen', icon: Underline, active: (e) => e.isActive('underline'), run: (c) => c.toggleUnderline() },
    { name: 'strike', label: 'Durchgestrichen', icon: Strikethrough, active: (e) => e.isActive('strike'), run: (c) => c.toggleStrike() },
];

export const alignments: Tool[] = (
    [
        ['left', 'Linksbündig', AlignLeft],
        ['center', 'Zentriert', AlignCenter],
        ['right', 'Rechtsbündig', AlignRight],
        ['justify', 'Blocksatz', AlignJustify],
    ] as [string, string, Component][]
).map(([name, label, icon]) => ({
    name: `align-${name}`,
    label,
    icon,
    active: (e) => e.isActive({ textAlign: name }),
    run: (c) => c.setTextAlign(name),
}));

export const blocks: Tool[] = [
    { name: 'bulletList', label: 'Aufzählung', icon: List, active: (e) => e.isActive('bulletList'), run: (c) => c.toggleBulletList() },
    { name: 'orderedList', label: 'Nummerierung', icon: ListOrdered, active: (e) => e.isActive('orderedList'), run: (c) => c.toggleOrderedList() },
    { name: 'blockquote', label: 'Zitat', icon: Quote, active: (e) => e.isActive('blockquote'), run: (c) => c.toggleBlockquote() },
    { name: 'codeBlock', label: 'Codeblock', icon: Code, active: (e) => e.isActive('codeBlock'), run: (c) => c.toggleCodeBlock() },
    { name: 'rule', label: 'Trennlinie', icon: Minus, run: (c) => c.setHorizontalRule() },
];

export const history: Tool[] = [
    { name: 'undo', label: 'Rückgängig', icon: Undo2, run: (c) => c.undo() },
    { name: 'redo', label: 'Wiederholen', icon: Redo2, run: (c) => c.redo() },
];

export const clearFormatting: Tool = {
    name: 'clear',
    label: 'Formatierung entfernen',
    icon: RemoveFormatting,
    run: (c) => c.clearNodes().unsetAllMarks(),
};

export const insertTable: Action = { label: 'Tabelle einfügen', run: (c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }) };
export const deleteTable: Action = { label: 'Tabelle löschen', run: (c) => c.deleteTable() };
export const tableActions: Action[][] = [
    [
        { label: 'Spalte davor', run: (c) => c.addColumnBefore() },
        { label: 'Spalte danach', run: (c) => c.addColumnAfter() },
        { label: 'Spalte löschen', run: (c) => c.deleteColumn() },
    ],
    [
        { label: 'Zeile davor', run: (c) => c.addRowBefore() },
        { label: 'Zeile danach', run: (c) => c.addRowAfter() },
        { label: 'Zeile löschen', run: (c) => c.deleteRow() },
    ],
    [
        { label: 'Kopfzelle', run: (c) => c.toggleHeaderCell() },
        { label: 'Verbinden/teilen', run: (c) => c.mergeOrSplit() },
        { label: 'Rahmen an/aus', run: (c, e) => c.updateAttributes('table', { borderless: !e.getAttributes('table').borderless }) },
    ],
];

export const runTool = (editor: Editor, tool: Action) => tool.run(editor.chain().focus(), editor).run();

const toggles = [...styles, ...marks, ...alignments, ...blocks].filter((tool) => tool.active);

export type ToolState = {
    active: Record<string, boolean>;
    table: boolean;
    undo: boolean;
    redo: boolean;
    style: string;
    font: string;
    size: string;
    color: string;
};

export function useToolState(editor: Editor) {
    let active: Record<string, boolean> = {};

    return useEditorState<ToolState>(editor, () => {
        const current = Object.fromEntries(toggles.map((tool) => [tool.name, tool.active!(editor)]));
        // Gleiches Objekt behalten, solange sich nichts ändert, sonst zeichnet die Leiste bei jedem Tastendruck neu.
        if (toggles.some(({ name }) => current[name] !== active[name])) active = current;
        const { fontFamily, fontSize, color } = editor.getAttributes('textStyle');

        return {
            active,
            table: editor.isActive('table'),
            undo: editor.can().undo(),
            redo: editor.can().redo(),
            style: styles.find(({ name }) => active[name])?.label ?? 'Absatz',
            font: fontFamilyOptions.find(({ value }) => value === fontFamily)?.name ?? 'Inter',
            size: fontSizeOptions.find(({ value }) => value === fontSize)?.name ?? 'Größe',
            color: color ?? '#f2f5f4',
        };
    });
}
