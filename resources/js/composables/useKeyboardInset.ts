import { onBeforeUnmount, onMounted } from 'vue';

/**
 * Stellt die Höhe der Bildschirmtastatur als `--keyboard-inset` bereit. iOS schiebt die Tastatur über die Seite, ohne
 * sie zu verkleinern; Android verkleinert sie dank `interactive-widget` selbst, der Wert ist dort 0.
 */
export function useKeyboardInset() {
    const update = () => {
        const { height, offsetTop, scale } = window.visualViewport!;
        const inset = scale > 1.05 ? 0 : Math.max(0, Math.round(window.innerHeight - height - offsetTop));
        document.documentElement.style.setProperty('--keyboard-inset', `${inset}px`);
    };

    onMounted(() => {
        window.visualViewport?.addEventListener('resize', update);
        window.visualViewport?.addEventListener('scroll', update);
    });
    onBeforeUnmount(() => {
        window.visualViewport?.removeEventListener('resize', update);
        window.visualViewport?.removeEventListener('scroll', update);
        document.documentElement.style.removeProperty('--keyboard-inset');
    });
}
