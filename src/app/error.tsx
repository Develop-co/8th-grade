"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 bg-bg px-8 text-center">
      <h1 className="m-0 text-[1.1rem] font-extrabold">Something went wrong</h1>
      <p className="m-0 text-[0.84rem] leading-relaxed text-muted">
        TOT hit an unexpected problem loading this screen. Your saved history is not affected.
      </p>
      <button type="button" onClick={reset} className="mt-2 rounded-xl bg-green px-6 py-3 text-[0.9rem] font-bold text-white hover:bg-[#166638]">
        Try again
      </button>
      <a href="/" className="text-[0.82rem] font-bold text-green underline">Back to home</a>
    </div>
  );
}
