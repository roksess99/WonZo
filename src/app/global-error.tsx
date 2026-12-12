"use client";

import { usePathname } from "next/navigation";
import en from "../../messages/en.json";
import nl from "../../messages/nl.json";
import "./globals.css";

/**
 * A failure in the root layout itself: error.tsx cannot catch it (it renders
 * inside that layout), and without this file the visitor gets Next's bare
 * default page. It brings its own <html> because the layout is gone, and shows
 * the same text as error.tsx: what happened and one way forward.
 * data-theme="system": no theme script here, so the device decides.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname() ?? "/";
  const isEnglish = pathname === "/en" || pathname.startsWith("/en/");
  const m = isEnglish ? en : nl;
  return (
    <html lang={isEnglish ? "en" : "nl"} data-theme="system">
      <body className="text-body antialiased">
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16 sm:px-6">
          <h1 className="font-display text-h1 font-bold">{m.error.title}</h1>
          <p>{m.error.text}</p>
          <p>
            <button type="button" onClick={reset} className="min-h-11 rounded-md bg-petrol px-4 font-medium text-on-petrol">
              {m.error.retry}
            </button>
          </p>
        </main>
      </body>
    </html>
  );
}
