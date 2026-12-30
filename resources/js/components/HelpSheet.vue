<script setup lang="ts">
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

const open = defineModel<boolean>('open', { required: true });
</script>

<template>
    <Sheet v-model:open="open">
        <SheetContent class="w-full overflow-y-auto sm:max-w-md">
            <SheetHeader class="text-left">
                <SheetTitle>So funktioniert der pr0texter</SheetTitle>
                <SheetDescription>Text schreiben, Bilder platzieren, fertiges Bild teilen.</SheetDescription>
            </SheetHeader>
            <div class="help mt-6 space-y-6 text-sm leading-relaxed">
                <section>
                    <h3>Bilder platzieren</h3>
                    <p>
                        Füge Bilder über „Bild“, aus der Zwischenablage oder per Drag-and-drop ein. Zieh sie an die gewünschte Stelle und skaliere sie
                        an den Ecken. Der Text weicht automatisch aus.
                    </p>
                    <p class="md:hidden">
                        Auf dem Handy schreibst du unter „Text“ in Lesegröße. Unter „Layout“ siehst du den Post, wie er wird, und ordnest die Bilder
                        an.
                    </p>
                    <dl class="max-md:hidden">
                        <div>
                            <dt>Alt</dt>
                            <dd>beim Ziehen halten: nicht einrasten</dd>
                        </div>
                        <div>
                            <dt>Pfeiltasten</dt>
                            <dd>um 1 px verschieben, mit Umschalt um 10 px</dd>
                        </div>
                        <div>
                            <dt>Entf</dt>
                            <dd>Bild löschen</dd>
                        </div>
                        <div>
                            <dt>Strg Z</dt>
                            <dd>rückgängig</dd>
                        </div>
                    </dl>
                </section>
                <section>
                    <h3>Als App nutzen</h3>
                    <p>
                        Installiert startet der pr0texter wie jede andere App und läuft komplett offline. Bilder aus der Galerie kannst du ihm direkt
                        über das Teilen-Menü schicken (Android) oder per „Öffnen mit“ (Desktop).
                    </p>
                    <p>iPhone und iPad: In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“.</p>
                </section>
                <section>
                    <h3>Deine Daten</h3>
                    <p>
                        Entwurf und Bilder bleiben auf deinem Gerät, und dort entsteht auch das fertige Bild. Nur wenn du beim Erzeugen „Server“
                        wählst, gehen Text und Bilder an den Server. Bilder werden dort nach 2 Tagen gelöscht.
                    </p>
                </section>
                <section>
                    <h3>Open Source</h3>
                    <p>
                        Der Code liegt auf
                        <a href="https://github.com/Tschucki/pr0texter" target="_blank" rel="noopener">GitHub</a>. Der Editor basiert auf
                        <a href="https://tiptap.dev/" target="_blank" rel="noopener">TipTap</a>. Geplant sind weitere Templates, zum Beispiel mit
                        Hintergrundbild.
                    </p>
                </section>
            </div>
        </SheetContent>
    </Sheet>
</template>
