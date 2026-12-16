"use client";

import { useState, FormEvent } from "react";
import { Eye, EyeOff, Lock, Shield, Sparkles } from "lucide-react";

interface LoginGateProps {
  onSuccess: () => void;
}

export function LoginGate({ onSuccess }: LoginGateProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password.trim() || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !data.ok) {
        setError(data.error || "Senha incorreta.");
        setShaking(true);
        setTimeout(() => setShaking(false), 450);
        setLoading(false);
        return;
      }

      onSuccess();
    } catch {
      setError("Erro de conexão. Tente novamente.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient Hextech background lines */}
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] rounded-full border border-[#C8AA6E]/25" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-[#0AC8B9]/15" />
      </div>

      <div
        className={`relative w-full max-w-md rounded-2xl border border-[#C8AA6E]/35 bg-[#0A101D]/90 backdrop-blur-xl p-8 shadow-[0_0_80px_rgba(200,170,110,0.12)] ${
          shaking ? "animate-shake" : ""
        }`}
      >
        {/* Decorative Hextech corners */}
        <span className="pointer-events-none absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#C8AA6E] rounded-tl-2xl" />
        <span className="pointer-events-none absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#C8AA6E] rounded-tr-2xl" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#C8AA6E] rounded-bl-2xl" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#C8AA6E] rounded-br-2xl" />

        <div className="flex flex-col items-center text-center mb-8">
          <div className="relative mb-4 flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C8AA6E]/25 to-[#0AC8B9]/15 border border-[#C8AA6E]/50 shadow-[0_0_30px_rgba(200,170,110,0.2)]">
            <Shield className="w-8 h-8 text-[#C8AA6E]" />
            <Sparkles className="w-4 h-4 text-[#0AC8B9] absolute -top-1.5 -right-1.5" />
          </div>

          <p className="text-[11px] uppercase tracking-[0.28em] text-[#0AC8B9] font-semibold mb-1.5">
            League of Legends · Arena
          </p>
          <h1 className="font-[family-name:var(--font-cinzel)] text-2xl sm:text-3xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-[#F9F1DF] via-[#E5C98B] to-[#A68240]">
            ARENA SORTEADOR
          </h1>
          <p className="mt-2 text-sm text-[#A09B8C]">
            Área exclusiva de <span className="text-[#0AC8B9] font-medium">Kim</span>,{" "}
            <span className="text-[#C8AA6E] font-medium">Edinho</span> &{" "}
            <span className="text-[#F43F5E] font-medium">João Pedro</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="arena-password"
              className="block text-xs uppercase tracking-[0.18em] text-[#C8AA6E]/90 font-semibold mb-2"
            >
              Senha de Acesso
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#C8AA6E]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="arena-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite a senha do grupo..."
                autoFocus
                className="w-full rounded-xl border border-[#C8AA6E]/30 bg-[#060A14] pl-10 pr-11 py-3 text-sm text-[#F0E6D2] placeholder-[#5B5A56] focus:outline-none focus:border-[#C8AA6E] focus:ring-2 focus:ring-[#C8AA6E]/25 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A09B8C] hover:text-[#F0E6D2] transition cursor-pointer"
                aria-label="Mostrar ou ocultar senha"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#8F6D32] via-[#C8AA6E] to-[#8F6D32] px-5 py-3.5 text-sm font-bold uppercase tracking-[0.18em] text-[#090D16] shadow-[0_0_25px_rgba(200,170,110,0.3)] hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            {loading ? "Entrando na Arena..." : "Entrar na Arena"}
          </button>
        </form>
      </div>
    </div>
  );
}
