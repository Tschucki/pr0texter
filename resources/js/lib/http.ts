const send = (url: string, body: FormData | object, signal?: AbortSignal) => {
    const isForm = body instanceof FormData;
    const token = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/)?.[1];

    return fetch(url, {
        method: 'POST',
        body: isForm ? body : JSON.stringify(body),
        signal,
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            ...(isForm ? {} : { 'Content-Type': 'application/json' }),
            ...(token ? { 'X-XSRF-TOKEN': decodeURIComponent(token) } : {}),
        },
    });
};

/** POST an die eigene Anwendung. Wirft bei jedem Status außerhalb von 2xx. */
export async function post(url: string, body: FormData | object, signal?: AbortSignal): Promise<Response> {
    let response = await send(url, body, signal);

    // Die Seite kommt aus dem Cache der App, die Session kann also abgelaufen sein. Ein Aufruf erneuert das Token.
    if (response.status === 419) {
        await fetch(route('legal-notice'), { cache: 'no-store', signal });
        response = await send(url, body, signal);
    }

    if (!response.ok) {
        const message = await response.json().then(
            (data) => data.message,
            () => null,
        );
        throw new Error(message || `HTTP ${response.status}`);
    }

    return response;
}
