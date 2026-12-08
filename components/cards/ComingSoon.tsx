import { PlannerButton } from "@/components/PlannerButton";

/** A collection that is not open yet: its sub-categories, no experiences, no prices. */
export function ComingSoon({ name, subcategories }: { name: string; subcategories: string[] }) {
  return (
    <div className="mt-8 grid gap-6 text-center">
      <p>
        <span className="badge">Coming soon</span>
      </p>
      <ul className="grid list-none gap-4 p-0 sm:grid-cols-3">
        {subcategories.map((s) => (
          <li key={s} className="plate">
            <h2 className="t-h3">{s}</h2>
            <p className="t-small">Coming soon</p>
          </li>
        ))}
      </ul>
      <p>
        <PlannerButton message={`Hello, please tell me when ${name} experiences are available.`} className="btn btn-primary" />
      </p>
    </div>
  );
}
