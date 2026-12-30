<img src="./.github/art/pr0texter.png" alt="Screenshot" height="50px" width="50px">

# pr0texter - Create OC Images for pr0gramm

A modern editor for creating high-quality posts for pr0gramm.

<img src="./.github/art/editor.png" alt="Screenshot" width="100%">

## Features

- Comprehensive rich text editor with TipTap
- Images can be placed, moved and resized freely on the canvas, the text flows around them
- Real-time preview of your posts
- Automatic saving of your work in the browser
- Instant download of your finished posts as images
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
4. Download the finished image

All uploaded images are automatically deleted from the server after 48 hours (`CANVAS_IMAGE_TTL_HOURS`). The Laravel
scheduler has to run for this.

## Development

Requires PHP 8.3+, Composer and Node.js 22.18+.

```bash
composer install && npm install
cp .env.example .env && php artisan key:generate
touch database/database.sqlite && php artisan migrate --seed
composer dev
```

Checks: `npm test`, `npm run types`, `npm run lint`, `vendor/bin/pest`.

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
