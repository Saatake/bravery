"use client";

import { useMemo, useState } from "react";
import {
  Ban,
  Check,
  Copy,
  Download,
  Lock,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ArenaChallenge } from "@/entities/challenge";
import {
  Champion,
  CHAMPION_CLASSES,
  ChampionClass,
  championMatchesFilterClass,
  CLASS_LABEL_MAP,
  resolveChampionImageUrl,
} from "@/entities/champion";

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  champions: Champion[];
  excludedClasses: ChampionClass[];
  excludedChampionIds: string[];
  activeChallenge: ArenaChallenge | null;
  availableCount: number;
  onToggleClass: (cls: ChampionClass) => void;
  onToggleChampion: (champId: string) => void;
  onClearAll: () => void;
  onImportList: (classes: ChampionClass[], champIds: string[]) => void;
}

export function FilterDrawer({
  open,
  onClose,
  champions,
  excludedClasses,
  excludedChampionIds,
  activeChallenge,
  availableCount,
  onToggleClass,
  onToggleChampion,
  onClearAll,
  onImportList,
}: FilterDrawerProps) {
  const [search, setSearch] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  const excludedClassSet = useMemo(
    () => new Set(excludedClasses),
    [excludedClasses]
  );
  const excludedChampSet = useMemo(
    () => new Set(excludedChampionIds),
    [excludedChampionIds]
  );

  const bannedChampions = useMemo(
    () => champions.filter((c) => excludedChampSet.has(c.id)),
    [champions, excludedChampSet]
  );

  const filteredGrid = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return champions;
    return champions.filter((c) => {
      if (c.name.toLowerCase().includes(q)) return true;
      return c.tags.some((t) =>
        CLASS_LABEL_MAP[t].toLowerCase().includes(q)
      );
    });
  }, [champions, search]);

  if (!open) return null;

  function handleCopyShareCode() {
    const payload = JSON.stringify({
      c: excludedClasses,
      b: excludedChampionIds,
    });
    const encoded = btoa(unescape(encodeURIComponent(payload)));
    navigator.clipboard.writeText(encoded).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2200);
    });
  }

  function handleImportSubmit() {
    setImportError(null);
    try {
      const decoded = decodeURIComponent(escape(atob(importText.trim())));
      const parsed = JSON.parse(decoded) as {
        c?: ChampionClass[];
        b?: string[];
      };
      if (!Array.isArray(parsed.c) || !Array.isArray(parsed.b)) {
        throw new Error("Formato inválido");
      }
      onImportList(parsed.c, parsed.b);
      setImportText("");
      setShowImport(false);
    } catch {
      setImportError("Código inválido. Peça para copiar novamente.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-2xl h-full flex flex-col bg-[#090E1A] border-l border-[#C8AA6E]/35 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#070B14]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#C8AA6E]/15 border border-[#C8AA6E]/40">
              <SlidersHorizontal className="w-5 h-5 text-[#C8AA6E]" />
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-cinzel)] text-lg font-bold tracking-wider text-[#F0E6D2]">
                Filtros & Lista de Banidos
              </h2>
              <p className="text-xs text-[#9C978A]">
                <span className="text-[#0AC8B9] font-semibold">
                  {availableCount}
                </span>{" "}
                de {champions.length} campeões disponíveis · Salvo automaticamente
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#9C978A] hover:text-[#F0E6D2] hover:bg-white/10 transition cursor-pointer"
            aria-label="Fechar filtros"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Active Challenge Lock Notice */}
          {activeChallenge && (
            <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-500/40 shrink-0">
                <Lock className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
                  Desafio Ativo · Filtros Travados
                </p>
                <p className="text-sm font-bold text-[#F9F1DF] mt-0.5">
                  {activeChallenge.title}
                </p>
                <p className="text-xs text-amber-100/80 mt-0.5">
                  {activeChallenge.description} Campeões fora dessa regra ficam
                  bloqueados com cadeado e não podem ser liberados enquanto o
                  modo Desafios estiver ligado.
                </p>
              </div>
            </div>
          )}

          {/* 1. Exclude Classes */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8AA6E]">
                1. Tirar Classes Inteiras
              </h3>
              <span className="text-[11px] text-[#7E7A70]">
                {activeChallenge
                  ? "Classes bloqueadas pelo desafio ficam travadas"
                  : "Clique para remover do sorteio"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CHAMPION_CLASSES.map((cls) => {
                const isLockedByChallenge = Boolean(
                  activeChallenge?.lockedOutClasses?.includes(cls.id)
                );
                const isBanned = excludedClassSet.has(cls.id);
                const countInClass = champions.filter((c) =>
                  championMatchesFilterClass(c, cls.id)
                ).length;

                return (
                  <button
                    key={cls.id}
                    type="button"
                    disabled={isLockedByChallenge}
                    onClick={() => onToggleClass(cls.id)}
                    title={
                      isLockedByChallenge
                        ? `Travado pelo desafio "${activeChallenge?.title}"`
                        : undefined
                    }
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition ${
                      isLockedByChallenge
                        ? "border-amber-500/45 bg-amber-950/30 text-amber-200/75 cursor-not-allowed opacity-75"
                        : isBanned
                          ? "border-rose-500/60 bg-rose-500/15 text-rose-200 cursor-pointer"
                          : "border-white/10 bg-white/[0.03] text-[#E6DFCF] hover:border-[#C8AA6E]/45 hover:bg-white/[0.06] cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isLockedByChallenge ? (
                        <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : isBanned ? (
                        <Ban className="w-4 h-4 text-rose-400 shrink-0" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-[#0AC8B9]" />
                      )}
                      <span
                        className={`text-sm font-semibold ${
                          isLockedByChallenge || isBanned
                            ? "line-through opacity-90"
                            : ""
                        }`}
                      >
                        {cls.label}
                      </span>
                    </div>
                    <span className="text-[11px] opacity-60">
                      {countInClass}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Saved Ban List Summary + Share/Import */}
          <section className="rounded-xl border border-white/10 bg-[#0D1424]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8AA6E]">
                2. Sua Lista de Campeões Banidos ({bannedChampions.length})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareCode}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 text-[11px] font-medium text-[#D6D0C4] hover:border-[#C8AA6E]/50 transition cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#C8AA6E]" />
                      <span>Copiar lista</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowImport((prev) => !prev)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 text-[11px] font-medium text-[#D6D0C4] hover:border-[#C8AA6E]/50 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#0AC8B9]" />
                  <span>Importar</span>
                </button>
              </div>
            </div>

            {showImport && (
              <div className="mb-3 p-3 rounded-lg bg-[#070B14] border border-[#0AC8B9]/30 space-y-2">
                <p className="text-xs text-[#A09B8C]">
                  Cole o código que seu amigo copiou para usar a mesma lista:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Cole o código aqui..."
                    className="flex-1 rounded-lg border border-white/15 bg-[#0A101D] px-3 py-1.5 text-xs text-[#F0E6D2] focus:outline-none focus:border-[#0AC8B9]"
                  />
                  <button
                    type="button"
                    onClick={handleImportSubmit}
                    className="px-3 py-1.5 rounded-lg bg-[#0AC8B9] text-[#060911] text-xs font-bold hover:brightness-110 transition cursor-pointer"
                  >
                    Aplicar
                  </button>
                </div>
                {importError && (
                  <p className="text-xs text-rose-400">{importError}</p>
                )}
              </div>
            )}

            {bannedChampions.length === 0 ? (
              <p className="text-xs text-[#7E7A70]">
                Nenhum campeão específico banido ainda. Clique nos campeões abaixo para adicionar à lista.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {bannedChampions.map((champ) => (
                  <button
                    key={champ.id}
                    type="button"
                    onClick={() => onToggleChampion(champ.id)}
                    className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border border-rose-500/45 bg-rose-500/15 text-xs text-rose-200 hover:bg-rose-500/25 transition cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveChampionImageUrl(champ.icon)}
                      alt={champ.name}
                      className="w-5 h-5 rounded-full"
                    />
                    <span>{champ.name}</span>
                    <X className="w-3 h-3 text-rose-300" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 3. Champion Search & Grid */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8AA6E]">
                3. Banir Campeões Específicos
              </h3>
              <span className="text-[11px] text-[#7E7A70]">
                Clique no ícone para banir/desbanir
              </span>
            </div>

            <div className="relative mb-3">
              <Search className="w-4 h-4 text-[#8C887E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar campeão ou classe (ex: Yuumi, Mago, Teemo)..."
                className="w-full rounded-xl border border-white/15 bg-[#060911] pl-10 pr-4 py-2.5 text-sm text-[#F0E6D2] placeholder-[#6B675E] focus:outline-none focus:border-[#C8AA6E]"
              />
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {filteredGrid.map((champ) => {
                const isLockedByChallenge = Boolean(
                  activeChallenge && !activeChallenge.allows(champ)
                );
                const isChampBanned = excludedChampSet.has(champ.id);
                const isClassBanned = excludedClasses.some((cls) =>
                  championMatchesFilterClass(champ, cls)
                );

                return (
                  <button
                    key={champ.id}
                    type="button"
                    disabled={isLockedByChallenge}
                    onClick={() => onToggleChampion(champ.id)}
                    title={
                      isLockedByChallenge
                        ? `${champ.name} — Travado pelo desafio "${activeChallenge?.title}"`
                        : `${champ.name} (${champ.tags
                            .map((t) => CLASS_LABEL_MAP[t])
                            .join(", ")})`
                    }
                    className={`group relative flex flex-col items-center p-1.5 rounded-xl border transition ${
                      isLockedByChallenge
                        ? "border-amber-500/35 bg-amber-950/20 opacity-50 cursor-not-allowed"
                        : isChampBanned
                          ? "border-rose-500/70 bg-rose-500/15 cursor-pointer"
                          : isClassBanned
                            ? "border-amber-500/30 bg-white/[0.02] opacity-45 cursor-pointer"
                            : "border-white/10 bg-white/[0.03] hover:border-[#C8AA6E]/60 hover:bg-white/[0.07] cursor-pointer"
                    }`}
                  >
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveChampionImageUrl(champ.icon)}
                        alt={champ.name}
                        loading="lazy"
                        className={`w-full h-full object-cover transition ${
                          isLockedByChallenge || isChampBanned
                            ? "grayscale opacity-45"
                            : ""
                        }`}
                      />
                      {isLockedByChallenge ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                          <Lock className="w-5 h-5 text-amber-400" />
                        </div>
                      ) : isChampBanned ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-rose-950/50">
                          <Ban className="w-6 h-6 text-rose-400" />
                        </div>
                      ) : null}
                    </div>
                    <span
                      className={`mt-1 text-[11px] font-medium truncate w-full text-center ${
                        isLockedByChallenge
                          ? "text-amber-200/70 line-through"
                          : isChampBanned
                            ? "text-rose-300 line-through"
                            : "text-[#D6D0C4]"
                      }`}
                    >
                      {champ.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/10 bg-[#070B14]">
          <button
            type="button"
            onClick={onClearAll}
            disabled={
              excludedClasses.length === 0 && excludedChampionIds.length === 0
            }
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/10 text-xs font-semibold text-[#C8C3B6] hover:text-white hover:border-white/25 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpar todos os filtros
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#8F6D32] via-[#C8AA6E] to-[#8F6D32] text-xs font-bold uppercase tracking-[0.16em] text-[#090D16] hover:brightness-110 transition cursor-pointer"
          >
            Pronto ({availableCount})
          </button>
        </div>
      </div>
    </div>
  );
}
