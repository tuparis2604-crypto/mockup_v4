import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  ChevronRight,
  FileText,
  Users,
  Calendar,
  Lock,
  Eye,
  FilePen,
  Save,
  Send,
  Paperclip,
  X,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import Card from "@/components/Card";
import PageIntro from "@/components/PageIntro";
import VersionBadge from "@/components/VersionBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  getMe,
  logout,
  getHighestRole,
  getAllUsers,
  getAssessmentCycles,
  updateCyclePublishAuth,
  isGP,
  isGestor,
  isGestorAuxiliar,
  getSelfReview,
  saveSelfReview,
  getProgressForms,
  saveProgressForm,
} from "@/lib/api";
import type {
  User as UserType,
  AssessmentCycle as CycleType,
  CycleStepStatus,
  SelfReview as SelfReviewType,
  ProgressForm,
} from "@/lib/api";

const SELF_REVIEW_QUESTIONS = [
  "Quais foram suas principais entregas e conquistas neste ciclo?",
  "Em quais áreas você percebeu maior crescimento?",
  "O que você identificou como principal oportunidade de desenvolvimento?",
  "Quais situações foram mais desafiadoras e como você as enfrentou?",
  "Que evidências você pode compartilhar do seu desenvolvimento?",
];

const PROGRESS_FORM_QUESTIONS = [
  "Quais ações definidas na reunião principal foram colocadas em prática?",
  "O que avançou bem no seu desenvolvimento neste quadrimestre?",
  "O que está mais difícil e por quê?",
  "Que apoio ou recursos você precisaria para acelerar seu desenvolvimento?",
  "Como você avalia seu progresso em relação às metas definidas na jornada?",
];

const STEP_STATUS_CONFIG: Record<
  CycleStepStatus,
  { label: string; icon: React.ReactNode; className: string }
> = {
  not_started: {
    label: "Não iniciado",
    icon: <Circle size={14} className="text-muted-foreground" />,
    className: "text-muted-foreground",
  },
  pending: {
    label: "Pendente",
    icon: <Clock size={14} className="text-amber-500" />,
    className: "text-amber-700",
  },
  in_progress: {
    label: "Em andamento",
    icon: <Clock size={14} className="text-blue-500" />,
    className: "text-blue-700",
  },
  completed: {
    label: "Concluído",
    icon: <CheckCircle2 size={14} className="text-green-500" />,
    className: "text-green-700",
  },
  delayed: {
    label: "Atrasado",
    icon: <AlertTriangle size={14} className="text-red-500" />,
    className: "text-red-700",
  },
  draft: {
    label: "Rascunho",
    icon: <FilePen size={14} className="text-indigo-400" />,
    className: "text-indigo-700",
  },
  private: {
    label: "Privado",
    icon: <Lock size={14} className="text-slate-400" />,
    className: "text-slate-700",
  },
  published: {
    label: "Publicado",
    icon: <Eye size={14} className="text-green-500" />,
    className: "text-green-700",
  },
  awaiting_review: {
    label: "Aguardando revisão",
    icon: <Clock size={14} className="text-purple-400" />,
    className: "text-purple-700",
  },
};

const OVERALL_STATUS_BADGE: Record<string, { label: string; className: string }> = {
  not_started: { label: "Não iniciado", className: "bg-secondary text-muted-foreground" },
  in_progress: { label: "Em andamento", className: "bg-blue-100 text-blue-800" },
  completed: { label: "Concluído", className: "bg-green-100 text-green-800" },
};

function StepRow({
  label,
  status,
  description,
}: {
  label: string;
  status: CycleStepStatus;
  description?: string;
}) {
  const cfg = STEP_STATUS_CONFIG[status] || STEP_STATUS_CONFIG.not_started;
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border/50 last:border-0">
      <div className="flex-shrink-0 mt-0.5">{cfg.icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <span className={`text-xs font-medium flex-shrink-0 ${cfg.className}`}>{cfg.label}</span>
    </div>
  );
}

function InlineSelfReviewForm({
  cycleId,
  employeeId,
  readOnly,
}: {
  cycleId: string;
  employeeId: string;
  readOnly: boolean;
}) {
  const [selfReview, setSelfReview] = useState<SelfReviewType | null>(null);
  const [answers, setAnswers] = useState<string[]>(Array(SELF_REVIEW_QUESTIONS.length).fill(""));
  const [attachments, setAttachments] = useState<{ name: string; type: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getSelfReview(cycleId).then((review) => {
      if (review) {
        setSelfReview(review);
        setAnswers(
          SELF_REVIEW_QUESTIONS.map((q) => review.responses.find((r) => r.question === q)?.answer || "")
        );
        setAttachments(review.attachments.map((a) => ({ name: a.name, type: a.type })));
      }
      setLoaded(true);
    });
  }, [cycleId]);

  const handleSave = async (submit = false) => {
    setSaving(true);
    try {
      const review = await saveSelfReview({
        cycle_id: cycleId,
        employee_id: employeeId,
        responses: SELF_REVIEW_QUESTIONS.map((q, i) => ({ question: q, answer: answers[i] })),
        attachments: attachments.map((a) => ({ name: a.name, url: "", type: a.type })),
        status: submit ? "submitted" : "draft",
        submitted_at: submit ? new Date().toISOString() : undefined,
      });
      setSelfReview(review);
      toast.success(submit ? "Autoavaliação enviada!" : "Rascunho salvo.");
    } catch {
      toast.error("Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachments((prev) => [...prev, { name: file.name, type: file.type }]);
    e.target.value = "";
  };

  if (!loaded) return <p className="text-sm text-muted-foreground py-4">Carregando...</p>;

  const isSubmitted = selfReview?.status === "submitted" || selfReview?.status === "reviewed";
  const disabled = isSubmitted || readOnly;
  const hasAnswers = answers.some((a) => a.trim().length > 0);

  return (
    <div className="space-y-4 pt-2">
      {selfReview?.status && (
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold w-fit ${
          isSubmitted ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
        }`}>
          {isSubmitted ? <CheckCircle2 size={12} /> : <Clock size={12} />}
          {isSubmitted ? "Enviada" : "Rascunho"}
          {selfReview.submitted_at && (
            <span className="ml-1 opacity-70">{new Date(selfReview.submitted_at).toLocaleDateString("pt-BR")}</span>
          )}
        </div>
      )}
      {readOnly && !isSubmitted && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
          Apenas o gerido pode preencher este formulário.
        </p>
      )}
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        {SELF_REVIEW_QUESTIONS.map((q, idx) => (
          <div key={idx}>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              {idx + 1}. {q}
            </label>
            <Textarea
              placeholder="Sua resposta..."
              value={answers[idx]}
              onChange={(e) =>
                setAnswers((prev) => {
                  const u = [...prev];
                  u[idx] = e.target.value;
                  return u;
                })
              }
              className="min-h-16 text-sm"
              disabled={disabled}
            />
          </div>
        ))}
        <div>
          <label className="block text-xs font-semibold text-foreground mb-1.5">
            Evidências e Anexos (opcional)
          </label>
          {!disabled && (
            <label className="flex items-center gap-2 p-2.5 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-secondary/30 transition-colors text-xs text-muted-foreground mb-2">
              <Paperclip size={13} />
              Adicionar arquivo (PDF, imagem...)
              <input type="file" className="hidden" onChange={handleFileAdd} />
            </label>
          )}
          {attachments.map((a, i) => (
            <div key={i} className="flex items-center gap-2 p-2 bg-secondary/40 rounded-lg mb-1">
              <Paperclip size={12} className="text-muted-foreground flex-shrink-0" />
              <span className="text-xs flex-1 truncate">{a.name}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                >
                  <X size={12} className="text-muted-foreground hover:text-foreground" />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground bg-secondary/50 rounded-lg p-3">
          Sua autoavaliação será revisada pelo GP. O gestor verá apenas o que for compartilhado na Reunião 2.
        </p>
        {!disabled && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleSave(false)}
              disabled={saving || !hasAnswers}
              className="flex-1 text-xs"
            >
              <Save size={12} className="mr-1" /> Salvar Rascunho
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => handleSave(true)}
              disabled={saving || !hasAnswers}
              className="flex-1 text-xs"
            >
              <Send size={12} className="mr-1" /> Enviar
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}

function InlineProgressForm({
  cycleId,
  employeeId,
  readOnly,
}: {
  cycleId: string;
  employeeId: string;
  readOnly: boolean;
}) {
  const [form, setForm] = useState<ProgressForm | null>(null);
  const [answers, setAnswers] = useState<string[]>(Array(PROGRESS_FORM_QUESTIONS.length).fill(""));
  const [attachments, setAttachments] = useState<{ name: string; type: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getProgressForms({ cycle_id: cycleId, employee_id: employeeId }).then((forms) => {
      const q1 = forms.find((f) => f.quadrimestre === 1);
      if (q1 && q1.status !== "not_started") {
        setForm(q1);
        setAnswers(
          PROGRESS_FORM_QUESTIONS.map((q) => q1.responses.find((r) => r.question === q)?.answer || "")
        );
        setAttachments(q1.attachments.map((a) => ({ name: a.name, type: a.type })));
      }
      setLoaded(true);
    });
  }, [cycleId, employeeId]);

  const handleSave = async (submit = false) => {
    setSaving(true);
    try {
      const saved = await saveProgressForm({
        cycle_id: cycleId,
        employee_id: employeeId,
        quadrimestre: 1,
        responses: PROGRESS_FORM_QUESTIONS.map((q, i) => ({ question: q, answer: answers[i] })),
        attachments: attachments.map((a) => ({ name: a.name, url: "", type: a.type })),
        status: submit ? "submitted" : "draft",
        due_date: "2026-06-30",
        submitted_at: submit ? new Date().toISOString() : undefined,
      });
      setForm(saved);
      toast.success(submit ? "Formulário enviado!" : "Rascunho salvo.");
    } catch {
      toast.error("Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachments((prev) => [...prev, { name: file.name, type: file.type }]);
    e.target.value = "";
  };

  if (!loaded) return <p className="text-sm text-muted-foreground py-4">Carregando...</p>;

  const status = form?.status || "not_started";
  const isSubmitted = status === "submitted" || status === "reviewed_by_gp";
  const disabled = isSubmitted || readOnly;
  const hasAnswers = answers.some((a) => a.trim());

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
          isSubmitted
            ? "bg-green-100 text-green-800"
            : status === "draft"
            ? "bg-amber-100 text-amber-800"
            : "bg-secondary text-muted-foreground"
        }`}>
          {isSubmitted ? <CheckCircle2 size={11} /> : <Clock size={11} />}
          {isSubmitted ? "Enviado" : status === "draft" ? "Rascunho" : "Não iniciado"}
        </div>
        <span className="text-xs text-muted-foreground">Prazo: 30/06/2026</span>
      </div>
      {readOnly && !isSubmitted && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
          Apenas o gerido pode preencher este formulário.
        </p>
      )}
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        {PROGRESS_FORM_QUESTIONS.map((q, idx) => (
          <div key={idx}>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              {idx + 1}. {q}
            </label>
            <Textarea
              placeholder="Sua resposta..."
              value={answers[idx]}
              onChange={(e) =>
                setAnswers((prev) => {
                  const u = [...prev];
                  u[idx] = e.target.value;
                  return u;
                })
              }
              className="min-h-16 text-sm"
              disabled={disabled}
            />
          </div>
        ))}
        <div>
          <label className="block text-xs font-semibold text-foreground mb-1.5">
            Evidências e Anexos (opcional)
          </label>
          {!disabled && (
            <label className="flex items-center gap-2 p-2.5 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-secondary/30 transition-colors text-xs text-muted-foreground mb-2">
              <Paperclip size={13} />
              Adicionar arquivo
              <input type="file" className="hidden" onChange={handleFileAdd} />
            </label>
          )}
          {attachments.map((a, i) => (
            <div key={i} className="flex items-center gap-2 p-2 bg-secondary/40 rounded-lg mb-1">
              <Paperclip size={12} className="text-muted-foreground flex-shrink-0" />
              <span className="text-xs flex-1 truncate">{a.name}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                >
                  <X size={12} className="text-muted-foreground hover:text-foreground" />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground bg-secondary/50 rounded-lg p-3">
          <strong>Diferença do check-in:</strong> Este formulário é estruturado, obrigatório e acontece a cada 4 meses. O GP acompanha com reunião específica.
        </p>
        {!disabled && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleSave(false)}
              disabled={saving || !hasAnswers}
              className="flex-1 text-xs"
            >
              <Save size={12} className="mr-1" /> Salvar Rascunho
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => handleSave(true)}
              disabled={saving || !hasAnswers}
              className="flex-1 text-xs"
            >
              <Send size={12} className="mr-1" /> Enviar Formulário
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}

function CycleCard({
  cycle,
  employee,
  manager,
  expanded,
  onToggle,
  currentUser,
  onPublishAuth,
}: {
  cycle: CycleType;
  employee: UserType | undefined;
  manager: UserType | undefined;
  expanded: boolean;
  onToggle: () => void;
  currentUser: UserType;
  onPublishAuth: (cycleId: string, authorized: boolean) => void;
}) {
  const [activeTab, setActiveTab] = useState<"steps" | "self-review" | "progress-form">("steps");
  const overallCfg = OVERALL_STATUS_BADGE[cycle.overall_status] || OVERALL_STATUS_BADGE.not_started;
  const hasDeepFollowup = employee?.deep_followup;

  const isEmployee = cycle.employee_id === currentUser.id;
  const isGPUser = isGP(currentUser.roles);
  const isManagerOfCycle = cycle.manager_id === currentUser.id;
  const canSeeFormTabs = isEmployee || isGPUser || isManagerOfCycle;
  const formReadOnly = !isEmployee;

  return (
    <Card className={`transition-all ${hasDeepFollowup ? "border-l-4 border-l-amber-400" : ""}`}>
      {/* Header */}
      <button className="w-full text-left" onClick={onToggle} type="button">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
              <span className="text-accent font-bold text-sm">{employee?.name?.charAt(0) || "?"}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-foreground text-sm">{employee?.name || "—"}</p>
                {hasDeepFollowup && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">
                    Acomp. Profundo
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {employee?.faixa} · {employee?.area} · Ciclo {cycle.year}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${overallCfg.className}`}>
              {overallCfg.label}
            </span>
            <ChevronRight
              size={16}
              className={`text-muted-foreground transition-transform ${expanded ? "rotate-90" : ""}`}
            />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar size={12} />
          <span>Etapa atual: <strong className="text-foreground">{cycle.current_step}</strong></span>
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users size={11} /> Gestor: <strong className="text-foreground">{manager?.name || "—"}</strong>
          </span>
        </div>
      </button>

      {/* Expanded */}
      {expanded && (
        <div className="mt-4 pt-4 border-t border-border">
          {/* Tab bar */}
          <div className="flex gap-1 mb-5 bg-secondary/40 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab("steps")}
              className={`flex-1 text-xs font-medium px-3 py-1.5 rounded-md transition-colors ${
                activeTab === "steps"
                  ? "bg-white shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Etapas
            </button>
            {canSeeFormTabs && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab("self-review")}
                  className={`flex-1 text-xs font-medium px-3 py-1.5 rounded-md transition-colors ${
                    activeTab === "self-review"
                      ? "bg-white shadow-sm text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Autoavaliação
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("progress-form")}
                  className={`flex-1 text-xs font-medium px-3 py-1.5 rounded-md transition-colors ${
                    activeTab === "progress-form"
                      ? "bg-white shadow-sm text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Formulário Q1
                </button>
              </>
            )}
          </div>

          {/* Tab: Etapas */}
          {activeTab === "steps" && (
            <>
              {isGPUser && (
                <div className="mb-4 p-3 bg-secondary/50 rounded-lg border border-border flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Autoriza publicação do resultado do assessment?</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {cycle.assessment_publish_authorized
                        ? "Sim — resultado visível para o colaborador."
                        : "Não — resultado não será exibido ao colaborador."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPublishAuth(cycle.id, !cycle.assessment_publish_authorized)}
                    className={`flex-shrink-0 relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      cycle.assessment_publish_authorized ? "bg-accent" : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform ${
                        cycle.assessment_publish_authorized ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              )}
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Etapas do Ciclo
              </p>
              <StepRow label="Assessment" status={cycle.assessment_status} description="Resultado anual do assessment" />
              <StepRow label="Reunião 1 — GP + Gerido" status={cycle.meeting_1_status} description="Compreensão do resultado" />
              <StepRow label="Autoavaliação" status={cycle.self_review_status} description="Respondida pelo gerido" />
              <StepRow label="Reunião 2 — GP + Gerido" status={cycle.meeting_2_status} description="Feedback sobre autoavaliação" />
              <StepRow label="Avaliação do Gestor" status={cycle.manager_review_status} description="Respondida pelo gestor — gerido vê apenas se publicada" />
              <StepRow label="Reunião GP + Gestor" status={cycle.meeting_gp_manager_status} description="Alinhamento antes da reunião principal" />
              <StepRow label="Reunião Principal" status={cycle.main_meeting_status} description="GP + Gestor + Gerido — define jornada" />
              <StepRow label="Definição da Jornada" status={cycle.journey_status} description="Áreas, metas, treinamentos e ações" />
              <StepRow label="Formulário Quadrimestral 1" status={cycle.progress_form_1_status} description="Respondido pelo gerido a cada 4 meses" />
              <StepRow label="Formulário Quadrimestral 2" status={cycle.progress_form_2_status} description="Segundo acompanhamento" />
            </>
          )}

          {/* Tab: Autoavaliação */}
          {activeTab === "self-review" && (
            <InlineSelfReviewForm
              cycleId={cycle.id}
              employeeId={cycle.employee_id}
              readOnly={formReadOnly}
            />
          )}

          {/* Tab: Formulário Q1 */}
          {activeTab === "progress-form" && (
            <InlineProgressForm
              cycleId={cycle.id}
              employeeId={cycle.employee_id}
              readOnly={formReadOnly}
            />
          )}
        </div>
      )}
    </Card>
  );
}

export default function AssessmentCycle() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<UserType | null>(null);
  const [cycles, setCycles] = useState<CycleType[]>([]);
  const [allUsers, setAllUsers] = useState<UserType[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>("cycle-1");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const currentUser = await getMe();
        if (!currentUser) { setLocation("/login"); return; }
        setUser(currentUser);
        const [fetchedCycles, users] = await Promise.all([
          getAssessmentCycles({ year: 2026 }),
          getAllUsers(),
        ]);
        setCycles(fetchedCycles);
        setAllUsers(users);
      } catch {
        setLocation("/login");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [setLocation]);

  const handleLogout = async () => { await logout(); setLocation("/login"); };

  const handlePublishAuth = async (cycleId: string, authorized: boolean) => {
    const updated = await updateCyclePublishAuth(cycleId, authorized);
    setCycles((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  const highestRole = getHighestRole(user.roles);
  const isGPUser = isGP(user.roles);
  const isGestorUser = isGestor(user.roles) || isGestorAuxiliar(user.roles);

  const visibleCycles = isGPUser
    ? cycles
    : isGestorUser
    ? cycles.filter((c) => {
        const employee = allUsers.find((u) => u.id === c.employee_id);
        return employee?.manager_id === user.id;
      })
    : cycles.filter((c) => c.employee_id === user.id);

  const getUserById = (id?: string) => allUsers.find((u) => u.id === id);

  const completedCount = visibleCycles.filter((c) => c.overall_status === "completed").length;
  const inProgressCount = visibleCycles.filter((c) => c.overall_status === "in_progress").length;
  const notStartedCount = visibleCycles.filter((c) => c.overall_status === "not_started").length;

  return (
    <DashboardLayout userName={user.name} userRole={highestRole} onLogout={handleLogout}>
      <div className="mb-2 flex items-center gap-3">
        <FileText size={24} className="text-accent" />
        <h1 className="text-2xl font-bold text-foreground">Ciclo de Assessment</h1>
        <VersionBadge version="V1" />
      </div>

      <PageIntro text="Acompanhamento das etapas do ciclo anual, do resultado do assessment à definição da jornada de desenvolvimento. Cada pessoa pode estar em uma etapa diferente." />

      {(isGPUser || isGestorUser) && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-green-600">{completedCount}</p>
            <p className="text-xs text-muted-foreground mt-1">Concluídos</p>
          </Card>
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-blue-600">{inProgressCount}</p>
            <p className="text-xs text-muted-foreground mt-1">Em andamento</p>
          </Card>
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-muted-foreground">{notStartedCount}</p>
            <p className="text-xs text-muted-foreground mt-1">Não iniciados</p>
          </Card>
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-3 text-xs">
        {(["completed", "in_progress", "delayed", "pending", "draft", "private"] as CycleStepStatus[]).map(
          (s) => {
            const cfg = STEP_STATUS_CONFIG[s];
            return (
              <span key={s} className="flex items-center gap-1 text-muted-foreground">
                {cfg.icon} {cfg.label}
              </span>
            );
          }
        )}
      </div>

      {visibleCycles.length === 0 ? (
        <Card className="text-center py-12">
          <p className="text-muted-foreground text-sm">Nenhum ciclo encontrado para este perfil.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleCycles.map((cycle) => (
            <CycleCard
              key={cycle.id}
              cycle={cycle}
              employee={getUserById(cycle.employee_id)}
              manager={getUserById(cycle.manager_id)}
              expanded={expandedId === cycle.id}
              onToggle={() => setExpandedId(expandedId === cycle.id ? null : cycle.id)}
              currentUser={user}
              onPublishAuth={handlePublishAuth}
            />
          ))}
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <Button variant="outline" size="sm" onClick={() => setLocation("/checkins")}>
          Ver Check-ins
        </Button>
        <Button variant="outline" size="sm" onClick={() => setLocation("/jornada")}>
          Ver Jornada
        </Button>
        {isGPUser && (
          <Button variant="outline" size="sm" onClick={() => setLocation("/pendencias")}>
            Ver Pendências
          </Button>
        )}
      </div>

      <p className="mt-6 text-xs text-muted-foreground italic">Dados simulados. Integração futura com Supabase/n8n.</p>
    </DashboardLayout>
  );
}
