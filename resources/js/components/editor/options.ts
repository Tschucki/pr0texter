import type { Wrap } from '@/canvas/layout';

export const colorOptions = [
    { name: 'Standard-Schriftfarbe', value: '#f2f5f4' },
    { name: 'Gebannt', value: '#444444' },
    { name: 'Fliesentisch', value: '#6c432b' },
    { name: 'Neuschwuchtel', value: '#e108e9' },
    { name: 'Schwuchtel', value: '#ffffff' },
    { name: 'Edler Spender', value: '#1cb992' },
    { name: 'Altschwuchtel', value: '#5bb91c' },
    { name: 'Mittelaltschwuchtel', value: '#addc8d' },
    { name: 'Wichtel', value: '#c52b2f' },
    { name: 'Moderator', value: '#008fff' },
    { name: 'Alt-Moderator', value: '#7fc7ff' },
    { name: 'Administrator', value: '#ff9900' },
    { name: 'System-Bot', value: '#ffc166' },
    { name: 'Nutzer-Bot', value: '#10366f' },
    { name: 'Lebende Legende', value: '#1cb992' },
    { name: 'Community-Helfer', value: '#c52b2f' },
    { name: 'Alt-Helfer', value: '#ea9fa1' },
    { name: 'Richtiges Grau', value: '#161618' },
    { name: 'pr0gramm Orange', value: '#ee4d2e' },
    { name: 'pr0gramm-Logo-Orange', value: '#d23c22' },
    { name: 'Standard-Schriftfarbe (ausgegraut)', value: '#888888' },
    { name: 'Linkfarbe', value: '#75c0c7' },
    { name: '"IRGENDWAS DOOFES IST PASSIERT"-Farbe', value: '#fc8833' },
    { name: 'Alternative Hintergrundfarbe (cha0s-Grau)', value: '#212121' },
    { name: 'Gelb vom pr0mium-Post', value: '#f7c516' },
    { name: 'SFW-Grün', value: '#5cb85c' },
    { name: 'NSFW-Orange', value: '#f0ad4e' },
    { name: 'NSFL-Rot', value: '#d9534f' },
    { name: 'pr0moim-Auswahlteile', value: '#222222' },
    { name: 'Ehemalige Hintergrundfarbe der Kommentare', value: '#2a2e31' },
    { name: 'Altes pr0gramm', value: '#ff0082' },
    { name: 'bewährtes Orange', value: '#ee4d2e' },
    { name: 'angenehmes Grün', value: '#1db992' },
    { name: 'Olivgrün des Friedens', value: '#bfbc06' },
    { name: 'mega episches Blau', value: '#008fff' },
];

export const fontSizeOptions = [
    { name: 'Klein', value: '1rem' },
    { name: 'Normal', value: '1.8rem' },
    { name: 'Groß', value: '3rem' },
    { name: 'Sehr groß', value: '5rem' },
    { name: 'Riesig', value: '6.5rem' },
];

export const fontFamilyOptions = [
    { name: 'Sans Serif', value: 'sans-serif' },
    { name: 'Inter', value: 'Inter, sans-serif' },
    { name: 'Montserrat', value: 'Montserrat, sans-serif' },
    { name: 'Futura', value: 'Futura, sans-serif' },
    { name: 'Courier New', value: '"Courier New", Courier, monospace' },
    { name: 'Georgia', value: 'Georgia, serif' },
    { name: 'Times New Roman', value: '"Times New Roman", Times, serif' },
    { name: 'Verdana', value: 'Verdana, sans-serif' },
    { name: 'Roboto', value: 'Roboto, sans-serif' },
];

export const wrapOptions: { value: Wrap; name: string }[] = [
    { value: 'auto', name: 'Automatisch' },
    { value: 'left', name: 'Nur links' },
    { value: 'right', name: 'Nur rechts' },
    { value: 'none', name: 'Kein Text' },
];
