import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Map, Users, Search, ChevronRight, GraduationCap, Mail } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import Card from "@/components/Card";
import VersionBadge from "@/components/VersionBadge";
import PageIntro from "@/components/PageIntro";
import { Input } from "@/components/ui/input";
import { getMe, logout, getHighestRole, getAllUsers, getRoleDisplayName, isGP } from "@/lib/api";
import type { User } from "@/lib/api";

const ROLE_COLOR: Record<string, string> = {
  Colaborador: "bg-green-100 text-green-800",
  Gestor: "bg-blue-100 text-blue-800",
  GestorAuxiliar: "bg-sky-100 text-sky-800",
  GP: "bg-purple-100 text-purple-800",
  Sócio: "bg-purple-100 text-purple-800",
  RH: "bg-indigo-100 text-indigo-800",
  DP: "bg-teal-100 text-teal-800",
};

function UserCard({ u, onSelect }: { u: User; onSelect: (id: string) => void }) {
  const highestRole = getHighestRole(u.roles);
  const roleColor = ROLE_COLOR[highestRole] || "bg-secondary text-muted-foreground";
  return (
    <button
      type="button"
      onClick={() => onSelect(u.id)}
      className="w-full flex items-center gap-3 p-3.5 bg-card border border-border rounded-lg hover:border-accent/40 hover:shadow-sm transition-all text-left"
    >
      <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
        <span className="text-accent font-bold text-sm">{u.name.charAt(0)}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-foreground text-sm">{u.name}</span>
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${roleColor}`}>
            {getRoleDisplayName(highestRole)}
          </span>
          {u.faixa && <span className="text-xs text-muted-foreground">{u.faixa}</span>}
          {u.deep_followup && (
            <span className="text-[10px] px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full font-medium">
              Atenção especial
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-3 mt-0.5">
          {u.formacao && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <GraduationCap size={10} /> {u.formacao}
            </span>
          )}
          {u.contato && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Mail size={10} /> {u.contato}
            </span>
          )}
        </div>
      </div>
      <ChevronRight size={16} className="text-muted-foreground flex-shrink-0" />
    </button>
  );
}

export default function GestaoMapa() {
  const [, setLocation] = useLocation();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const me = await getMe();
      if (!me) { setLocation("/login"); return; }
      setCurrentUser(me);
      const all = await getAllUsers();
      setAllUsers(all);
      setLoading(false);
    };
    init();
  }, [setLocation]);

  const handleLogout = async () => { await logout(); setLocation("/login"); };

  if (!currentUser) return null;

  const gpMode = isGP(currentUser.roles);
  const title = gpMode ? "Mapas das Equipes" : "Mapa da Equipe";
  const intro = gpMode
    ? "Visão de todos os colaboradores agrupados por gestor. Clique em um nome para ver o mapa de desenvolvimento individual."
    : "Colaboradores sob sua gestão direta. Clique em um nome para ver o mapa de desenvolvimento individual.";

  const q = search.toLowerCase();

  const matchesSearch = (u: User) =>
    !q ||
    u.name.toLowerCase().includes(q) ||
    u.area?.toLowerCase().includes(q) ||
    u.faixa?.toLowerCase().includes(q) ||
    u.roles.some((r) => getRoleDisplayName(r).toLowerCase().includes(q));

  if (gpMode) {
    // Group all non-GP users by their manager
    const targets = allUsers.filter((u) => u.id !== currentUser.id && matchesSearch(u));
    const managers = allUsers.filter((u) => u.roles.includes("Gestor") || u.roles.includes("GestorAuxiliar"));

    const byManager: Record<string, User[]> = {};
    for (const u of targets) {
      const mgId = u.manager_id || "sem-gestor";
      if (!byManager[mgId]) byManager[mgId] = [];
      byManager[mgId].push(u);
    }

    const managerName = (id: string) => {
      if (id === "sem-gestor") return "Sem gestor atribuído";
      return managers.find((m) => m.id === id)?.name || `Gestor ${id}`;
    };

    const sortedGroups = Object.entries(byManager).sort(([a], [b]) =>
      managerName(a).localeCompare(managerName(b))
    );

    return (
      <DashboardLayout userName={currentUser.name} userRole={getHighestRole(currentUser.roles)} onLogout={handleLogout}>
        <div className="mb-2 flex items-center gap-3">
          <Map size={22} className="text-accent" />
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          <VersionBadge version="V2" />
        </div>

        <PageIntro text={intro} />

        <div className="relative mb-6 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, área ou função..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="text-muted-foreground text-sm">Carregando...</p>
        ) : sortedGroups.length === 0 ? (
          <Card className="text-center py-10">
            <Users size={28} className="mx-auto text-muted-foreground mb-2" />
            <p className="text-muted-foreground text-sm">Nenhum colaborador encontrado.</p>
          </Card>
        ) : (
          <div className="space-y-8">
            {sortedGroups.map(([mgId, members]) => (
              <div key={mgId}>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-800 font-bold text-xs">{managerName(mgId).charAt(0)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{managerName(mgId)}</p>
                    <p className="text-xs text-muted-foreground">{members.length} colaborador{members.length !== 1 ? "es" : ""}</p>
                  </div>
                </div>
                <div className="space-y-2 pl-9">
                  {members.map((u) => (
                    <UserCard key={u.id} u={u} onSelect={(id) => setLocation(`/gestao/mapa/${id}`)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardLayout>
    );
  }

  // Gestor mode: show only direct reports
  const directReports = allUsers.filter(
    (u) => u.manager_id === currentUser.id && matchesSearch(u)
  );

  return (
    <DashboardLayout userName={currentUser.name} userRole={getHighestRole(currentUser.roles)} onLogout={handleLogout}>
      <div className="mb-2 flex items-center gap-3">
        <Map size={22} className="text-accent" />
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <VersionBadge version="V2" />
      </div>

      <PageIntro text={intro} />

      <div className="relative mb-6 max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome, área ou função..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="text-muted-foreground text-sm">Carregando...</p>
      ) : directReports.length === 0 ? (
        <Card className="text-center py-10">
          <Users size={28} className="mx-auto text-muted-foreground mb-2" />
          <p className="text-muted-foreground text-sm">Nenhum colaborador direto encontrado.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {directReports.map((u) => (
            <UserCard key={u.id} u={u} onSelect={(id) => setLocation(`/gestao/mapa/${id}`)} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
