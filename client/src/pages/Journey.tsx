import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Route,
  Target,
  BookOpen,
  Zap,
  CheckCircle2,
  Clock,
  Circle,
  GraduationCap,
  MessageSquare,
  ArrowRight,
  Briefcase,
  ClipboardList,
  Lock,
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
  getMacroGoals,
  getSuggestions,
  getActivePeriod,
  getTrainings,
  getCareerHistory,
  getAssessmentCycles,
  isGP,
  isGestor,
} from "@/lib/api";
import type { User, MacroGoal, PeriodSuggestion, Training, CareerEntry, AssessmentCycle } from "@/lib/api";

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

const FORMAT_LABEL: Record<string, string> = {
  presencial: "Presencial",
  youtube: "YouTube",
  lg: "LG",
  video: "Vídeo",
  link: "Link",
  pdf: "PDF",
  slides: "Slides/PPT",
};

const FORMAT_COLOR: Record<string, string> = {
  presencial: "bg-blue-50 text-blue-700",
  youtube: "bg-red-50 text-red-700",
  lg: "bg-purple-50 text-purple-700",
  video: "bg-indigo-50 text-indigo-700",
  link: "bg-sky-50 text-sky-700",
  pdf: "bg-amber-50 text-amber-700",
  slides: "bg-emerald-50 text-emerald-700",
};

export default function Journey() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [goals, setGoals] = useState<MacroGoal[]>([]);
  const [suggestions, setSuggestions] = useState<PeriodSuggestion[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [careerHistory, setCareerHistory] = useState<CareerEntry[]>([]);
  const [assessmentCycle, setAssessmentCycle] = useState<AssessmentCycle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const currentUser = await getMe();
        if (!currentUser) { setLocation("/login"); return; }
        setUser(currentUser);

        const period = await getActivePeriod(currentUser.id);
        if (period) {
          const [g, s] = await Promise.all([
            getMacroGoals(period.id),
            getSuggestions(period.id),
          ]);
          setGoals(g);
          setSuggestions(s);
        }

        const [t, career, cycles] = await Promise.all([
          getTrainings({ suggested_for: currentUser.id }),
          getCareerHistory(currentUser.id),
          getAssessmentCycles({ employee_id: currentUser.id }),
        ]);
        setTrainings(t);
        setCareerHistory(career);
        if (cycles.length > 0) setAssessmentCycle(cycles[cycles.length - 1]);
      } catch {
        setLocation("/login");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [setLocation]);

  const handleLogout = async () => { await logout(); setLocation("/login"); };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  const highestRole = getHighestRole(user.roles);
  const isElevated = isGP(user.roles) || isGestor(user.roles);

  const achievedGoals = goals.filter((g) => g.status === "achieved").length;
  const activeGoals = goals.filter((g) => g.status === "active").length;

  return (
    <DashboardLayout userName={user.name} userRole={highestRole} onLogout={handleLogout}>
      <div className="mb-2 flex items-center gap-3">
        <Route size={22} className="text-accent" />
        <h1 className="text-2xl font-bold text-foreground">Plano de Desenvolvimento</h1>
        <VersionBadge version="V1" />
      </div>

      <PageIntro text="Consolidado do ciclo de assessment — direcionadores, metas e ações definidas para o seu desenvolvimento. É aqui que ficam as decisões da Reunião Principal." />

      {/* Stats rápidos */}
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

      {/* Resultado do Assessment */}
      {assessmentCycle && (
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList size={18} className="text-accent" />
            <h2 className="text-lg font-bold text-foreground">Resultado do Assessment</h2>
          </div>
          {assessmentCycle.assessment_publish_authorized ? (
            <Card className="border-green-200 bg-green-50/40">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={20} className="text-green-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-green-900 text-sm">Assessment {assessmentCycle.year} disponível</p>
                  <p className="text-xs text-green-800 mt-1">
                    Etapa atual: <span className="font-medium">{assessmentCycle.current_step}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(["assessment_status", "self_review_status", "manager_review_status", "main_meeting_status"] as const).map((key) => {
                      const labelMap: Record<string, string> = {
                        assessment_status: "Assessment GP",
                        self_review_status: "Autoavaliação",
                        manager_review_status: "Avaliação do Gestor",
                        main_meeting_status: "Reunião Principal",
                      };
                      const val = assessmentCycle[key];
                      const color = val === "completed" ? "bg-green-100 text-green-800" : val === "draft" || val === "in_progress" ? "bg-blue-100 text-blue-800" : "bg-secondary text-muted-foreground";
                      return (
                        <span key={key} className={`text-xs px-2 py-0.5 rounded-full font-medium ${color}`}>
                          {labelMap[key]}: {val === "completed" ? "Concluído" : val === "draft" ? "Em andamento" : val === "in_progress" ? "Em andamento" : "Pendente"}
                        </span>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 text-green-800 border-green-300 hover:bg-green-100"
                    onClick={() => setLocation("/ciclo-assessment")}
                  >
                    Ver ciclo completo <ArrowRight size={13} className="ml-1" />
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="border-muted bg-secondary/30">
              <div className="flex items-center gap-3">
                <Lock size={18} className="text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Resultado ainda não publicado</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    O resultado do assessment {assessmentCycle.year} será disponibilizado pelo GP após autorização.
                  </p>
                </div>
              </div>
            </Card>
          )}
        </section>
      )}

      {/* Metas por macrocompetência */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Target size={18} className="text-accent" />
          <h2 className="text-lg font-bold text-foreground">Metas e Direcionadores</h2>
        </div>

        {goals.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-muted-foreground text-sm">
              Nenhuma meta definida. A jornada é definida na Reunião Principal.
            </p>
            {isElevated && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setLocation("/ciclo-assessment")}
              >
                Ver Ciclo de Assessment
              </Button>
            )}
          </Card>
        ) : (
          <div className="space-y-3">
            {goals.map((goal) => {
              const statusCfg = GOAL_STATUS_CONFIG[goal.status] || GOAL_STATUS_CONFIG.active;
              return (
                <Card key={goal.id}>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Zap size={16} className="text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-semibold text-accent">{goal.macro}</span>
                        <span className="text-xs text-muted-foreground">·</span>
                        <span className={`flex items-center gap-1 text-xs ${statusCfg.className}`}>
                          {statusCfg.icon} {statusCfg.label}
                        </span>
                      </div>
                      <p className="text-sm text-foreground leading-relaxed">{goal.description}</p>
                      {goal.target && (
                        <p className="mt-1.5 text-xs text-muted-foreground flex items-start gap-1">
                          <Target size={11} className="mt-0.5 flex-shrink-0" />
                          {goal.target}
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

      {/* Ações sugeridas */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen size={18} className="text-accent" />
          <h2 className="text-lg font-bold text-foreground">Ações e Sugestões</h2>
        </div>

        {suggestions.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-muted-foreground text-sm">Nenhuma sugestão registrada ainda.</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {suggestions.map((sug) => {
              const statusCfg =
                SUGGESTION_STATUS_CONFIG[sug.status] || SUGGESTION_STATUS_CONFIG.pending;
              return (
                <div
                  key={sug.id}
                  className="flex items-center gap-3 p-3 bg-secondary/40 rounded-lg border border-border/50"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{sug.text}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Origem: {sug.source === "kickoff" ? "Reunião inicial" : sug.source === "intermediate" ? "Reunião intermediária" : "Sistema"}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${statusCfg.className}`}>
                    {statusCfg.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Treinamentos sugeridos */}
      {trainings.length > 0 && (
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap size={18} className="text-accent" />
            <h2 className="text-lg font-bold text-foreground">Treinamentos Indicados</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {trainings.slice(0, 4).map((t) => (
              <Card key={t.id} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                  <GraduationCap size={16} className="text-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground text-sm">{t.title}</p>
                  {t.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{t.description}</p>
                  )}
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${FORMAT_COLOR[t.format] || "bg-secondary text-muted-foreground"}`}>
                      {FORMAT_LABEL[t.format] || t.format}
                    </span>
                    {t.duration_minutes && (
                      <span className="text-xs text-muted-foreground">
                        {t.duration_minutes >= 60
                          ? `${Math.round(t.duration_minutes / 60)}h`
                          : `${t.duration_minutes}min`}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          {trainings.length > 4 && (
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              onClick={() => setLocation("/treinamentos")}
            >
              Ver todos os treinamentos <ArrowRight size={14} className="ml-1" />
            </Button>
          )}
        </section>
      )}

      {/* Histórico Profissional */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Briefcase size={18} className="text-accent" />
          <h2 className="text-lg font-bold text-foreground">Histórico Profissional</h2>
        </div>

        {careerHistory.length === 0 ? (
          <Card className="text-center py-6">
            <p className="text-muted-foreground text-sm">Nenhum histórico registrado. Virá do Smartsheet em V2.</p>
          </Card>
        ) : (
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
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs text-muted-foreground">
                            {new Date(entry.from_date).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}
                            {" – "}
                            {isCurrent ? <span className="text-accent font-medium">Atual</span> : new Date(entry.to_date!).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground mt-3">
          Histórico de cargos, remunerações e área. Dados completos virão do Smartsheet em V2.
        </p>
      </section>

      {/* Acesso rápido */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare size={18} className="text-accent" />
          <h2 className="text-lg font-bold text-foreground">Acesso Rápido</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLocation("/checkins")}
            className="flex items-center gap-3 p-4 bg-secondary/40 rounded-lg border border-border hover:border-accent/40 transition-all text-left"
          >
            <MessageSquare size={20} className="text-accent flex-shrink-0" />
            <div>
              <p className="font-semibold text-foreground text-sm">Check-ins</p>
              <p className="text-xs text-muted-foreground">Registros contínuos da jornada</p>
            </div>
            <ArrowRight size={14} className="text-muted-foreground ml-auto flex-shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => setLocation("/ciclo-assessment")}
            className="flex items-center gap-3 p-4 bg-secondary/40 rounded-lg border border-border hover:border-accent/40 transition-all text-left"
          >
            <Target size={20} className="text-accent flex-shrink-0" />
            <div>
              <p className="font-semibold text-foreground text-sm">Ciclo de Assessment</p>
              <p className="text-xs text-muted-foreground">Etapas e status do ciclo anual</p>
            </div>
            <ArrowRight size={14} className="text-muted-foreground ml-auto flex-shrink-0" />
          </button>
        </div>
      </section>

      <p className="mt-6 text-xs text-muted-foreground italic">Dados simulados. Histórico profissional e mapa completo chegarão em versões futuras.</p>
    </DashboardLayout>
  );
}
