<?php

return [
    /*
     * So lange bleiben hochgeladene Bilder auf dem Server. Die signierten URLs gelten genauso lange,
     * damit Bilder in gespeicherten Entwürfen nicht vor dem Löschen der Datei verschwinden.
     */
    'image_ttl_hours' => (int) env('CANVAS_IMAGE_TTL_HOURS', 48),

    /* Ein kleines, stark komprimiertes Bild kann ausgepackt Gigabytes belegen. Handyfotos kommen verkleinert an. */
    'max_image_pixels' => 40_000_000,

    /* Unter dieser Grenze nimmt der Server keine Bilder mehr an, damit Uploads nicht die Platte füllen. */
    'min_free_disk_mb' => (int) env('CANVAS_MIN_FREE_DISK_MB', 500),

    /* So viele Posts zeichnet der Server gleichzeitig. Jeder startet ein eigenes Chrome. */
    'max_browsers' => (int) env('CANVAS_MAX_BROWSERS', 3),

    /*
     * Chrome-Sandbox beim Server-Rendering. Empfohlen, setzt aber voraus, dass PHP nicht als root läuft und der Kernel
     * unprivilegierte User-Namespaces erlaubt.
     */
    'chrome_sandbox' => (bool) env('CANVAS_CHROME_SANDBOX', false),
];
