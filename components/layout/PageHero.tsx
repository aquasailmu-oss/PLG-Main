export function PageHero({ kicker, title, intro, children }: { kicker: string; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <div className="wrap section-tight text-center">
      <p className="t-kicker">{kicker}</p>
      <h1 id="page-title" tabIndex={-1} className="t-h1 outline-none">{title}</h1>
      {intro && <p className="mx-auto mt-3 max-w-[60ch]">{intro}</p>}
      {children}
      <hr className="gold-rule mx-auto mt-6 w-24" />
    </div>
  );
}
