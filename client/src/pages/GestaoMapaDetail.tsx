import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import {
  Map,
  ArrowLeft,
  Target,
  TrendingUp,
  GitBranch,
  Layers,
  BarChart2,
  Brain,
  Construction,
  GraduationCap,
  Mail,
  Briefcase,
  MessageSquare,
  History,
  Zap,
  Clock,
  CheckCircle2,
  Circle,
  ArrowRight,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import Card from "@/components/Card";
import PageIntro from "@/components/PageIntro";
import VersionBadge from "@/components/VersionBadge";
import { Button } from "@/components/ui/button";
import {
  getMe,
  logout,
  getHighestRole,
  getAllUsers,
  getMacroGoals,
  getSuggestions,
  getActivePeriod,
  getCareerHistory,
  getAssessmentCycles,
  getRoleDisplayName,
} from "@/lib/api";
import type { User, MacroGoal, PeriodSuggestion, CareerEntry, AssessmentCycle } from "@/lib/api";

const GOAL_STATUS_CONFIG = {
  active: { label: "Em andamento", icon: <Clock size={13} className="text-blue-500" />, className: "text-blue-700" },
  achieved: { label: "Alcançado", icon: <CheckCircle2 size={13} className="text-green-500" />, className: "text-green-700" },
  paused: { label: "Pausado", icon: <Circle size={13} className="text-muted-foreground" />, className: "text-muted-foreground" },
};

const SUGGESTION_STATUS_CONFIG = {
  pending: { label: "Pendente", className: "bg-secondary text-muted-foreground" },
  in_progress: { label: "Em andamento", className: "bg-blue-100 text-blue-800" },
  done: { label: "Concluído", className: "bg-green-100 text-green-800" },
};

const teaserBlocks = [
  { icon: TrendingUp, title: "Evolução por Competência", description: "Gráfico de progresso por competência ao longo do ciclo.", version: "V2" as const },
  { icon: GitBranch, title: "Jornada Visual", description: "Linha do tempo conectando assessment, reuniões e registros.", version: "V2" as const },
  { icon: Layers, title: "Histórico de Ciclos", description: "Comparativo entre ciclos anteriores e o atual.", version: "V3" as const },
  { icon: BarChart2, title: "Radar de Competências", description: "Nível atual vs. metas em cada competência.", version: "V3" as const },
  { icon: Brain, title: "Análise com IA", description: "Classificação automática e sugestões baseadas em padrões.", version: "V3" as const },
];

export default function GestaoMapaDetail() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute<{ userId: string }>("/gestao/mapa/:userId");
  const userId = params?.userId;

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [goals, setGoals] = useState<MacroGoal[]>([]);
  const [suggestions, setSuggestions] = useState<PeriodSuggestion[]>([]);
  const [careerHistory, setCareerHistory] = useState<CareerEntry[]>([]);
  const [assessmentCycle, setAssessmentCycle] = useState<AssessmentCycle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    const init = async () => {
      const me = await getMe();
      if (!me) { setLocation("/login"); return; }
      setCurrentUser(me);

      const all = await getAllUsers();
      const target = all.find((u) => u.id === userId);
      if (!target) { setLocation("/gestao/mapa"); return; }
      setTargetUser(target);

      const period = await getActivePeriod(userId);
      const [g, s, career, cycles] = await Promise.all([
        period ? getMacroGoals(period.id) : Promise.resolve([]),
        period ? getSuggestions(period.id) : Promise.resolve([]),
        getCareerHistory(userId),
        getAssessmentCycles({ employee_id: userId }),
      ]);
      setGoals(g);
      setSuggestions(s);
      setCareerHistory(career);
      if (cycles.length > 0) setAssessmentCycle(cycles[cycles.length - 1]);
      setLoading(false);
    };
    init();
  }, [userId, setLocation]);

  const handleLogout = async () => { await logout(); setLocation("/login"); };

  if (!currentUser || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (!targetUser) return null;

  const highestTargetRole = getHighestRole(targetUser.roles);
  const achievedGoals = goals.filter((g) => g.status === "achieved").length;
  const activeGoals = goals.filter((g) => g.status === "active").length;

  return (
    <DashboardLayout
      userName={currentUser.name}
      userRole={getHighestRole(currentUser.roles)}
      onLogout={handleLogout}
    >
      {/* Back */}
      <button
        type="button"
        onClick={() => setLocation("/gestao/mapa")}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors"
      >
        <ArrowLeft size={15} /> Voltar à lista
      </button>

      {/* User profile header */}
      <Card className="mb-6 border-accent/20 bg-accent/5">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
            <span className="text-accent font-bold text-xl">{targetUser.name.charAt(0)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h1 className="text-xl font-bold text-foreground">{targetUser.name}</h1>
              <span className="text-xs font-medium px-2 py-0.5 bg-accent/20 text-accent rounded-full">
                {getRoleDisplayName(highestTargetRole)}
              </span>
              {targetUser.deep_followup && (
                <span className="text-xs font-medium px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                  Atenção especial
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              {targetUser.area && <span>{targetUser.area}</span>}
              {targetUser.faixa && <span>· {targetUser.faixa}</span>}
            </div>
            <div className="flex flex-wrap gap-4 mt-1.5">
              {targetUser.formacao && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <GraduationCap size={11} /> {targetUser.formacao}
                </span>
              )}
              {targetUser.contato && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Mail size={11} /> {targetUser.contato}
                </span>
              )}
            </div>
            {targetUser.primary_macros && targetUser.primary_macros.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {targetUser.primary_macros.map((m) => (
                  <span key={m} className="text-[11px] px-2 py-0.5 bg-secondary rounded-full text-muted-foreground">
                    {m}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex-shrink-0">
            <Map size={20} className="text-accent opacity-40" />
          </div>
        </div>
      </Card>

      <div className="mb-2 flex items-center gap-2">
        <h2 className="text-lg font-bold text-foreground">Mapa da Equipe</h2>
        <VersionBadge version="V2" />
      </div>
      <PageIntro text="Visão do ciclo, metas e plano de desenvolvimento deste colaborador." />

      {/* Stats */}
      {goals.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-blue-600">{activeGoals}</p>
            <p className="text-xs text-muted-foreground mt-1">Metas ativas</p>
          </Card>
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-green-600">{achievedGoals}</p>
            <p className="text-xs text-muted-foreground mt-1">Alcançadas</p>
          </Card>
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-accent">{suggestions.filter((s) => s.status !== "done").length}</p>
            <p className="text-xs text-muted-foreground mt-1">Ações em curso</p>
          </Card>
        </div>
      )}

      {/* Assessment cycle status */}
      {assessmentCycle && (
        <section className="mb-6">
          <h3 className="text-sm font-bold text-foreground mb-2">Ciclo de Assessment {assessmentCycle.year}</h3>
          <Card className={assessmentCycle.assessment_publish_authorized ? "border-green-200 bg-green-50/40" : ""}>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-medium text-foreground">Etapa atual: <span className="text-accent">{assessmentCycle.current_step}</span></p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Resultado do assessment: {assessmentCycle.assessment_publish_authorized ? (
                    <span className="text-green-700 font-medium">Publicado ao colaborador</span>
                  ) : (
                    <span className="text-amber-700 font-medium">Não publicado</span>
                  )}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="text-xs h-7"
                onClick={() => setLocation("/ciclo-assessment")}
              >
                Ver ciclo <ArrowRight size={12} className="ml-1" />
              </Button>
            </div>
          </Card>
        </section>
      )}

      {/* Goals */}
      <section className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Target size={16} className="text-accent" />
          <h3 className="text-sm font-bold text-foreground">Metas e Direcionadores</h3>
        </div>
        {goals.length === 0 ? (
          <Card className="text-center py-6">
            <p className="text-muted-foreground text-sm">Nenhuma meta definida neste ciclo.</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {goals.map((goal) => {
              const statusCfg = GOAL_STATUS_CONFIG[goal.status] || GOAL_STATUS_CONFIG.active;
              return (
                <Card key={goal.id}>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
                      <Zap size={14} className="text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="text-xs font-semibold text-accent">{goal.macro}</span>
                        <span className={`flex items-center gap-1 text-xs ${statusCfg.className}`}>
                          {statusCfg.icon} {statusCfg.label}
                        </span>
                      </div>
                      <p className="text-sm text-foreground">{goal.description}</p>
                      {goal.target && (
                        <p className="mt-1 text-xs text-muted-foreground flex items-start gap-1">
                          <Target size={10} className="mt-0.5 flex-shrink-0" /> {goal.target}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <section className="mb-6">
          <h3 className="text-sm font-bold text-foreground mb-3">Ações e Sugestões</h3>
          <div className="space-y-2">
            {suggestions.map((sug) => {
              const statusCfg = SUGGESTION_STATUS_CONFIG[sug.status] || SUGGESTION_STATUS_CONFIG.pending;
              return (
                <div key={sug.id} className="flex items-center gap-3 p-3 bg-secondary/40 rounded-lg border border-border/50">
                  <p className="flex-1 text-sm text-foreground">{sug.text}</p>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${statusCfg.className}`}>
                    {statusCfg.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Career history */}
      {careerHistory.length > 0 && (
        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Briefcase size={16} className="text-accent" />
            <h3 className="text-sm font-bold text-foreground">Histórico Profissional</h3>
          </div>
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
            <div className="space-y-3">
              {[...careerHistory].reverse().map((entry) => {
                const isCurrent = !entry.to_date;
                return (
                  <div key={entry.id} className="flex items-start gap-4 pl-9 relative">
                    <div className={`absolute left-[13px] top-2 w-2.5 h-2.5 rounded-full border-2 border-background ${isCurrent ? "bg-accent" : "bg-muted-foreground/40"}`} />
                    <div className={`flex-1 p-3 rounded-lg border ${isCurrent ? "border-accent/30 bg-accent/5" : "border-border bg-card"}`}>
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <p className="font-semibold text-foreground text-sm">{entry.cargo}</p>
                          <p className="text-xs text-muted-foreground">{entry.area} · {entry.faixa}</p>
                        </div>
                        <p className="text-xs text-muted-foreground flex-shrink-0">
                          {new Date(entry.from_date).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}
                          {" – "}
                          {isCurrent ? <span className="text-accent font-medium">Atual</span> : new Date(entry.to_date!).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Quick links */}
      <section className="mb-6">
        <h3 className="text-sm font-bold text-foreground mb-3">Acesso Rápido</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => setLocation(`/gerido/${userId}`)}
            className="flex items-center gap-3 p-3.5 bg-secondary/40 rounded-lg border border-border hover:border-accent/40 transition-all text-left">
            <MessageSquare size={18} className="text-accent flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground text-sm">Registros de Progresso</p>
              <p className="text-xs text-muted-foreground">Check-ins e histórico deste colaborador</p>
            </div>
            <ArrowRight size={14} className="text-muted-foreground flex-shrink-0" />
          </button>
          <button type="button" onClick={() => setLocation("/ciclo-assessment")}
            className="flex items-center gap-3 p-3.5 bg-secondary/40 rounded-lg border border-border hover:border-accent/40 transition-all text-left">
            <Target size={18} className="text-accent flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground text-sm">Ciclo de Assessment</p>
              <p className="text-xs text-muted-foreground">Etapas e status do ciclo anual</p>
            </div>
            <ArrowRight size={14} className="text-muted-foreground flex-shrink-0" />
          </button>
        </div>
      </section>

      {/* Roadmap teaser */}
      <div className="mb-3 p-4 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 flex items-start gap-3">
        <Construction size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-amber-900">Visão completa em V2/V3</p>
          <p className="text-xs text-amber-800 mt-0.5">
            Radar de competências, jornada visual e gráficos de evolução chegarão com a integração Supabase.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
        {teaserBlocks.map((block) => {
          const Icon = block.icon;
          return (
            <Card key={block.title} className="opacity-65 relative overflow-hidden border-dashed">
              <div className="absolute top-3 right-3">
                <VersionBadge version={block.version} />
              </div>
              <div className="flex items-start gap-3 mb-2 pr-12">
                <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                  <Icon size={16} className="text-accent" />
                </div>
                <p className="font-bold text-foreground text-sm leading-tight">{block.title}</p>
              </div>
              <p className="text-xs text-muted-foreground">{block.description}</p>
            </Card>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
