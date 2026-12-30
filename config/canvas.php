<?php

return [
    /*
     * So lange bleiben hochgeladene Bilder auf dem Server. Die signierten URLs gelten genauso lange,
     * damit Bilder in gespeicherten Entwürfen nicht vor dem Löschen der Datei verschwinden.
     */
    'image_ttl_hours' => (int) env('CANVAS_IMAGE_TTL_HOURS', 48),
];
