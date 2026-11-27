export function Status({ value }: { value: string }) {
  const tone =
    value === "paid" || value === "completed"
      ? "border-ok text-ok"
      : value === "cancelled" || value === "refunded" || value === "review" || value === "failed"
        ? "border-error text-error"
        : "border-warn text-warn";
  return <span className={`badge ${tone}`}>{value.replace(/_/g, " ")}</span>;
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border border-rule bg-paper" tabIndex={0} role="region" aria-label="Table">
      <table className="w-full text-left text-base [&_td]:border-t [&_td]:border-rule [&_td]:p-2 [&_th]:p-2">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="t-label text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
