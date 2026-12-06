"use client";

import type { ReactNode } from "react";

export function FieldError({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return (
    <p id={id} className="field-error" role="alert">
      <span aria-hidden>⚠️</span> {msg}
    </p>
  );
}

export function TextField(props: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  inputMode?: "text" | "tel" | "email";
  autoComplete?: string;
  placeholder?: string;
  maxLength?: number;
  multiline?: boolean;
  optional?: boolean;
}) {
  const errId = `${props.id}-error`;
  const hintId = `${props.id}-hint`;
  const describedBy = [props.hint ? hintId : "", props.error ? errId : ""].filter(Boolean).join(" ") || undefined;
  const common = {
    id: props.id,
    name: props.id,
    value: props.value,
    placeholder: props.placeholder,
    maxLength: props.maxLength,
    "aria-invalid": props.error ? true : undefined,
    "aria-describedby": describedBy,
  } as const;
  return (
    <div>
      <label htmlFor={props.id} className="label">
        {props.label}
        {props.optional && <span className="ml-1 text-[0.85rem] font-medium text-ink-soft">(선택)</span>}
      </label>
      {props.hint && (
        <p id={hintId} className="-mt-1 mb-2 text-[0.88rem] text-ink-soft">
          {props.hint}
        </p>
      )}
      {props.multiline ? (
        <textarea {...common} className="textarea" onChange={(e) => props.onChange(e.target.value)} />
      ) : (
        <input
          {...common}
          type={props.type ?? "text"}
          inputMode={props.inputMode}
          autoComplete={props.autoComplete}
          className="input"
          onChange={(e) => props.onChange(e.target.value)}
        />
      )}
      <FieldError id={errId} msg={props.error} />
    </div>
  );
}

export function ChoiceGroup(props: {
  id: string;
  legend: ReactNode;
  hint?: string;
  options: { value: string; label: string; icon?: string; desc?: string }[];
  value: string | string[];
  onChange: (v: string) => void;
  multiple?: boolean;
  error?: string;
}) {
  const selected = Array.isArray(props.value) ? props.value : [props.value];
  const errId = `${props.id}-error`;
  return (
    <fieldset aria-describedby={props.error ? errId : undefined}>
      <legend className="label">{props.legend}</legend>
      {props.hint && <p className="-mt-1 mb-2 text-[0.88rem] text-ink-soft">{props.hint}</p>}
      <div className="flex flex-col gap-3">
        {props.options.map((o) => {
          const on = selected.includes(o.value);
          return (
            <label key={o.value} className="choice">
              <input
                type={props.multiple ? "checkbox" : "radio"}
                name={props.id}
                value={o.value}
                checked={on}
                onChange={() => props.onChange(o.value)}
                className="h-6 w-6 shrink-0 accent-[#470070]"
              />
              {o.icon && <span aria-hidden className="text-2xl">{o.icon}</span>}
              <span className="flex-1">
                <span className="block">{o.label}</span>
                {o.desc && <span className="block text-[0.85rem] font-normal text-ink-soft">{o.desc}</span>}
              </span>
            </label>
          );
        })}
      </div>
      <FieldError id={errId} msg={props.error} />
    </fieldset>
  );
}
