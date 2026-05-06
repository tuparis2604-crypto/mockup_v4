import { useLocation } from "wouter";
import {
  Map,
  Target,
  TrendingUp,
  GitBranch,
  Layers,
  BarChart2,
  Brain,
  ArrowRight,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import Card from "@/components/Card";
import PageIntro from "@/components/PageIntro";
import VersionBadge from "@/components/VersionBadge";
import { Button } from "@/components/ui/button";
import { getMe, logout, getHighestRole } from "@/lib/api";
import { useEffect, useState } from "react";
import type { User } from "@/lib/api";

const teaserBlocks = [
  {
    icon: Target,
    title: "Macros e Metas do Ciclo",
    description: "Visualização consolidada de todas as macrocompetências e metas definidas no ciclo anual.",
    version: "V2" as const,
  },
  {
    icon: TrendingUp,
    title: "Evolução por Competência",
    description: "Gráfico de progresso individual por competência ao longo do ciclo de desenvolvimento.",
    version: "V2" as const,
  },
  {
    icon: GitBranch,
    title: "Jornada Visual",
    description: "Linha do tempo visual conectando assessment, reuniões, registros e formulários.",
    version: "V2" as const,
  },
  {
    icon: Layers,
    title: "Histórico de Ciclos",
    description: "Comparativo entre ciclos anteriores e o atual, com evolução de competências ao longo do tempo.",
    version: "V3" as const,
  },
  {
    icon: BarChart2,
    title: "Radar de Competências",
    description: "Visão em radar mostrando o nível atual em cada competência versus as metas do ciclo.",
    version: "V3" as const,
  },
  {
    icon: Brain,
    title: "Análise com IA",
    description: "Classificação automática, resumo de evolução e sugestões baseadas em padrões de desenvolvimento.",
    version: "V3" as const,
  },
];

export default function DevelopmentMap() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const init = async () => {
      const currentUser = await getMe();
      if (!currentUser) { setLocation("/login"); return; }
      setUser(currentUser);
    };
    init();
  }, [setLocation]);

  const handleLogout = async () => { await logout(); setLocation("/login"); };

  const userName = user?.name || "—";
  const userRole = user ? getHighestRole(user.roles) : "Colaborador";

  return (
    <DashboardLayout userName={userName} userRole={userRole} onLogout={handleLogout}>
      <div className="mb-2 flex items-center gap-3">
        <Map size={22} className="text-accent" />
        <h1 className="text-2xl font-bold text-foreground">Visão de Evolução</h1>
        <VersionBadge version="V2" />
      </div>

      <PageIntro text="Acompanhe sua evolução em tempo real dentro do plano de desenvolvimento — veja como está progredindo em cada competência enquanto o ciclo acontece. Diferente do Dashboard Pessoal, que consolida ciclos encerrados, aqui o foco é o progresso atual." />

      {/* Roadmap */}
      <div className="mb-1 mt-6">
        <h2 className="text-sm font-semibold text-foreground mb-1">Em construção</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Os blocos abaixo chegarão conforme a integração avança. Alguns dados já estão disponíveis em outras seções da plataforma.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {teaserBlocks.map((block) => {
          const Icon = block.icon;
          return (
            <Card key={block.title} className="opacity-70 relative overflow-hidden border-dashed">
              <div className="absolute top-3 right-3">
                <VersionBadge version={block.version} />
              </div>
              <div className="flex items-start gap-3 mb-2 pr-12">
                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                  <Icon size={18} className="text-accent" />
                </div>
                <p className="font-bold text-foreground text-sm leading-tight">{block.title}</p>
              </div>
              <p className="text-xs text-muted-foreground">{block.description}</p>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button variant="outline" size="sm" onClick={() => setLocation("/jornada")}>
          Jornada e Metas <ArrowRight size={12} className="ml-1" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => setLocation("/ciclo-assessment")}>
          Ciclo de Assessment <ArrowRight size={12} className="ml-1" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => setLocation("/checkins")}>
          Check-ins <ArrowRight size={12} className="ml-1" />
        </Button>
      </div>
    </DashboardLayout>
  );
}
