<?php

return [
    /*
     * Reverse Proxys, deren X-Forwarded-For die echte Adresse des Besuchers nennt. Davon hängen die Limits pro Besucher
     * ab. Standard sind private Adressen, also Proxys auf demselben Server oder im Docker-Netz. Steht ein CDN wie
     * Cloudflare davor, gehören dessen Adressbereiche dazu (Liste mit Kommas).
     */
    'proxies' => env('TRUSTED_PROXIES', 'PRIVATE_SUBNETS'),
];
