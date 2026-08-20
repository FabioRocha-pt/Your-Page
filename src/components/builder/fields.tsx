"use client";
/* ============================================================
   Inspector field primitives.
   Every editor writes through one `patch` callback, so the Studio
   owns a single immutable update path for the whole document.
   ============================================================ */
import { useRef, useState } from "react";
import { art, cover } from "@/lib/art";
import { supabaseBrowser } from "@/lib/supabase/client";

export function Text({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Area({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="ctl">
      <div className="ctl-top">
        <label>{label}</label>
      </div>
      <div className="ctl-seg">
        {options.map((o) => (
          <button key={o.value} data-on={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Switch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (b: boolean) => void;
}) {
  return (
    <div className="ctl-row">
      <span>{label}</span>
      <button
        className="switch"
        data-on={value}
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
      />
    </div>
  );
}

export function Range({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  format,
  locked,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (n: number) => string;
  locked?: boolean;
}) {
  return (
    <div className="ctl" style={locked ? { opacity: 0.45 } : undefined}>
      <div className="ctl-top">
        <label>{label}</label>
        <span className="ctl-val">
          {locked ? "PRO" : format ? format(value) : value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={locked}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
      />
    </div>
  );
}

const MAX_UPLOAD = 10 * 1024 * 1024;

/**
 * Media picker — upload a real file, generate placeholder artwork, or paste
 * a URL. Uploads land in `media/{user-id}/…`, which is the only prefix the
 * storage policy lets a given account write to.
 */
export function Media({
  label,
  value,
  onChange,
  square,
  seed,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  square?: boolean;
  seed: string;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roll = () => {
    const s = `${seed}-${Math.random().toString(36).slice(2, 7)}`;
    onChange(square ? art(s) : cover(s));
  };

  async function upload(f: File) {
    setError(null);
    if (f.size > MAX_UPLOAD) {
      setError(`That file is ${(f.size / 1048576).toFixed(1)}MB — the limit is 10MB.`);
      return;
    }
    setBusy(true);
    try {
      const supabase = supabaseBrowser();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Your session expired. Reload and sign in again.");
        return;
      }
      const ext = (f.name.split(".").pop() ?? "jpg").toLowerCase().slice(0, 5);
      const path = `${user.id}/${seed}-${Date.now().toString(36)}.${ext}`;

      const { error: err } = await supabase.storage
        .from("media")
        .upload(path, f, { cacheControl: "31536000", upsert: false });
      if (err) {
        setError(err.message);
        return;
      }
      const { data } = supabase.storage.from("media").getPublicUrl(path);
      onChange(data.publicUrl);
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="field">
      <label>{label}</label>
      <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
        <button
          type="button"
          onClick={() => file.current?.click()}
          title="Upload an image"
          style={{
            width: 52,
            height: 52,
            padding: 0,
            borderRadius: 12,
            border: "1px solid var(--line)",
            backgroundImage: value ? `url("${value}")` : undefined,
            backgroundColor: "var(--soft)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            flex: "0 0 auto",
            cursor: "pointer",
            color: "var(--muted)",
            fontSize: 18,
          }}
        >
          {value ? "" : "+"}
        </button>
        <div style={{ display: "grid", gap: 6, flex: 1 }}>
          <input
            value={value.startsWith("data:") ? "" : value}
            placeholder="Paste an image URL"
            onChange={(e) => onChange(e.target.value)}
          />
          <div style={{ display: "flex", gap: 6 }}>
            <button
              className="btn sm"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              {busy ? "Uploading…" : "Upload ↑"}
            </button>
            <button className="btn sm ghost" onClick={roll} title="Generate artwork">
              ↻
            </button>
            {value ? (
              <button className="btn sm ghost" onClick={() => onChange("")}>
                Clear
              </button>
            ) : null}
          </div>
        </div>
      </div>
      <input
        ref={file}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
          e.target.value = "";
        }}
      />
      {error ? (
        <span className="hint" style={{ color: "var(--red)" }}>
          {error}
        </span>
      ) : (
        <span className="hint">Upload, generate, or paste a link. Max 10MB.</span>
      )}
    </div>
  );
}

/** Repeating rows — events, tracks, links, quotes, merch, facts. */
export function ListEditor<T>({
  label,
  items,
  onChange,
  fields,
  blank,
  max,
  maxNote,
}: {
  label: string;
  items: T[];
  onChange: (next: T[]) => void;
  fields: { key: keyof T & string; placeholder: string; width?: number }[];
  blank: () => T;
  max?: number;
  maxNote?: string;
}) {
  const atMax = typeof max === "number" && items.length >= max;
  const set = (i: number, key: string, v: string) => {
    const next = items.slice();
    next[i] = { ...next[i], [key]: v };
    onChange(next);
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="field">
      <label>
        {label} · {items.length}
        {typeof max === "number" ? `/${max}` : ""}
      </label>
      <div className="list-editor">
        {items.map((it, i) => (
          <div className="list-row" key={i}>
            <div className="lr-top">
              <span>{String(i + 1).padStart(2, "0")}</span>
              <span style={{ display: "flex", gap: 4 }}>
                <button className="xbtn" onClick={() => move(i, -1)} title="Move up">
                  ↑
                </button>
                <button className="xbtn" onClick={() => move(i, 1)} title="Move down">
                  ↓
                </button>
                <button
                  className="xbtn"
                  onClick={() => onChange(items.filter((_, k) => k !== i))}
                  title="Remove"
                >
                  ✕
                </button>
              </span>
            </div>
            {fields.map((f) => (
              <input
                key={f.key}
                value={String((it as Record<string, unknown>)[f.key] ?? "")}
                placeholder={f.placeholder}
                onChange={(e) => set(i, f.key, e.target.value)}
              />
            ))}
          </div>
        ))}
      </div>
      <button
        className="btn sm block"
        style={{ marginTop: 8 }}
        disabled={atMax}
        onClick={() => onChange([...items, blank()])}
      >
        {atMax ? (maxNote ?? "Plan limit reached") : "Add row +"}
      </button>
    </div>
  );
}

/** Simple string-array editor (ticker words, hero meta chips). */
export function Chips({
  label,
  items,
  onChange,
  placeholder,
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea
        value={items.join("\n")}
        placeholder={placeholder ?? "One per line"}
        onChange={(e) =>
          onChange(
            e.target.value
              .split("\n")
              .map((s) => s.trimStart())
              .filter((s, i, a) => s.length > 0 || i === a.length - 1)
          )
        }
      />
      <span className="hint">One per line</span>
    </div>
  );
}
