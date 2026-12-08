import type { FormState } from "@/lib/forms";

type Props = {
  label: string;
  name: string;
  state?: FormState;
  as?: "input" | "textarea";
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

/** Visible label, inline error, value kept after a failed submit. */
export function Field({ label, name, state, as = "input", hint, defaultValue, required, ...rest }: Props) {
  const error = state?.errors?.[name];
  const common = {
    name,
    required,
    className: "input",
    defaultValue: state?.values?.[name] ?? defaultValue,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${name}-error` : undefined,
  };
  return (
    <label className="field">
      <span>
        {label}
        {!required && " (optional)"}
      </span>
      {as === "textarea" ? (
        <textarea {...common} {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
      ) : (
        <input {...rest} {...common} />
      )}
      {hint && <small className="t-small">{hint}</small>}
      {error && (
        <small id={`${name}-error`} className="text-base text-error">
          {error}
        </small>
      )}
    </label>
  );
}

export function Honeypot() {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        Leave this field empty
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

type SelectProps = {
  label: string;
  name: string;
  state: FormState;
  options: (readonly [value: string, label: string])[];
  placeholder: string;
  autoComplete?: string;
};

export function SelectField({ label, name, state, options, placeholder, autoComplete }: SelectProps) {
  const error = state.errors?.[name];
  const value = state.values?.[name] ?? "";
  return (
    <label className="field">
      <span>{label}</span>
      {/* Remounted when the echoed value changes: React's form reset would otherwise clear it. */}
      <select
        key={value}
        name={name}
        className="input"
        required
        defaultValue={value}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
      {error && (
        <small id={`${name}-error`} className="text-base text-error">
          {error}
        </small>
      )}
    </label>
  );
}
