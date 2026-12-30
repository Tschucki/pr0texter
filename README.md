<img src="./.github/art/pr0texter.png" alt="Screenshot" height="50px" width="50px">

# pr0texter - Create OC Images for pr0gramm

A modern editor for creating high-quality posts for pr0gramm.

<img src="./.github/art/editor.png" alt="Screenshot" width="100%">

## Features

- Comprehensive rich text editor with TipTap
- Images can be placed, moved and resized freely on the canvas, the text flows around them
- Real-time preview of your posts
- Automatic saving of your work in the browser
- Share, download or copy your finished posts as images
- Made for phones: a reflowed text mode for writing and a layout mode for arranging images by touch
- Installable as an app (PWA) that works offline
- pr0gramm color palette for stylish designs
- Formatting Options
- Text formatting (Bold, Italic, Underlined)
- Headings and paragraphs
- Numbered and unnumbered lists
- Various fonts
- Code blocks
- Tables
- Quotes
- Horizontal lines
- Undo/Redo function

## Technology

- Frontend: Vue 3 with TypeScript, Vite 8
- Backend: Laravel 13 (PHP 8.3+)
- Editor: TipTap 3
- Image generation: in the browser, optionally on the server with Puppeteer
- Styling: Tailwind CSS 4

## How It Works

1. Write your post in the editor
2. Insert images via toolbar, clipboard or drag and drop, then drag them to where you want them
3. The preview updates automatically
4. Share, download or copy the finished image

Drafts and images stay on your device, and the finished image is created there as well. Only if you choose "Server" as
the renderer are text and images sent to the server. Uploaded images are deleted there after 48 hours
(`CANVAS_IMAGE_TTL_HOURS`). The Laravel scheduler has to run for this.

## App (PWA)

- Install it from the menu, the address bar or, on iOS, via Share → Add to Home Screen. Requires HTTPS (or `localhost`).
- Everything except server rendering works offline. The service worker (`resources/pwa/service-worker.js`) is served by
  Laravel at `/service-worker`, which fills in the file list from the Vite manifest.
- A new build is picked up in the background and offered as an update. Nothing reloads while someone is writing.
- Android and Chromium: receives images and text from the system share menu and opens image files ("Open with").
- While `npm run dev` is running, `/service-worker` returns a script that removes the worker and its caches.

The icons and screenshots of the manifest (`public/site.webmanifest`) are in `public/`.

## Development

Requires PHP 8.3+, Composer and Node.js 22.18+.

```bash
composer install && npm install
cp .env.example .env && php artisan key:generate
touch database/database.sqlite && php artisan migrate --seed
composer dev
```

Checks: `npm test`, `npm run types`, `npm run lint`, `vendor/bin/pest`.

## Production

- Set `APP_ENV=production` and `APP_DEBUG=false`. Session cookies are then sent over HTTPS only.
- Run `npm run build`. Server rendering also needs `node_modules` at runtime (`npm ci --omit=dev` is enough).
- Requests are limited per visitor: 20 server renderings per minute, 120 uploads per minute and 600 per day. Behind a CDN,
  add its address ranges to `TRUSTED_PROXIES` (e.g. `PRIVATE_SUBNETS,203.0.113.0/24`), otherwise all visitors share one limit.
- Turn on `CANVAS_CHROME_SANDBOX` if PHP does not run as root and the kernel allows unprivileged user namespaces.

## Roadmap

- More templates for different post types
- Template with selectable background image
- More customization options

## Contributing

This project is open source and contributions are welcome!

## License

Distributed under the AGPL-3.0 License. See [LICENSE](https://github.com/Tschucki/pr0texter/blob/main/LICENSE) for more
information.

## Authors

- **[Tschucki](https://github.com/Tschucki)** - _Maintainer_

## Screenshot of Result

<img src="./.github/art/demo.jpg" alt="Screenshot" width="100%">
