"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  Users,
} from "lucide-react";
import { CreateSessionResponse } from "@/entities/session";
import { getBackendUrl, isBackendConfigured } from "@/shared/api/backend";
import { generateRandomNickname } from "@/shared/lib/random-name";
import { readSessionJson, writeSessionJson } from "@/shared/lib/storage";

const NICKNAME_STORAGE_KEY = "lol-arena-nickname-v1";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateMockRoomCode(): string {
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export function SessionLobby() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backendReady = isBackendConfigured();

  // Cada aba nova ganha um nome aleatorio proprio (salvo apenas na sessao da aba)
  // e dispara um ping silencioso em /api/health para acordar o Render em segundo plano
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const saved = readSessionJson<string>(NICKNAME_STORAGE_KEY);
      setNickname(saved?.trim() || generateRandomNickname());
    });

    if (backendReady) {
      fetch(`${getBackendUrl()}/api/health`).catch(() => {});
    }

    return () => cancelAnimationFrame(raf);
  }, [backendReady]);

  function saveNickname(value: string): string {
    const finalName = value.trim() || generateRandomNickname();
    writeSessionJson(NICKNAME_STORAGE_KEY, finalName);
    return finalName;
  }

  async function handleCreateSession() {
    if (creating) return;
    setCreating(true);
    setError(null);

    const playerName = saveNickname(nickname);

    if (!backendReady) {
      const mockCode = generateMockRoomCode();
      router.push(
        `/sala/${encodeURIComponent(mockCode)}?nome=${encodeURIComponent(playerName)}`
      );
      return;
    }

    try {
      const res = await fetch(`${getBackendUrl()}/api/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName }),
      });

      if (!res.ok) {
        throw new Error("Não foi possível criar a sessão.");
      }

      const data = (await res.json()) as CreateSessionResponse;
      router.push(
        `/sala/${encodeURIComponent(data.code)}?nome=${encodeURIComponent(data.suggestedPlayerName)}`
      );
    } catch {
      setError(
        "Não foi possível conectar ao servidor de sessões. Tente novamente."
      );
      setCreating(false);
    }
  }

  async function handleJoinSession(e: FormEvent) {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code || joining) return;

    setJoining(true);
    setError(null);

    const playerName = saveNickname(nickname);

    if (!backendReady) {
      router.push(
        `/sala/${encodeURIComponent(code)}?nome=${encodeURIComponent(playerName)}`
      );
      return;
    }

    try {
      const res = await fetch(
        `${getBackendUrl()}/api/sessions/${encodeURIComponent(code)}`
      );

      if (res.status === 404) {
        setError("Sessão não encontrada. Confira o código e tente novamente.");
        setJoining(false);
        return;
      }

      if (!res.ok) {
        throw new Error("Erro ao validar sessão.");
      }

      router.push(
        `/sala/${encodeURIComponent(code)}?nome=${encodeURIComponent(playerName)}`
      );
    } catch {
      setError("Erro de conexão ao verificar o código da sala.");
      setJoining(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient Hextech background lines */}
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] rounded-full border border-[#C8AA6E]/25" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full border border-[#0AC8B9]/15" />
      </div>

      <div className="relative w-full max-w-lg rounded-2xl border border-[#C8AA6E]/35 bg-[#0A101D]/90 backdrop-blur-xl p-7 sm:p-8 shadow-[0_0_80px_rgba(200,170,110,0.12)]">
        {/* Decorative Hextech corners */}
        <span className="pointer-events-none absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#C8AA6E] rounded-tl-2xl" />
        <span className="pointer-events-none absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#C8AA6E] rounded-tr-2xl" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#C8AA6E] rounded-bl-2xl" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#C8AA6E] rounded-br-2xl" />

        <div className="flex flex-col items-center text-center mb-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/bravery-logo.jpg"
            alt="Bravery"
            className="mb-4 w-20 h-20 rounded-2xl border border-[#C8AA6E]/45 object-cover shadow-[0_0_24px_rgba(200,170,110,0.16)]"
          />

          <p className="text-[11px] uppercase tracking-[0.28em] text-[#0AC8B9] font-semibold mb-1.5">
            League of Legends · Arena
          </p>
          <h1 className="font-[family-name:var(--font-cinzel)] text-2xl sm:text-3xl font-bold tracking-[0.18em] text-transparent bg-clip-text bg-gradient-to-b from-[#F9F1DF] via-[#E5C98B] to-[#A68240]">
            BRAVERY
          </h1>
          <p className="mt-2 text-sm text-[#A09B8C]">
            Crie uma sala ao vivo, compartilhe o código e gire a roleta junto com seu time.
          </p>
        </div>

        {/* Nickname Input (pre-filled with random name like Telinha) */}
        <div className="mb-5">
          <label
            htmlFor="arena-nickname"
            className="block text-xs uppercase tracking-[0.18em] text-[#C8AA6E]/90 font-semibold mb-2"
          >
            Seu Nome na Roleta
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Users className="w-4 h-4 text-[#0AC8B9]/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="arena-nickname"
                type="text"
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Digite seu apelido..."
                className="w-full rounded-xl border border-[#C8AA6E]/30 bg-[#060A14] pl-10 pr-4 py-3 text-sm text-[#F0E6D2] placeholder-[#5B5A56] focus:outline-none focus:border-[#C8AA6E] focus:ring-2 focus:ring-[#C8AA6E]/25 transition"
              />
            </div>
            <button
              type="button"
              onClick={() => setNickname(generateRandomNickname())}
              title="Gerar outro nome aleatório"
              className="px-3.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[#C8AA6E] transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Primary Action: Create Public Session */}
        <button
          type="button"
          onClick={handleCreateSession}
          disabled={creating || joining}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8F6D32] via-[#C8AA6E] to-[#8F6D32] px-5 py-3.5 text-sm font-bold uppercase tracking-[0.18em] text-[#090D16] shadow-[0_0_25px_rgba(200,170,110,0.3)] hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
        >
          {creating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          <span>{creating ? "Criando Sessão..." : "Criar Nova Sessão"}</span>
        </button>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#7A776E]">
            ou entrar com código
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Join Existing Session */}
        <form onSubmit={handleJoinSession} className="flex gap-2">
          <div className="relative flex-1">
            <KeyRound className="w-4 h-4 text-[#C8AA6E]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              maxLength={10}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Ex: A7K9P2"
              className="w-full rounded-xl border border-white/15 bg-[#060A14] pl-10 pr-4 py-3 text-sm font-mono uppercase tracking-widest text-[#F0E6D2] placeholder-[#5B5A56] focus:outline-none focus:border-[#0AC8B9] transition"
            />
          </div>
          <button
            type="submit"
            disabled={joining || creating || !joinCode.trim()}
            className="flex items-center gap-1.5 px-5 py-3 rounded-xl border border-[#0AC8B9]/50 bg-[#0AC8B9]/15 text-xs font-bold uppercase tracking-[0.16em] text-[#7CF3E8] hover:bg-[#0AC8B9]/25 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
          >
            {joining ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Entrar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 text-center">
            {error}
          </div>
        )}

        {/* Discrete link to Private Friends Room (with match history & fixed names) */}
        <div className="mt-7 pt-5 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-xs text-[#7E7A70]">
            Tem senha da sala fechada?
          </span>
          <Link
            href="/privada"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] text-xs font-semibold text-[#C8AA6E] hover:border-[#C8AA6E]/50 hover:bg-[#C8AA6E]/10 transition"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Sala Privada</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
