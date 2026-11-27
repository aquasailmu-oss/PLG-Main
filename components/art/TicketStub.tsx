/** Ticket stub plate (illustration board 8), with the guest's own booking written in. */
export function TicketStub({ title, line, reference }: { title: string; line: string; reference: string }) {
  const short = title.length > 28 ? `${title.slice(0, 27)}…` : title;
  return (
    <svg viewBox="0 0 380 170" className="art" role="img" aria-label={`Ticket: ${title}, ${line}, reference ${reference}`}>
      <path
        d="M12 6 H368 V66 A14 14 0 0 0 368 94 V160 H12 V94 A14 14 0 0 0 12 66 Z"
        style={{ fill: "var(--paper)", stroke: "var(--abyss)", strokeWidth: 1.4 }}
      />
      <path d="M18 12 H362 V66 A8 8 0 0 0 362 90 V154 H18 V90 A8 8 0 0 0 18 66 Z" className="g" style={{ strokeWidth: 0.9 }} />
      <path className="g dash" d="M278 14 V152" />
      <text x="36" y="38" className="sc" style={{ fontSize: 9, fill: "var(--gold-ink)" }}>
        PRIVATE MAURITIUS
      </text>
      <text x="36" y="82" className="scr" style={{ fontSize: short.length > 20 ? 21 : 28 }}>
        {short}
      </text>
      <text x="36" y="108" className="sc" style={{ fontSize: 9 }}>
        {line.toUpperCase()}
      </text>
      <text x="36" y="136" style={{ fontFamily: "var(--serif)", fontSize: 13, fill: "var(--muted)" }}>
        Reference {reference}
      </text>
      <g transform="translate(322 84)">
        <circle r="24" className="fp" />
        <circle r="19" className="g" style={{ strokeWidth: 0.9 }} />
        <path className="r" d="M-12 6 q4 -5 8 0 t8 0 t8 0" style={{ strokeWidth: 1.2 }} />
        <text y="-3" textAnchor="middle" className="scr" style={{ fontSize: 20 }}>
          P
        </text>
      </g>
    </svg>
  );
}
