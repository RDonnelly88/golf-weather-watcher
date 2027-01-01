"use client";

/** For when the layout itself won't draw, so it brings its own page and borrows nothing from the site. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-GB" style={{ colorScheme: "light dark" }}>
      <body
        style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "20vh 1rem" }}
      >
        <title>Something went wrong</title>
        <h1>Well, that&rsquo;s not right</h1>
        <p>The whole page fell over. Nothing you&rsquo;ve saved is lost.</p>
        <button
          type="button"
          onClick={() => retry()}
          style={{ font: "inherit", padding: "0.75rem 1.5rem" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
