import { useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  Music,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { HudCategory, UserRole } from '../types/studio';
import { HUD_PRESETS } from '../data/studioData';

export interface HudItem {
  label: string;
  value: string;
}

interface PedagogicalHUDProps {
  visible: boolean;
  role: UserRole;
  category: HudCategory;
  items: HudItem[];
  onSelectCategory: (cat: HudCategory) => void;
  onUpdateItems: (items: HudItem[]) => void;
  onClose: () => void;
}

export function PedagogicalHUD({
  visible,
  role,
  category,
  items,
  onSelectCategory,
  onUpdateItems,
  onClose,
}: PedagogicalHUDProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<HudItem[]>(items);

  if (!visible) return null;

  const startEdit = () => {
    setDraft(items.map((i) => ({ ...i })));
    setEditing(true);
  };

  const saveEdit = () => {
    onUpdateItems(draft);
    setEditing(false);
  };

  const applyPreset = (cat: HudCategory) => {
    onSelectCategory(cat);
    const presetItems = HUD_PRESETS[cat].items.map((i) => ({ ...i }));
    onUpdateItems(presetItems);
    setDraft(presetItems);
  };

  const CategoryIcon =
    category === 'music' ? Music : category === 'photo' ? Camera : SlidersHorizontal;

  return (
    <div className="w-full max-w-[92%] mx-auto pointer-events-auto">
      {editing && role === 'host' ? (
        <div className="rounded-xl bg-[#111215]/95 backdrop-blur-md border border-[#3f3f46] p-3 shadow-2xl space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#a1a1aa] mr-1">
                Plantillas HUD:
              </span>
              {(['music', 'photo', 'mix'] as HudCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => applyPreset(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                    category === cat
                      ? 'text-white'
                      : 'bg-[#16181d] border-[#27272a] text-[#a1a1aa] hover:text-white'
                  }`}
                  style={
                    category === cat
                      ? {
                          backgroundColor: 'var(--brand-tint-strong)',
                          borderColor: 'var(--brand-border)',
                        }
                      : undefined
                  }
                >
                  {HUD_PRESETS[cat].label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-2.5 py-1 rounded-md text-[11px] text-[#a1a1aa] hover:text-white bg-[#16181d] border border-[#27272a]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-[11px] font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Check className="w-3 h-3" />
                <span>Aplicar en vivo</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {draft.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-1 bg-[#0b0c0e] border border-[#27272a] rounded-lg p-2"
              >
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => {
                    const next = [...draft];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setDraft(next);
                  }}
                  className="bg-transparent text-[10px] font-medium text-[#a1a1aa] focus:outline-none"
                  placeholder="Etiqueta"
                />
                <input
                  type="text"
                  value={item.value}
                  onChange={(e) => {
                    const next = [...draft];
                    next[idx] = { ...next[idx], value: e.target.value };
                    setDraft(next);
                  }}
                  className="bg-transparent font-mono-tech text-xs text-[#f4f4f5] focus:outline-none"
                  placeholder="Dato pedagógico"
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#0b0c0e]/88 backdrop-blur-md border border-[#27272a] px-3.5 py-2 shadow-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <CategoryIcon
                className="w-3.5 h-3.5"
                style={{ color: 'var(--brand-primary)' }}
              />
              <span
                className="text-[11px] font-semibold whitespace-nowrap"
                style={{ color: 'var(--brand-soft)' }}
              >
                Cinta Pedagógica
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-xs">
                  {idx > 0 && (
                    <span className="text-[#3f3f46] mr-1 select-none" aria-hidden="true">
                      |
                    </span>
                  )}
                  <span className="text-[#a1a1aa]">{item.label}:</span>
                  <span className="font-mono-tech font-semibold text-[#f4f4f5]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {role === 'host' && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={startEdit}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#16181d] border border-[#27272a] text-[11px] text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors cursor-pointer"
                title="Editar datos de la cinta en vivo"
              >
                <Edit3 className="w-3 h-3" />
                <span>Editar HUD</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-md text-[#71717a] hover:text-white hover:bg-[#27272a] transition-colors cursor-pointer"
                title="Ocultar Cinta Pedagógica"
                aria-label="Ocultar Cinta Pedagógica"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
