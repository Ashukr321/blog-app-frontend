"use client";

import { useEffect, useState } from "react";

/**
 * Calls `load` on mount and whenever `deps` change. `reload()` fetches again
 * while keeping the current data on screen; `setData` replaces it locally.
 */
export function useFetch<T>(load: () => Promise<T>, deps: unknown[]) {
    const key = JSON.stringify(deps);
    const [run, setRun] = useState(0);
    const [res, setRes] = useState<{ key?: string; data?: T; error?: unknown }>(
        {},
    );

    useEffect(() => {
        let live = true;
        load().then(
            (data) => live && setRes({ key, data }),
            (error) => live && setRes({ key, error }),
        );
        return () => {
            live = false;
        };
        // `load` is a new function every render; `key` captures what it depends on.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, run]);

    const fresh = res.key === key;
    return {
        data: fresh ? res.data : undefined,
        error: fresh ? res.error : undefined,
        loading: !fresh,
        reload: () => setRun((n) => n + 1),
        setData: (data: T) => setRes({ key, data }),
    };
}
