import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  ClipboardList,
  MessageSquare,
  Route,
  AlertCircle,
  Clock,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Users,
  LayoutDashboard,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import Card from "@/components/Card";
import {
  getMe,
  logout,
  getHighestRole,
  getRoleDisplayName,
  getActivePeriod,
  listCheckins,
  getAssessmentCycles,
  getProgressForms,
  getMacroGoals,
  getAllUsers,
  isGP,
  isGestor,
  isGestorAuxiliar,
  getDeepFollowups,
} from "@/lib/api";
import type { User, DevelopmentPeriod, Checkin, AssessmentCycle, ProgressForm, MacroGoal } from "@/lib/api";

function periodProgress(startDate: string, endDate: string): number {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  const now = Date.now();
  if (now <= start) return 0;
  if (now >= end) return 100;
  return Math.round(((now - start) / (end - start)) * 100);
}

function ModuleHeader({
  icon,
  title,
  path,
  onNavigate,
}: {
  icon: React.ReactNode;
  title: string;
  path: string;
  onNavigate: (p: string) => void;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="text-sm font-bold text-foreground">{title}</h2>
      </div>
      <button
        type="button"
        onClick={() => onNavigate(path)}
        className="text-xs text-accent hover:text-accent/80 flex items-center gap-1 transition-colors"
      >
        Ver mais <ChevronRight size={12} />
      </button>
    </div>
  );
}

export default function Home() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [period, setPeriod] = useState<DevelopmentPeriod | null>(null);
  const [records, setRecords] = useState<Checkin[]>([]);
  const [cycles, setCycles] = useState<AssessmentCycle[]>([]);
  const [progressForms, setProgressForms] = useState<ProgressForm[]>([]);
  const [goals, setGoals] = useState<MacroGoal[]>([]);
  const [teamCount, setTeamCount] = useState(0);
  const [deepFollowupCount, setDeepFollowupCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const currentUser = await getMe();
        if (currentUser) {
          setUser(currentUser);
          const [p, r, c, pf] = await Promise.all([
            getActivePeriod(currentUser.id),
            listCheckins({ user_id: currentUser.id }),
            getAssessmentCycles({ year: 2026 }),
            getProgressForms({ employee_id: currentUser.id }),
          ]);
          setPeriod(p);
          setRecords(r);
          setCycles(c);
          setProgressForms(pf);

          if (p) {
            const g = await getMacroGoals(p.id);
            setGoals(g);
          }

          if (isGP(currentUser.roles) || isGestor(currentUser.roles) || isGestorAuxiliar(currentUser.roles)) {
            const allUsers = await getAllUsers();
            const directs = allUsers.filter((u) => u.manager_id === currentUser.id);
            setTeamCount(directs.length);
          }

          if (isGP(currentUser.roles)) {
            const followups = await getDeepFollowups();
            setDeepFollowupCount(followups.filter((f) => f.status === "active").length);
          }
        } else {
          setLocation("/login");
        }
      } catch {
        setLocation("/login");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [setLocation]);

  const handleLogout = async () => { await logout(); setLocation("/login"); };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (!user) return null;

  const highestRole = getHighestRole(user.roles);
  const displayRole = getRoleDisplayName(highestRole);
  const isGPUser = isGP(user.roles);
  const isGestorUser = isGestor(user.roles) || isGestorAuxiliar(user.roles);

  const draftCount = records.filter((r) => r.status === "draft").length;
  const greenCount = records.filter((r) => r.flag === "green" && r.status === "published").length;
  const redCount = records.filter((r) => r.flag === "red").length;
  const progress = period ? periodProgress(period.start_date, period.end_date) : 0;

  const myCycle = cycles.find((c) => c.employee_id === user.id);
  const pendingProgressForm = progressForms.find((f) => f.status === "not_started");
  const activeGoals = goals.filter((g) => g.status === "active").length;
  const achievedGoals = goals.filter((g) => g.status === "achieved").length;

  const teamCycles = isGPUser
    ? cycles
    : isGestorUser
    ? cycles.filter((c) => c.manager_id === user.id)
    : [];

  // Alertas
  const alerts: { type: "warning" | "critical" | "success"; title: string; description: string }[] = [];
  if (draftCount > 0) {
    alerts.push({ type: "warning", title: `${draftCount} rascunho${draftCount > 1 ? "s" : ""} aguardando publicação`, description: "Revise e publique quando estiver pronto." });
  }
  if (redCount > 0) {
    alerts.push({ type: "critical", title: `${redCount} check-in${redCount > 1 ? "s" : ""} de flag vermelha`, description: "Registros críticos requerem atenção." });
  }
  if (myCycle?.self_review_status === "pending" || myCycle?.self_review_status === "not_started") {
    alerts.push({ type: "warning", title: "Autoavaliação pendente", description: "Sua autoavaliação do ciclo ainda não foi enviada." });
  }
  if (pendingProgressForm) {
    alerts.push({ type: "warning", title: "Formulário quadrimestral não enviado", description: "O formulário deste quadrimestre aguarda preenchimento." });
  }
  if (greenCount >= 3) {
    alerts.push({ type: "success", title: `${greenCount} check-ins verdes publicados`, description: "Bom ritmo de registros positivos no período." });
  }
  if (isGPUser && deepFollowupCount > 0) {
    alerts.push({ type: "warning", title: `${deepFollowupCount} colaborador${deepFollowupCount > 1 ? "es" : ""} em acompanhamento profundo`, description: "Verificar status dos acompanhamentos em andamento." });
  }

  return (
    <DashboardLayout userName={user.name} userRole={highestRole} onLogout={handleLogout}>

      {/* Perfil */}
      <div className="mb-5 flex items-center gap-4 p-4 bg-card border border-border rounded-xl">
        <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
          <span className="text-accent-foreground font-bold text-lg">{user.name.charAt(0)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-foreground leading-tight">Bem-vindo, {user.name}!</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {displayRole}
            {user.area && <> · {user.area}</>}
            {user.faixa && <> · {user.faixa}</>}
          </p>
          {user.primary_macros?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {user.primary_macros.slice(0, 3).map((m) => (
                <span key={m} className="text-[10px] px-2 py-0.5 rounded-full bg-accent/10 text-accent font-medium">{m}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Alertas */}
      {alerts.length > 0 && (
        <Card className="mb-6 border-l-4 border-l-amber-400 bg-amber-50/40 p-0 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-amber-100">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-amber-600" />
              <h2 className="text-sm font-bold text-amber-900">
                Alertas e Pendências
                <span className="ml-2 text-xs font-semibold px-1.5 py-0.5 bg-amber-200 text-amber-900 rounded-full">
                  {alerts.filter((a) => a.type !== "success").length}
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setLocation("/avisos")}
              className="text-xs text-amber-700 hover:text-amber-900 font-medium flex items-center gap-1 transition-colors"
            >
              Ver avisos <ChevronRight size={12} />
            </button>
          </div>
          <div className="divide-y divide-amber-100">
            {alerts.slice(0, 4).map((alert, idx) => (
              <div
                key={idx}
                className={`flex gap-3 px-4 py-3 ${alert.type === "critical" ? "bg-red-50" : alert.type === "success" ? "bg-green-50" : ""}`}
              >
                {alert.type === "critical" ? (
                  <XCircle size={15} className="text-red-600 flex-shrink-0 mt-0.5" />
                ) : alert.type === "success" ? (
                  <CheckCircle2 size={15} className="text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <Clock size={15} className="text-amber-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <p className={`font-semibold text-sm ${alert.type === "critical" ? "text-red-900" : alert.type === "success" ? "text-green-900" : "text-amber-900"}`}>
                    {alert.title}
                  </p>
                  <p className={`text-xs mt-0.5 ${alert.type === "critical" ? "text-red-700" : alert.type === "success" ? "text-green-700" : "text-amber-700"}`}>
                    {alert.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ══ Gestão ══ (GP / Gestor) */}
      {(isGPUser || isGestorUser) && (
        <div className="mb-6">
          <ModuleHeader
            icon={<Users size={16} className="text-accent" />}
            title="Gestão"
            path="/gestao/mapa"
            onNavigate={setLocation}
          />
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-lg font-bold text-foreground">{teamCount}</p>
                <p className="text-xs text-muted-foreground">Colaboradores diretos</p>
              </div>
              <div>
                <p className="text-lg font-bold text-blue-600">
                  {teamCycles.filter((c) => c.overall_status === "in_progress").length}
                </p>
                <p className="text-xs text-muted-foreground">Ciclos em andamento</p>
              </div>
            </div>
            {deepFollowupCount > 0 && (
              <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                <p className="text-xs text-amber-800 font-medium">
                  {deepFollowupCount} em acompanhamento profundo
                </p>
              </div>
            )}
            {isGPUser && (
              <button
                type="button"
                onClick={() => setLocation("/pendencias")}
                className="mt-3 flex items-center gap-1 text-xs text-accent hover:text-accent/80 transition-colors"
              >
                Ver pendências <ChevronRight size={11} />
              </button>
            )}
          </Card>
        </div>
      )}

      {/* ══ Plano de Desenvolvimento ══ */}
      <div className="mb-6">
        <ModuleHeader
          icon={<Route size={16} className="text-accent" />}
          title="Plano de Desenvolvimento"
          path="/jornada"
          onNavigate={setLocation}
        />
        <Card className="p-4">
          {myCycle && (
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-border/50">
              <ClipboardList size={14} className="text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground">Ciclo de Assessment:</span>
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                myCycle.overall_status === "completed" ? "bg-green-100 text-green-800"
                : myCycle.overall_status === "in_progress" ? "bg-blue-100 text-blue-800"
                : "bg-secondary text-muted-foreground"
              }`}>
                {myCycle.current_step}
              </span>
            </div>
          )}
          {period ? (
            <>
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div className="text-center">
                  <p className="text-lg font-bold text-blue-600">{activeGoals}</p>
                  <p className="text-xs text-muted-foreground">Metas ativas</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-green-600">{achievedGoals}</p>
                  <p className="text-xs text-muted-foreground">Alcançadas</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-foreground">{progress}%</p>
                  <p className="text-xs text-muted-foreground">Do período</p>
                </div>
              </div>
              <div className="w-full bg-secondary rounded-full h-1.5">
                <div className="bg-accent rounded-full h-1.5 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                {new Date(period.start_date).toLocaleDateString("pt-BR")} – {new Date(period.end_date).toLocaleDateString("pt-BR")}
              </p>
            </>
          ) : !myCycle ? (
            <p className="text-sm text-muted-foreground">Nenhum ciclo ou plano ativo. Solicite ao GDP o início do ciclo de assessment.</p>
          ) : (
            <p className="text-sm text-muted-foreground">O plano de desenvolvimento será definido ao final do ciclo de assessment.</p>
          )}
        </Card>
      </div>

      {/* ══ Meu Progresso ══ */}
      <div className="mb-6">
        <ModuleHeader
          icon={<MessageSquare size={16} className="text-accent" />}
          title="Meu Progresso"
          path="/checkins"
          onNavigate={setLocation}
        />
        <Card className="p-4">
          {records.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum check-in registrado ainda.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
                  <p className="text-lg font-bold text-green-700">{greenCount}</p>
                </div>
                <p className="text-xs text-muted-foreground">Verdes</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Clock size={13} className="text-amber-500" />
                  <p className="text-lg font-bold text-amber-700">{draftCount}</p>
                </div>
                <p className="text-xs text-muted-foreground">Rascunhos</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <p className="text-lg font-bold text-red-700">{redCount}</p>
                </div>
                <p className="text-xs text-muted-foreground">Vermelhos</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ══ Dashboards ══ */}
      <div className="mb-6">
        <ModuleHeader
          icon={<LayoutDashboard size={16} className="text-accent" />}
          title="Dashboards"
          path="/dashboard-pessoal"
          onNavigate={setLocation}
        />
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <TrendingUp size={20} className="text-accent flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">Dashboard Pessoal</p>
              <p className="text-xs text-muted-foreground">Visão consolidada e analítica do seu histórico de desenvolvimento.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLocation("/mapa-desenvolvimento")}
            className="mt-3 flex items-center gap-2 text-xs text-accent hover:text-accent/80 transition-colors"
          >
            Visão de Evolução (ciclo atual) <ChevronRight size={11} />
          </button>
        </Card>
      </div>

      <p className="mt-4 text-xs text-muted-foreground italic">Dados simulados. Integração futura com Supabase/n8n.</p>
    </DashboardLayout>
  );
}
