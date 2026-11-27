import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap section text-center">
      <p className="t-kicker">Page not found</p>
      <h1 className="t-h1">This path leads nowhere.</h1>
      <p className="mt-3">Let us find you a better one.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {["ocean", "island", "sky"].map((c) => (
          <Link key={c} href={`/activities?category=${c}`} className="btn">
            {c}
          </Link>
        ))}
        <Link href="/" className="btn btn-primary">
          Home
        </Link>
      </div>
    </main>
  );
}
