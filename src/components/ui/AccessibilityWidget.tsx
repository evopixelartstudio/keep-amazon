"use client";

import { useEffect, useId, useRef, useState, type ComponentType } from "react";
import {
  Accessibility,
  ALargeSmall,
  CirclePause,
  Contrast,
  Link2,
  Minus,
  MousePointer2,
  Plus,
  RotateCcw,
  WholeWord,
  X,
} from "lucide-react";

/**
 * Botão flutuante de acessibilidade (canto inferior esquerdo).
 *
 * As escolhas ficam salvas no navegador (localStorage) e são aplicadas como
 * classes no <html> — os estilos de cada opção estão em globals.css
 * (procure por "ka-a11y"). O script em layout.tsx reaplica as escolhas antes
 * da página aparecer, para não "piscar" ao carregar.
 */

export const A11Y_STORAGE_KEY = "ka_a11y";

const FONT_STEPS = [100, 110, 120, 130] as const;

type ToggleKey = "contrast" | "links" | "spacing" | "still" | "cursor";

type Prefs = { font: number } & Record<ToggleKey, boolean>;

const DEFAULT_PREFS: Prefs = {
  font: 0,
  contrast: false,
  links: false,
  spacing: false,
  still: false,
  cursor: false,
};

const TOGGLES: { key: ToggleKey; label: string; Icon: ComponentType<{ className?: string }> }[] = [
  { key: "contrast", label: "Alto contraste", Icon: Contrast },
  { key: "links", label: "Destacar links", Icon: Link2 },
  { key: "spacing", label: "Espaçamento do texto", Icon: WholeWord },
  { key: "still", label: "Pausar animações", Icon: CirclePause },
  { key: "cursor", label: "Cursor grande", Icon: MousePointer2 },
];

function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(A11Y_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    const font = Number(parsed.font);
    return {
      ...DEFAULT_PREFS,
      ...Object.fromEntries(TOGGLES.map(({ key }) => [key, parsed[key] === true])),
      font: Number.isInteger(font) && font >= 0 && font < FONT_STEPS.length ? font : 0,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function applyPrefs(prefs: Prefs) {
  const root = document.documentElement;
  for (const { key } of TOGGLES) root.classList.toggle(`ka-a11y-${key}`, prefs[key]);
  FONT_STEPS.forEach((_, i) => i && root.classList.toggle(`ka-a11y-font-${i}`, prefs.font === i));
}

function isDefault(prefs: Prefs) {
  return prefs.font === 0 && TOGGLES.every(({ key }) => !prefs[key]);
}

export function AccessibilityWidget() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // carrega as escolhas salvas
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do localStorage após a hidratação
    setPrefs(readPrefs());
    setReady(true);
  }, []);

  // aplica e salva a cada mudança
  useEffect(() => {
    if (!ready) return;
    applyPrefs(prefs);
    try {
      if (isDefault(prefs)) localStorage.removeItem(A11Y_STORAGE_KEY);
      else localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs, ready]);

  // Esc e clique fora fecham o painel
  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const setFont = (delta: number) =>
    setPrefs((p) => ({
      ...p,
      font: Math.min(FONT_STEPS.length - 1, Math.max(0, p.font + delta)),
    }));

  const toggle = (key: ToggleKey) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  const active = ready && !isDefault(prefs);

  return (
    <div
      ref={wrapperRef}
      data-a11y-widget
      className="ka-a11y-widget fixed left-4 sm:left-6 z-[60] print:hidden"
    >
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="absolute bottom-[60px] left-0 w-[min(328px,calc(100vw-32px))] max-h-[calc(100dvh-100px)] overflow-y-auto rounded-2xl border border-white/10 bg-[#10171D] shadow-2xl shadow-black/40 p-4 text-white focus:outline-none origin-bottom-left animate-[kaA11yIn_180ms_cubic-bezier(0.16,1,0.3,1)]"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 id={titleId} className="font-heading text-[15px] font-bold tracking-tight">
              Acessibilidade
            </h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Fechar opções de acessibilidade"
              className="flex items-center justify-center w-8 h-8 rounded-full text-slate-300 hover:bg-white/10 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8F31D]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* tamanho do texto */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2.5 mb-2">
            <span className="flex items-center gap-2.5 text-[13.5px] font-medium whitespace-nowrap">
              <ALargeSmall className="w-[18px] h-[18px] text-[#C8F31D]" aria-hidden="true" />
              Tamanho do texto
            </span>
            <div className="flex items-center gap-1" data-no-translate>
              <button
                type="button"
                onClick={() => setFont(-1)}
                disabled={prefs.font === 0}
                aria-label="Diminuir texto"
                className="flex items-center justify-center w-8 h-8 rounded-full border border-white/15 hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8F31D]"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="w-11 text-center text-[12.5px] font-semibold tabular-nums" aria-live="polite">
                {FONT_STEPS[prefs.font]}%
              </span>
              <button
                type="button"
                onClick={() => setFont(1)}
                disabled={prefs.font === FONT_STEPS.length - 1}
                aria-label="Aumentar texto"
                className="flex items-center justify-center w-8 h-8 rounded-full border border-white/15 hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8F31D]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* opções liga/desliga */}
          <ul className="space-y-1">
            {TOGGLES.map(({ key, label, Icon }) => {
              const on = prefs[key];
              return (
                <li key={key}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => toggle(key)}
                    className="group w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-white/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8F31D]"
                  >
                    <span className="flex items-center gap-2.5 text-[13.5px] font-medium">
                      <Icon
                        className={`w-[18px] h-[18px] transition-colors ${on ? "text-[#C8F31D]" : "text-slate-400"}`}
                        aria-hidden="true"
                      />
                      {label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`relative flex-shrink-0 w-9 h-5 rounded-full transition-colors ${
                        on ? "bg-[#C8F31D]" : "bg-white/15"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform ${
                          on ? "translate-x-4 bg-[#10171D]" : "bg-white"
                        }`}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <p className="text-[11.5px] text-slate-400 leading-snug">Ajustes salvos neste navegador.</p>
            <button
              type="button"
              onClick={() => setPrefs(DEFAULT_PREFS)}
              disabled={!active}
              className="flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold text-[#C8F31D] hover:bg-white/10 disabled:text-slate-500 disabled:hover:bg-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8F31D]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restaurar padrão
            </button>
          </div>
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? "Fechar opções de acessibilidade" : "Abrir opções de acessibilidade"}
        title="Acessibilidade"
        className={`relative flex items-center justify-center w-11 h-11 rounded-full border shadow-lg shadow-black/20 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8F31D] focus-visible:ring-offset-2 focus-visible:ring-offset-white ${
          open
            ? "bg-[#C8F31D] border-[#C8F31D] text-[#10171D]"
            : "bg-[#10171D] border-white/15 text-[#C8F31D] hover:scale-105 hover:border-[#C8F31D]/60"
        }`}
      >
        <Accessibility className="w-[22px] h-[22px]" aria-hidden="true" />
        {active && !open && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#C8F31D] ring-2 ring-[#10171D]"
          />
        )}
      </button>
    </div>
  );
}
