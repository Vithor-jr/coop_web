"use client";

import { FormEvent, ReactNode, useState } from "react";

export const inputClass =
  "w-full rounded-lg border border-black/15 bg-background px-3 py-2 text-sm outline-none focus:border-rose-500 dark:border-white/20";

export function Button({ variant = "primary", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const styles = {
    primary: "bg-rose-600 text-white hover:bg-rose-700",
    ghost: "border border-black/15 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10",
    danger: "text-red-600 hover:bg-red-600/10 dark:text-red-400",
  };
  return <button type="button" {...props} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${styles[variant]} ${className}`} />;
}

export function DeleteButton({ onClick, label = "Excluir", question = "Excluir? Essa ação não pode ser desfeita." }: { onClick: () => void; label?: string; question?: string }) {
  return (
    <Button variant="danger" onClick={() => confirm(question) && onClick()}>
      {label}
    </Button>
  );
}

export function Card({ title, actions, children }: { title?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border border-black/10 bg-surface p-4 dark:border-white/10">
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{title}</h2>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </header>
      )}
      {children}
    </section>
  );
}

export function Row({ children, actions, faded }: { children: ReactNode; actions?: ReactNode; faded?: boolean }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div className={`min-w-0 break-words ${faded ? "opacity-50" : ""}`}>{children}</div>
      {actions && <div className="flex flex-wrap items-center gap-1">{actions}</div>}
    </li>
  );
}

export function List<T>({ items, empty = "Nada por aqui ainda.", children }: { items?: T[] | null; empty?: string; children: (item: T) => ReactNode }) {
  if (!items) return null;
  if (!items.length) return <p className="text-sm opacity-60">{empty}</p>;
  return <ul className="divide-y divide-black/10 dark:divide-white/10">{items.map(children)}</ul>;
}

export const Muted = ({ children }: { children: ReactNode }) => <p className="text-sm opacity-60">{children}</p>;
export const Badge = ({ children }: { children: ReactNode }) => (
  <span className="ml-2 inline-block rounded-full bg-rose-600/10 px-2 py-0.5 text-xs text-rose-700 dark:text-rose-300">{children}</span>
);

export function Status({ loading, error, message }: { loading?: boolean; error?: string; message?: string }) {
  return (
    <>
      {loading && <p className="animate-pulse text-sm opacity-60">Carregando…</p>}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {message && <p className="text-sm text-green-700 dark:text-green-400">{message}</p>}
    </>
  );
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: Record<T, string> }) {
  return (
    <div className="flex flex-wrap gap-1">
      {(Object.entries(options) as [T, string][]).map(([k, v]) => (
        <Button key={k} variant={k === value ? "primary" : "ghost"} onClick={() => onChange(k)}>
          {v}
        </Button>
      ))}
    </div>
  );
}

export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "url" | "tel" | "number" | "date" | "datetime" | "time" | "month" | "color" | "select" | "checkbox" | "textarea" | "tags" | "lines" | "weekdays";
  options?: Record<string, string>;
  required?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number | "any";
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  value?: string | number | boolean | number[] | string[] | null;
};

export type Values = Record<string, unknown>;

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function initial(f: Field): string {
  const v = f.value;
  if (v === undefined || v === null) return "";
  if (f.type === "date") return String(v).slice(0, 10);
  if (f.type === "datetime") {
    const d = new Date(String(v));
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  return Array.isArray(v) ? v.join(f.type === "lines" ? "\n" : ", ") : String(v);
}

/** Campos vazios ficam fora do corpo: a API rejeita valores e propriedades inválidos. */
function collect(fields: Field[], data: FormData): Values {
  const out: Values = {};
  for (const f of fields) {
    if (f.type === "checkbox") out[f.name] = data.get(f.name) === "on";
    else if (f.type === "weekdays") out[f.name] = data.getAll(f.name).map(Number);
    else {
      const raw = String(data.get(f.name) ?? "");
      const v = f.type === "password" ? raw : raw.trim();
      if (!v) continue;
      if (f.type === "number") out[f.name] = Number(v);
      else if (f.type === "datetime") out[f.name] = new Date(v).toISOString();
      else if (f.type === "tags" || f.type === "lines") out[f.name] = v.split(f.type === "tags" ? "," : "\n").map((s) => s.trim()).filter(Boolean);
      else out[f.name] = v;
    }
  }
  return out;
}

export function Form({
  fields,
  onSubmit,
  submit = "Salvar",
  reset = true,
}: {
  fields: Field[];
  onSubmit: (v: Values) => Promise<boolean | void>;
  submit?: string;
  reset?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    const ok = await onSubmit(collect(fields, new FormData(form)));
    setBusy(false);
    if (ok !== false && reset) form.reset();
  }
  return (
    <form onSubmit={handle} className="grid gap-3 sm:grid-cols-2">
      {fields.map((f) => {
        const common = { name: f.name, required: f.required, placeholder: f.placeholder, className: inputClass };
        if (f.type === "checkbox")
          return (
            <label key={f.name} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name={f.name} defaultChecked={!!f.value} /> {f.label}
            </label>
          );
        if (f.type === "weekdays")
          return (
            <fieldset key={f.name} className="text-sm sm:col-span-2">
              <legend className="mb-1">{f.label}</legend>
              <div className="flex flex-wrap gap-3">
                {WEEKDAYS.map((d, i) => (
                  <label key={d} className="flex items-center gap-1">
                    <input type="checkbox" name={f.name} value={i} defaultChecked={(f.value as number[] | undefined)?.includes(i)} /> {d}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        const wide = f.type === "textarea" || f.type === "lines";
        return (
          <label key={f.name} className={`text-sm ${wide ? "sm:col-span-2" : ""}`}>
            <span className="mb-1 block">
              {f.label}
              {f.required && " *"}
            </span>
            {f.type === "select" ? (
              <select {...common} defaultValue={initial(f)}>
                {!f.required && <option value="">—</option>}
                {Object.entries(f.options ?? {}).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            ) : wide ? (
              <textarea {...common} rows={3} defaultValue={initial(f)} />
            ) : (
              <input
                {...common}
                type={f.type === "datetime" ? "datetime-local" : f.type === "tags" ? "text" : (f.type ?? "text")}
                min={f.min}
                max={f.max}
                step={f.step}
                minLength={f.minLength}
                maxLength={f.maxLength}
                pattern={f.pattern}
                defaultValue={initial(f) || (f.type === "color" ? "#e11d48" : "")}
              />
            )}
          </label>
        );
      })}
      <div className="sm:col-span-2">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Enviando…" : submit}
        </Button>
      </div>
    </form>
  );
}

/** Formulário recolhido atrás de um botão (criação e edição). */
export function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="w-full">
      <summary className="cursor-pointer text-sm font-medium text-rose-600 dark:text-rose-400">{label}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
