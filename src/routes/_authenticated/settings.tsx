import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useProfile } from "@/hooks/use-profile";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/components/theme-provider";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sun, Moon, Monitor, LogOut } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — AI Engineer Tracker" }] }),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { theme, setTheme } = useTheme();
  const qc = useQueryClient();
  const nav = useNavigate();

  const [f, setF] = useState({ full_name: "", bio: "", current_level: "Beginner", upcoming_goal: "", learning_path: "AI Engineer Roadmap", notifications_enabled: true });

  useEffect(() => {
    if (profile) setF({
      full_name: profile.full_name ?? "", bio: profile.bio ?? "",
      current_level: profile.current_level ?? "Beginner",
      upcoming_goal: profile.upcoming_goal ?? "",
      learning_path: profile.learning_path ?? "AI Engineer Roadmap",
      notifications_enabled: profile.notifications_enabled ?? true,
    });
  }, [profile]);

  const save = async () => {
    const { error } = await supabase.from("profiles").update(f).eq("id", user!.id);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    qc.invalidateQueries({ queryKey: ["profile"] });
  };

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/auth", replace: true });
  };

  return (
    <PageShell>
      <PageHeader title="Settings" description="Personalize your tracker." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6 space-y-3">
          <h3 className="font-semibold">Profile</h3>
          <div><Label>Full name</Label><Input value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /></div>
          <div><Label>Email</Label><Input value={user?.email ?? ""} disabled /></div>
          <div><Label>Bio</Label><Textarea rows={3} value={f.bio} onChange={e => setF({ ...f, bio: e.target.value })} /></div>
          <div><Label>Current AI Level</Label><Input value={f.current_level} onChange={e => setF({ ...f, current_level: e.target.value })} placeholder="Beginner / Intermediate / Advanced" /></div>
          <div><Label>Upcoming Goal</Label><Input value={f.upcoming_goal} onChange={e => setF({ ...f, upcoming_goal: e.target.value })} placeholder="Ship first LangGraph agent" /></div>
          <div><Label>Learning Path</Label><Input value={f.learning_path} onChange={e => setF({ ...f, learning_path: e.target.value })} /></div>
          <Button onClick={save} className="bg-gradient-primary shadow-glow">Save profile</Button>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-semibold">Appearance</h3>
          <div>
            <Label>Theme</Label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { v: "light", label: "Light", icon: Sun },
                { v: "dark", label: "Dark", icon: Moon },
                { v: "system", label: "System", icon: Monitor },
              ].map(o => (
                <button key={o.v} onClick={() => setTheme(o.v as any)} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm transition ${theme === o.v ? "border-primary bg-primary/10" : "border-border hover:bg-accent"}`}>
                  <o.icon className="h-4 w-4" /> {o.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between border-t pt-4">
            <div><div className="font-medium">Notifications</div><div className="text-xs text-muted-foreground">Reminders and progress alerts</div></div>
            <Switch checked={f.notifications_enabled} onCheckedChange={v => setF({ ...f, notifications_enabled: v })} />
          </div>
          <div className="border-t pt-4">
            <div className="font-medium">Account</div>
            <p className="mt-1 text-xs text-muted-foreground">Sign out of AI Engineer Tracker.</p>
            <Button variant="outline" className="mt-3" onClick={signOut}><LogOut className="mr-1 h-4 w-4" /> Sign out</Button>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
