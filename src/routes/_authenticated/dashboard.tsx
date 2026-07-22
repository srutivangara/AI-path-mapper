import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useProfile } from "@/hooks/use-profile";
import { PageShell, PageHeader, StatCard } from "@/components/page-shell";
import { ROADMAP, TOTAL_TOPICS } from "@/lib/roadmap-data";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Zap, Clock, TrendingUp, Rocket, Target, Map, ListTodo, FolderKanban, Award, Sparkles } from "lucide-react";
import { format, subDays, startOfWeek } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — AI Engineer Tracker" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const { data: profile } = useProfile();

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
      const [roadmap, missions, projects, leetcode, hours] = await Promise.all([
        supabase.from("roadmap_progress").select("status,section").eq("user_id", uid),
        supabase.from("missions").select("id,completed,deadline,title").eq("user_id", uid).order("created_at", { ascending: false }).limit(5),
        supabase.from("projects").select("id,status").eq("user_id", uid),
        supabase.from("leetcode_entries").select("id,difficulty").eq("user_id", uid),
        supabase.from("study_sessions").select("hours").eq("user_id", uid).gte("session_date", weekStart),
      ]);
      const completed = (roadmap.data ?? []).filter(r => r.status === "completed").length;
      const overall = TOTAL_TOPICS ? Math.round((completed / TOTAL_TOPICS) * 100) : 0;
      const weeklyHours = (hours.data ?? []).reduce((a, r: any) => a + Number(r.hours || 0), 0);
      return {
        overall,
        completedTopics: completed,
        activeMissions: (missions.data ?? []).filter(m => !m.completed).length,
        recentMissions: missions.data ?? [],
        projectsCount: (projects.data ?? []).length,
        activeProjects: (projects.data ?? []).filter(p => p.status === "in_progress").length,
        leetcodeCount: (leetcode.data ?? []).length,
        weeklyHours,
      };
    },
  });

  const initials = (profile?.full_name || user?.email || "?").slice(0, 2).toUpperCase();

  return (
    <PageShell>
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-hero p-6 text-primary-foreground shadow-elegant md:p-10">
        <div className="absolute inset-0 bg-mesh opacity-40" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-lg font-semibold backdrop-blur">{initials}</div>
            <div>
              <div className="text-xs uppercase tracking-wide opacity-80">Welcome back</div>
              <div className="text-2xl font-semibold">{profile?.full_name || "AI Engineer"}</div>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-sm opacity-90 md:text-base">
            {profile?.upcoming_goal ? `Next up: ${profile.upcoming_goal}` : "Set your next goal in Settings — every day compounds."}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/roadmap"><Button variant="secondary" size="sm">Continue roadmap</Button></Link>
            <Link to="/missions"><Button variant="secondary" size="sm">Today's missions</Button></Link>
            <Link to="/projects"><Button variant="secondary" size="sm">New project</Button></Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Overall Progress" value={`${stats?.overall ?? 0}%`} hint={`${stats?.completedTopics ?? 0} of ${TOTAL_TOPICS} topics`} icon={TrendingUp} />
        <StatCard label="Current Level" value={profile?.current_level || "Beginner"} hint={`${profile?.xp ?? 0} XP`} icon={Sparkles} />
        <StatCard label="Study Streak" value={`${profile?.streak_days ?? 0}d`} hint="Keep it going" icon={Flame} accent="bg-gradient-to-br from-orange-500 to-red-500" />
        <StatCard label="Weekly Hours" value={`${(stats?.weeklyHours ?? 0).toFixed(1)}h`} hint="This week" icon={Clock} />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Roadmap progress</h2>
            <Link to="/roadmap" className="text-xs text-primary hover:underline">View all →</Link>
          </div>
          <div className="mt-4 space-y-4">
            {ROADMAP.map(sec => <SectionRow key={sec.key} section={sec} />)}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-6">
            <h2 className="text-lg font-semibold">Quick actions</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <QuickAction to="/roadmap" icon={Map} label="Roadmap" />
              <QuickAction to="/missions" icon={ListTodo} label="Missions" />
              <QuickAction to="/projects" icon={FolderKanban} label="Projects" />
              <QuickAction to="/leetcode" icon={Target} label="LeetCode" />
              <QuickAction to="/badges" icon={Award} label="Badges" />
              <QuickAction to="/analytics" icon={Zap} label="Analytics" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent missions</h2>
              <Link to="/missions" className="text-xs text-primary hover:underline">All →</Link>
            </div>
            <div className="mt-3 space-y-2">
              {(stats?.recentMissions ?? []).length === 0 && <div className="text-sm text-muted-foreground">No missions yet.</div>}
              {(stats?.recentMissions ?? []).map((m: any) => (
                <div key={m.id} className="flex items-center gap-2 text-sm">
                  <span className={`h-2 w-2 rounded-full ${m.completed ? "bg-success" : "bg-primary"}`} />
                  <span className={m.completed ? "text-muted-foreground line-through" : ""}>{m.title}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}

function SectionRow({ section }: { section: (typeof ROADMAP)[number] }) {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["section-progress", section.key, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("roadmap_progress").select("status").eq("user_id", user!.id).eq("section", section.key);
      return data ?? [];
    },
  });
  const total = section.topics.length;
  const done = (data ?? []).filter((d: any) => d.status === "completed").length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{section.name}</span>
        <span className="text-muted-foreground">{done}/{total}</span>
      </div>
      <Progress value={pct} className="mt-2 h-2" />
    </div>
  );
}

function QuickAction({ to, icon: Icon, label }: { to: any; icon: any; label: string }) {
  return (
    <Link to={to} className="group flex flex-col items-center gap-2 rounded-xl border border-border p-3 transition hover:border-primary/50 hover:bg-accent">
      <Icon className="h-5 w-5 text-primary transition group-hover:scale-110" />
      <span className="text-xs font-medium">{label}</span>
    </Link>
  );
}
