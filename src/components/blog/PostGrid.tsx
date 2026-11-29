"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import PostCard from "@/components/blog/PostCard";
import { useFetch } from "@/hooks/useFetch";
import type { Page, Post } from "@/types/post";
import { errorMessage } from "@/utils/apiClient";

/** Loads the first page on mount; give it a `key` to start over (e.g. a different author). */
type Props = {
    load: (cursor?: string) => Promise<Page<Post>>;
    empty: React.ReactNode;
};

const GridSkeleton = () => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
        ))}
    </div>
);

// The API is cursor-based, so pages are fetched in order and kept; Previous just steps back.
export default function PostGrid({ load, empty }: Props) {
    const first = useFetch(() => load(), []);
    const [more, setMore] = useState<Page<Post>[]>([]);
    const [page, setPage] = useState(0);
    const [fetching, setFetching] = useState(false);

    if (first.loading) return <GridSkeleton />;
    if (!first.data)
        return (
            <p className="text-destructive text-sm">
                {errorMessage(first.error)}
            </p>
        );

    const pages = [first.data, ...more];
    const current = pages[Math.min(page, pages.length - 1)].data;
    if (!current.length) return <>{empty}</>;

    const nextCursor = pages[pages.length - 1].meta.nextCursor;
    const canNext = page < pages.length - 1 || !!nextCursor;
    const goTo = async (p: number) => {
        if (p >= pages.length) {
            setFetching(true);
            try {
                const next = await load(nextCursor ?? undefined);
                setMore((m) => [...m, next]);
            } catch (e) {
                toast.error(errorMessage(e));
                return;
            } finally {
                setFetching(false);
            }
        }
        setPage(p);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <>
            {fetching ? (
                <GridSkeleton />
            ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {current.map((p) => (
                        <PostCard key={p.id} post={p} />
                    ))}
                </div>
            )}
            {(page > 0 || canNext) && (
                <nav
                    aria-label="Pagination"
                    className="mt-10 flex items-center justify-center gap-3"
                >
                    <Button
                        variant="outline"
                        disabled={page === 0}
                        onClick={() => goTo(page - 1)}
                    >
                        <ChevronLeft /> Previous
                    </Button>
                    <span className="text-muted-foreground min-w-16 text-center text-sm">
                        Page {page + 1}
                    </span>
                    <Button
                        variant="outline"
                        disabled={!canNext || fetching}
                        onClick={() => goTo(page + 1)}
                    >
                        Next <ChevronRight />
                    </Button>
                </nav>
            )}
        </>
    );
}
