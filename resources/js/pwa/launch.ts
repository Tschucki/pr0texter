/** Startadresse des Kurzbefehls "Neuer Post" (public/site.webmanifest). */
const NEW_POST = '#neu';

let newPost = false;

/**
 * Vor dem Start von Inertia aufrufen: Das merkt sich die Adresse und schreibt sie bei Seitenwechseln zurück. Bliebe
 * die Marke stehen, würde ein späteres Neuladen den Post leeren.
 */
export function readLaunchCommand() {
    newPost = location.hash === NEW_POST;
    if (newPost) history.replaceState(history.state, '', location.pathname + location.search);
}

/** Ob die App für einen leeren Post geöffnet wurde. Gilt nur für den ersten Aufruf. */
export function takeNewPost(): boolean {
    const requested = newPost;
    newPost = false;

    return requested;
}
