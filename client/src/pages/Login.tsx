import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Card from "@/components/Card";
import { requestOtp, verifyOtp } from "@/lib/api";

const DEMO_PROFILES = [
  { name: "Maria", email: "maria@company.com", roleLabel: "Sócio", color: "bg-purple-100 text-purple-800 border-purple-200" },
  { name: "Lucia", email: "lucia@company.com", roleLabel: "GDP", color: "bg-teal-100 text-teal-800 border-teal-200" },
  { name: "Carlos", email: "carlos@company.com", roleLabel: "Gestor / Gerido", color: "bg-blue-100 text-blue-800 border-blue-200" },
  { name: "Ana", email: "ana@company.com", roleLabel: "Gerido", color: "bg-green-100 text-green-800 border-green-200" },
];

export default function Login() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [quickLoading, setQuickLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError("");
    try {
      const result = await requestOtp(email);
      if (result.success) {
        setStep("otp");
      } else {
        setError(result.message);
      }
    } catch {
      setError("Erro ao solicitar código. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) return;
    setLoading(true);
    setError("");
    try {
      const result = await verifyOtp(email, otp);
      if (result.success) {
        setLocation("/");
      } else {
        setError(result.message);
      }
    } catch {
      setError("Erro ao verificar código. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (profileEmail: string) => {
    setQuickLoading(profileEmail);
    setError("");
    try {
      const r1 = await requestOtp(profileEmail);
      if (!r1.success) { setError(r1.message); return; }
      const r2 = await verifyOtp(profileEmail, "123456");
      if (r2.success) {
        setLocation("/");
      } else {
        setError(r2.message);
      }
    } catch {
      setError("Erro ao acessar perfil.");
    } finally {
      setQuickLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Logo */}
        <div className="text-center mb-8">
          <img src="/logo-asbz.png" alt="ASBZ" className="h-32 mx-auto mb-6 object-contain" />
          <p className="text-muted-foreground text-sm">Desenvolvimento Contínuo de Pessoas</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Login Card */}
          <Card>
            {step === "email" ? (
              <form onSubmit={handleSendCode} className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-1">Bem-vindo</h2>
                  <p className="text-sm text-muted-foreground">
                    Insira seu e-mail corporativo para acessar a plataforma.
                  </p>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-900">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-foreground">E-mail Corporativo</label>
                  <Input
                    type="email"
                    placeholder="seu.email@empresa.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full"
                    disabled={loading}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={!email || loading}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {loading ? "Enviando..." : "Receber Código"}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  Código de acesso válido por 15 minutos.
                </p>
              </form>
            ) : (
              <form onSubmit={handleVerifyCode} className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-1">Verificar Código</h2>
                  <p className="text-sm text-muted-foreground">
                    Código enviado para <strong>{email}</strong>
                  </p>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-900">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-foreground">Código de Acesso</label>
                  <Input
                    type="text"
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    maxLength={6}
                    className="w-full text-center text-2xl tracking-widest"
                    disabled={loading}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={otp.length !== 6 || loading}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {loading ? "Verificando..." : "Acessar"}
                </Button>

                <Button
                  type="button"
                  onClick={() => { setStep("email"); setOtp(""); setError(""); }}
                  variant="outline"
                  className="w-full"
                  disabled={loading}
                >
                  Voltar
                </Button>
              </form>
            )}
          </Card>

          {/* Demo profiles */}
          <div>
            <div className="mb-3">
              <p className="text-sm font-semibold text-foreground">Acesso Demo</p>
              <p className="text-xs text-muted-foreground">Clique em um perfil para entrar como esse usuário e ver a plataforma do ponto de vista dele.</p>
            </div>
            <div className="space-y-2">
              {DEMO_PROFILES.map((p) => {
                const isLoading = quickLoading === p.email;
                return (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => handleQuickLogin(p.email)}
                    disabled={quickLoading !== null}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left hover:shadow-sm disabled:opacity-60 disabled:cursor-not-allowed ${p.color}`}
                  >
                    <div className="w-8 h-8 rounded-full bg-white/60 flex items-center justify-center flex-shrink-0 font-bold text-sm">
                      {p.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{p.name}</p>
                      <p className="text-xs opacity-75 font-medium">{p.roleLabel}</p>
                    </div>
                    <span className="text-xs opacity-60 flex-shrink-0">
                      {isLoading ? "..." : "→"}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-muted-foreground mt-3 text-center">
              Ambiente mock — dados simulados, sem backend real.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
