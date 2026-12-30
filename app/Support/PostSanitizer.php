<?php

namespace App\Support;

use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;
use Symfony\Component\HtmlSanitizer\Visitor\AttributeSanitizer\AttributeSanitizerInterface;

/**
 * Lässt nur durch, was der Editor erzeugt. Alles andere (style, meta, iframe, img, svg, ...) fällt samt Inhalt weg,
 * bevor Chrome es zu sehen bekommt.
 */
class PostSanitizer implements AttributeSanitizerInterface
{
    private const ELEMENTS = [
        'blockquote', 'br', 'code', 'col', 'colgroup', 'div', 'em', 'h1', 'h2', 'h3', 'hr', 'li', 'ol', 'p', 'pre', 's',
        'span', 'strong', 'table', 'tbody', 'td', 'th', 'tr', 'u', 'ul',
    ];

    private const ATTRIBUTES = ['class', 'colspan', 'rowspan', 'start', 'style', 'type'];

    private const PROPERTIES = ['color', 'font-family', 'font-size', 'height', 'min-width', 'text-align', 'width'];

    public static function clean(string $html): string
    {
        $config = (new HtmlSanitizerConfig)->withMaxInputLength(-1)->withAttributeSanitizer(new self);

        foreach (self::ELEMENTS as $element) {
            $config = $config->allowElement($element, self::ATTRIBUTES);
        }

        return (new HtmlSanitizer($config))->sanitize($html);
    }

    public function getSupportedElements(): ?array
    {
        return null;
    }

    public function getSupportedAttributes(): ?array
    {
        return ['style'];
    }

    public function sanitizeAttribute(string $element, string $attribute, string $value, HtmlSanitizerConfig $config): ?string
    {
        $declarations = array_filter(explode(';', $value), function (string $declaration) {
            [$property, $value] = [...explode(':', $declaration, 2), ''];

            return in_array(strtolower(trim($property)), self::PROPERTIES, true)
                && preg_match('/^[\w\s.,%#()"\'+-]+$/u', $value)
                && ! preg_match('/\b(url|image|image-set|attr|var|env)\s*\(/i', $value);
        });

        return $declarations ? implode(';', $declarations) : null;
    }
}
