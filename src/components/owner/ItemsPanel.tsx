"use client";

import { useState } from "react";
import { FaMapMarkerAlt, FaTrash } from "react-icons/fa";
import { Field, TextInput, inputClass } from "@/components/auth/fields";
import {
  ITEM_KINDS,
  kindInfo,
  newKey,
  shapeFor,
  type EditorItem,
  type ItemKind,
} from "@/lib/site-model";

type Props = {
  items: EditorItem[];
  selectedKey: string | null;
  badKeys: Set<string>;
  onSelect: (key: string | null) => void;
  onChange: (items: EditorItem[]) => void;
  onPlace: (item: EditorItem) => void;
};

const smallButton =
  "inline-flex items-center gap-1.5 rounded border border-line bg-surface-raised px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface-alt";

// The list of pads and items, with a small form to add one and to edit the selected one.
export default function ItemsPanel({ items, selectedKey, badKeys, onSelect, onChange, onPlace }: Props) {
  const [kind, setKind] = useState<ItemKind>("pad");
  const [mode, setMode] = useState<"provided" | "brought_in">("provided");

  const info = kindInfo(kind);

  const add = () => {
    const label = mode === "brought_in" ? `Own ${info.label.toLowerCase()} zone` : info.label;
    const count = items.filter((i) => i.kind === kind && i.mode === mode).length;
    const item: EditorItem = {
      key: newKey(),
      kind,
      mode,
      name: kind === "pad" ? `Pad P${count + 1}` : count > 0 ? `${label} ${count + 1}` : label,
      geometry: null,
      stock: mode === "brought_in" ? 0 : 1,
      unit: kind === "room" ? "night" : kind === "meals" ? "person" : kind === "pad" || kind === "runway" ? "day" : "",
      price: 0,
      rules: {},
    };
    onChange([...items, item]);
    onSelect(item.key);
    onPlace(item);
  };

  const update = (key: string, patch: Partial<EditorItem>) =>
    onChange(
      items.map((i) => {
        if (i.key !== key) return i;
        const next = { ...i, ...patch };
        // A point cannot become a zone (or the reverse): the item has to be placed again.
        if (shapeFor(next.kind, next.mode) !== shapeFor(i.kind, i.mode)) next.geometry = null;
        return next;
      })
    );

  const remove = (key: string) => {
    onChange(items.filter((i) => i.key !== key));
    if (selectedKey === key) onSelect(null);
  };

  const selected = items.find((i) => i.key === selectedKey) ?? null;
  const sel = selected ? kindInfo(selected.kind) : null;

  return (
    <div className="space-y-4">
      <div className="rounded border border-line bg-surface-raised p-4">
        <h3 className="text-sm font-bold text-ink">Add a pad or item</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <Field label="Type" htmlFor="new-kind">
            <select id="new-kind" value={kind} onChange={(e) => setKind(e.target.value as ItemKind)} className={inputClass}>
              {ITEM_KINDS.map((k) => (
                <option key={k.kind} value={k.kind}>
                  {k.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Who provides it" htmlFor="new-mode">
            <select id="new-mode" value={mode} onChange={(e) => setMode(e.target.value as "provided" | "brought_in")} className={inputClass}>
              <option value="provided">The testing site provides it</option>
              <option value="brought_in" disabled={info.flying}>
                Operators bring it (a zone)
              </option>
            </select>
          </Field>
        </div>
        <button type="button" onClick={add} className="mt-3 w-full rounded bg-t23-blue px-3 py-2 text-sm font-semibold text-white hover:bg-t23-blue-dark">
          Add and place on the map
        </button>
      </div>

      <ul className="divide-y divide-line rounded border border-line bg-surface-raised" aria-label="Pads and items">
        {items.length === 0 && <li className="p-4 text-sm text-muted">Nothing added yet. Add a pad first: operators launch from pads.</li>}
        {items.map((item) => {
          const k = kindInfo(item.kind);
          const isSel = item.key === selectedKey;
          const bad = badKeys.has(item.key);
          return (
            <li key={item.key} className={isSel ? "bg-t23-blue/5" : ""}>
              <button
                type="button"
                onClick={() => onSelect(isSel ? null : item.key)}
                aria-expanded={isSel}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: bad ? "#dc2626" : k.colour }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{item.name || k.label}</span>
                  <span className="block text-xs text-muted">
                    {k.label}
                    {item.mode === "brought_in" ? ", brought in" : ""}
                    {item.geometry ? "" : ", not placed"}
                    {bad && item.geometry ? ", outside its area" : ""}
                  </span>
                </span>
              </button>

              {isSel && selected && sel && (
                <div className="space-y-3 border-t border-line bg-surface-alt/60 px-4 py-4">
                  <Field label="Name" htmlFor={`name-${item.key}`}>
                    <TextInput id={`name-${item.key}`} value={selected.name} onChange={(e) => update(item.key, { name: e.target.value })} />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Type" htmlFor={`kind-${item.key}`}>
                      <select id={`kind-${item.key}`} value={selected.kind} onChange={(e) => update(item.key, { kind: e.target.value as ItemKind })} className={inputClass}>
                        {ITEM_KINDS.map((o) => (
                          <option key={o.kind} value={o.kind}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Provided by" htmlFor={`mode-${item.key}`}>
                      <select id={`mode-${item.key}`} value={selected.mode} onChange={(e) => update(item.key, { mode: e.target.value as "provided" | "brought_in" })} className={inputClass}>
                        <option value="provided">The testing site</option>
                        <option value="brought_in" disabled={sel.flying}>
                          Operators
                        </option>
                      </select>
                    </Field>
                  </div>

                  {selected.mode === "provided" ? (
                    <div className="grid grid-cols-3 gap-3">
                      {!sel.flying && (
                        <Field label="Stock" htmlFor={`stock-${item.key}`}>
                          <TextInput id={`stock-${item.key}`} type="number" min="0" value={selected.stock} onChange={(e) => update(item.key, { stock: Number(e.target.value) })} />
                        </Field>
                      )}
                      <Field label="Price (₹)" htmlFor={`price-${item.key}`}>
                        <TextInput id={`price-${item.key}`} type="number" min="0" step="50" value={selected.price} onChange={(e) => update(item.key, { price: Number(e.target.value) })} />
                      </Field>
                      <Field label="Per" htmlFor={`unit-${item.key}`}>
                        <TextInput id={`unit-${item.key}`} value={selected.unit} onChange={(e) => update(item.key, { unit: e.target.value })} placeholder="day" />
                      </Field>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Most units allowed" htmlFor={`maxq-${item.key}`}>
                        <TextInput
                          id={`maxq-${item.key}`}
                          type="number"
                          min="1"
                          value={selected.rules.max_quantity ?? ""}
                          onChange={(e) => update(item.key, { rules: { ...selected.rules, max_quantity: e.target.value ? Number(e.target.value) : undefined } })}
                        />
                      </Field>
                      {selected.kind === "genset" && (
                        <Field label="Largest size (kVA)" htmlFor={`kva-${item.key}`}>
                          <TextInput
                            id={`kva-${item.key}`}
                            type="number"
                            min="1"
                            value={selected.rules.max_kva ?? ""}
                            onChange={(e) => update(item.key, { rules: { ...selected.rules, max_kva: e.target.value ? Number(e.target.value) : undefined } })}
                          />
                        </Field>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 items-end gap-3">
                    <Field label="Notice needed (hours)" htmlFor={`lead-${item.key}`}>
                      <TextInput
                        id={`lead-${item.key}`}
                        type="number"
                        min="0"
                        value={selected.rules.lead_time_h ?? ""}
                        onChange={(e) => update(item.key, { rules: { ...selected.rules, lead_time_h: e.target.value ? Number(e.target.value) : undefined } })}
                      />
                    </Field>
                    <label className="flex items-center gap-2 pb-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-line text-t23-blue"
                        checked={selected.rules.approval === "required"}
                        onChange={(e) => update(item.key, { rules: { ...selected.rules, approval: e.target.checked ? "required" : undefined } })}
                      />
                      Needs my approval
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" className={smallButton} onClick={() => onPlace(selected)}>
                      <FaMapMarkerAlt aria-hidden="true" /> {selected.geometry ? "Move on map" : "Place on map"}
                    </button>
                    <button type="button" className={`${smallButton} text-red-700 dark:text-red-400`} onClick={() => remove(item.key)}>
                      <FaTrash aria-hidden="true" /> Remove
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
