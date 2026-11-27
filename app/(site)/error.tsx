"use client";

import Link from "next/link";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap section text-center">
      <h1 className="t-h2">Something went wrong on our side.</h1>
      <p className="mt-3">Please try again. If you were paying, check your email before paying a second time.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/contact" className="btn">
          Contact us
        </Link>
      </div>
    </div>
  );
}
