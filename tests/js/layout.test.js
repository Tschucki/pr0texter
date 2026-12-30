import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    alignImage,
    CANVAS_WIDTH,
    CONTENT_WIDTH,
    fillWidth,
    moveImage,
    PADDING_X,
    placeImage,
    resizeImage,
    wrapBands,
} from '../../resources/js/canvas/layout.ts';

const image = (overrides = {}) => ({ id: 'a', src: '', alt: '', x: 400, y: 116, width: 200, height: 100, wrap: 'auto', ...overrides });
const column = ({ left, right }) => CONTENT_WIDTH - left - right;

test('ohne Bilder wird kein Platz reserviert', () => {
    assert.deepEqual(wrapBands([]), []);
});

test('Text läuft über dem Bild voll und daneben auf der breiteren Seite', () => {
    const [above, beside, ...rest] = wrapBands([image()]);

    assert.equal(rest.length, 0);
    assert.equal(column(above), CONTENT_WIDTH);
    assert.equal(above.height, 116 - 16 - 8);
    assert.equal(beside.height, 100 + 2 * 8);
    assert.equal(beside.right, 0);
    assert.equal(beside.left, 400 + 200 + 24 - PADDING_X);
});

test('der gewählte Umfluss bestimmt die Seite', () => {
    assert.equal(wrapBands([image({ wrap: 'left' })])[1].left, 0);
    assert.equal(wrapBands([image({ wrap: 'right' })])[1].right, 0);
    assert.equal(column(wrapBands([image({ wrap: 'none' })])[1]), 0);
});

test('zu schmale Lücken bleiben leer', () => {
    assert.equal(column(wrapBands([image({ x: 100, width: 850 })])[1]), 0);
});

test('zwischen zwei Bildern läuft der Text in der Mitte', () => {
    const bands = wrapBands([image({ x: 8 }), image({ id: 'b', x: 844 })]);

    assert.ok(bands[1].left > 0 && bands[1].right > 0);
    assert.equal(column(bands[1]), 844 - 8 - 200 - 2 * 24);
});

test('die Streifen reichen immer bis unter das tiefste Bild', () => {
    for (let run = 0; run < 500; run++) {
        const random = (max) => Math.floor(Math.random() * max);
        const images = Array.from({ length: 1 + random(6) }, (_, id) => {
            const width = 40 + random(900);
            const wrap = ['auto', 'left', 'right', 'none'][random(4)];

            return image({ id, x: random(CANVAS_WIDTH - width), y: random(2000), width, height: 20 + random(600), wrap });
        });
        const bands = wrapBands(images);
        const bottom = Math.max(...images.map(({ y, height }) => y + height + 8 - 16));

        assert.equal(
            bands.reduce((sum, { height }) => sum + height, 0),
            Math.max(0, bottom),
            JSON.stringify(images),
        );
        assert.ok(
            bands.every((band) => band.height > 0 && band.left >= 0 && band.right >= 0 && column(band) >= 0),
            JSON.stringify(images),
        );
    }
});

test('neue Bilder sind höchstens halb so breit und überlappen nicht', () => {
    const first = image(placeImage([], 2000, 1000, { y: 50 }));
    assert.deepEqual([first.width, first.height, first.x + first.width], [518, 259, CANVAS_WIDTH - PADDING_X]);

    const second = placeImage([first], 2000, 1000, { y: 60 });
    assert.ok(second.y >= first.y + first.height);
});

test('Bilder bleiben beim Verschieben auf der Leinwand und rasten ein', () => {
    assert.deepEqual(pick(moveImage(image(), -500, -500, []).image), [0, 0]);
    assert.equal(moveImage(image(), 5000, 0, []).image.x, CANVAS_WIDTH - 200);

    const snapped = moveImage(image(), 422, 300, [], 8);
    assert.equal(snapped.image.x, CANVAS_WIDTH / 2 - 100);
    assert.equal(snapped.guides.x, CANVAS_WIDTH / 2);
    assert.equal(moveImage(image(), 422, 300, [], 0).image.x, 422);
});

test('beim Skalieren bleiben Gegenecke und Seitenverhältnis erhalten', () => {
    for (const corner of ['nw', 'ne', 'sw', 'se']) {
        const pointer = { x: corner.endsWith('w') ? 300 : 700, y: corner.startsWith('n') ? 66 : 266 };
        const { image: result } = resizeImage(image(), corner, pointer, []);

        assert.equal(result.width / result.height, 2, corner);
        assert.ok(result.width > 200, corner);
        assert.equal(corner.endsWith('w') ? result.x + result.width : result.x, corner.endsWith('w') ? 600 : 400, corner);
        assert.equal(corner.startsWith('n') ? result.y + result.height : result.y, corner.startsWith('n') ? 216 : 116, corner);
    }
});

test('Skalieren endet an Leinwandrand und Mindestgröße', () => {
    const wide = resizeImage(image(), 'se', { x: 9999, y: 0 }, []).image;
    assert.equal(wide.x + wide.width, CANVAS_WIDTH);
    assert.equal(resizeImage(image(), 'se', { x: 0, y: 0 }, []).image.width, 40);
});

function pick({ x, y }) {
    return [x, y];
}

test('Ausrichten hält den Rand ein, auch bei zu breiten Bildern', () => {
    assert.equal(alignImage(image(), 'left').x, PADDING_X);
    assert.equal(alignImage(image(), 'center').x, (CANVAS_WIDTH - 200) / 2);
    assert.equal(alignImage(image(), 'right').x, CANVAS_WIDTH - PADDING_X - 200);
    assert.equal(alignImage(image({ width: CANVAS_WIDTH }), 'left').x, 0);
});

test('volle Breite behält das Seitenverhältnis', () => {
    const { x, width, height } = fillWidth(image());

    assert.deepEqual([x, width, height], [PADDING_X, CONTENT_WIDTH, CONTENT_WIDTH / 2]);
});
