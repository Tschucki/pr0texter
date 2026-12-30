/** POST an die eigene Anwendung. Wirft bei jedem Status außerhalb von 2xx. */
export async function post(url: string, body: FormData | object, signal?: AbortSignal): Promise<Response> {
    const isForm = body instanceof FormData;
    const token = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/)?.[1];
    const response = await fetch(url, {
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

    if (!response.ok) {
        const message = await response.json().then(
            (data) => data.message,
            () => null,
        );
        throw new Error(message || `HTTP ${response.status}`);
    }

    return response;
}
