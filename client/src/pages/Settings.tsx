import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Bell, Lock, User, LogOut, Award } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { getMe, logout, getHighestRole } from "@/lib/api";
import type { User as UserType } from "@/lib/api";

const FAIXA_LABEL: Record<string, string> = {
  "Ciclo I": "Ciclo I",
  "Ciclo II": "Ciclo II",
  "Ciclo III": "Ciclo III",
};

export default function Settings() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<UserType | null>(null);
  const [notifications, setNotifications] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(true);

  useEffect(() => {
    const init = async () => {
      const me = await getMe();
      if (!me) { setLocation("/login"); return; }
      setUser(me);
    };
    init();
  }, [setLocation]);

  const handleLogout = async () => { await logout(); setLocation("/login"); };

  if (!user) return null;

  const highestRole = getHighestRole(user.roles);

  return (
    <DashboardLayout userName={user.name} userRole={highestRole} onLogout={handleLogout}>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Configurações</h1>
        <p className="text-muted-foreground">Gerencie suas preferências e configurações de conta.</p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Perfil */}
        <Card>
          <div className="flex items-center gap-4 mb-6">
            <User size={24} className="text-accent" />
            <h2 className="text-xl font-bold text-foreground">Perfil</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Nome</label>
              <Input type="text" value={user.name} disabled className="w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">E-mail Corporativo</label>
              <Input type="email" value={user.email} disabled className="w-full" />
            </div>
            {user.area && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Área</label>
                <Input type="text" value={user.area} disabled className="w-full" />
              </div>
            )}
            {user.formacao && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Formação</label>
                <Input type="text" value={user.formacao} disabled className="w-full" />
              </div>
            )}
          </div>
        </Card>

        {/* Nível de Desenvolvimento */}
        <Card>
          <div className="flex items-center gap-4 mb-6">
            <Award size={24} className="text-accent" />
            <h2 className="text-xl font-bold text-foreground">Nível de Desenvolvimento</h2>
          </div>
          <div className="p-4 bg-secondary/50 rounded-lg">
            <p className="font-medium text-foreground mb-2">
              Faixa Atual: {FAIXA_LABEL[user.faixa] || user.faixa}
            </p>
            <div className="w-full bg-border rounded-full h-2 mb-3">
              <div
                className="bg-accent h-2 rounded-full"
                style={{ width: user.faixa === "Ciclo III" ? "100%" : user.faixa === "Ciclo II" ? "60%" : "30%" }}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Nível de faixa reflete a trajetória de desenvolvimento no ciclo atual.
            </p>
          </div>
          {user.primary_macros?.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium text-foreground mb-2">Macrocompetências Prioritárias</p>
              <div className="flex flex-wrap gap-2">
                {user.primary_macros.map((m) => (
                  <span key={m} className="text-xs px-2.5 py-1 rounded-full bg-accent/10 text-accent font-medium">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Notificações */}
        <Card>
          <div className="flex items-center gap-4 mb-6">
            <Bell size={24} className="text-accent" />
            <h2 className="text-xl font-bold text-foreground">Notificações</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-lg">
              <div>
                <p className="font-medium text-foreground">Notificações no Sistema</p>
                <p className="text-sm text-muted-foreground mt-1">Alertas sobre novos registros e comentários</p>
              </div>
              <Switch checked={notifications} onCheckedChange={setNotifications} />
            </div>
            <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-lg">
              <div>
                <p className="font-medium text-foreground">Atualizações por E-mail</p>
                <p className="text-sm text-muted-foreground mt-1">Resumos semanais de atividades</p>
              </div>
              <Switch checked={emailUpdates} onCheckedChange={setEmailUpdates} />
            </div>
          </div>
        </Card>

        {/* Segurança */}
        <Card>
          <div className="flex items-center gap-4 mb-6">
            <Lock size={24} className="text-accent" />
            <h2 className="text-xl font-bold text-foreground">Segurança</h2>
          </div>
          <div className="space-y-3">
            <Button variant="outline" className="w-full justify-start">Alterar Senha</Button>
            <Button variant="outline" className="w-full justify-start">Gerenciar Sessões Ativas</Button>
            <Button variant="outline" className="w-full justify-start">Ativar Autenticação de Dois Fatores</Button>
          </div>
        </Card>

        {/* Zona de Risco */}
        <Card className="border-red-200 bg-red-50">
          <div className="flex items-center gap-4 mb-6">
            <LogOut size={24} className="text-red-600" />
            <h2 className="text-xl font-bold text-red-900">Zona de Risco</h2>
          </div>
          <p className="text-sm text-red-800 mb-4">Estas ações são irreversíveis. Tenha cuidado ao prosseguir.</p>
          <div className="space-y-3">
            <Button onClick={handleLogout} className="w-full bg-red-600 text-white hover:bg-red-700">
              Fazer Logout
            </Button>
            <Button variant="outline" className="w-full border-red-300 text-red-600 hover:bg-red-50">
              Desativar Conta
            </Button>
          </div>
        </Card>
      </div>

      <p className="mt-6 text-xs text-muted-foreground italic">Dados simulados. Integração futura com Supabase.</p>
    </DashboardLayout>
  );
}
