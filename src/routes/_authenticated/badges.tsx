import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { BADGES, ROADMAP } from "@/lib/roadmap-data";
import { Rocket, Flame, Trophy, Target, Sparkles, Github, Brain, Network, Wand2, Lock } from "lucide-react";

const ICONS: Record<string, any> = { Rocket, Flame, Trophy, Target, Sparkles, Github, Brain, Network, Wand2 };

export const Route = createFileRoute("/_authenticated/badges")({
  head: () => ({ meta: [{ title: "Badges — AI Engineer Tracker" }] }),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  const { data: stats } = useQuery({
    queryKey: ["badge-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const [projects, leetcode, gh, roadmap, profile] = await Promise.all([
        supabase.from("projects").select("id,category").eq("user_id", uid),
        supabase.from("leetcode_entries").select("id").eq("user_id", uid),
        supabase.from("github_entries").select("id").eq("user_id", uid),
        supabase.from("roadmap_progress").select("section,status").eq("user_id", uid),
        supabase.from("profiles").select("streak_days").eq("id", uid).maybeSingle(),
      ]);
      const roadData = roadmap.data ?? [];
      const doneIn = (key: string) => roadData.filter((r: any) => r.section === key && r.status === "completed").length;
      return {
        projects: (projects.data ?? []).length,
        aiProjects: (projects.data ?? []).filter((p: any) => ["Machine Learning", "Deep Learning", "Computer Vision", "NLP", "GenAI"].includes(p.category)).length,
        leetcode: (leetcode.data ?? []).length,
        githubRepos: (gh.data ?? []).length,
        streak: profile.data?.streak_days ?? 0,
        mlCompleted: doneIn("machine-learning"),
        dlCompleted: doneIn("deep-learning"),
        genaiCompleted: doneIn("generative-ai"),
      };
    },
  });

  const s = stats ?? { projects: 0, aiProjects: 0, leetcode: 0, githubRepos: 0, streak: 0, mlCompleted: 0, dlCompleted: 0, genaiCompleted: 0 };

  return (
    <PageShell>
      <PageHeader title="Badges" description="Earn achievements as you progress." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BADGES.map(b => {
          const earned = b.check(s);
          const Icon = ICONS[b.icon] ?? Trophy;
          return (
            <Card key={b.key} className={`relative overflow-hidden p-6 ${earned ? "" : "opacity-60"}`}>
              {earned && <div className="absolute inset-0 bg-gradient-primary opacity-10" />}
              <div className="relative flex items-start gap-4">
                <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${earned ? "bg-gradient-primary shadow-glow" : "bg-muted"} text-primary-foreground`}>
                  {earned ? <Icon className="h-7 w-7" /> : <Lock className="h-6 w-6" />}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold">{b.name}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{b.description}</div>
                  {earned && <div className="mt-2 inline-flex rounded-full bg-success/20 px-2 py-0.5 text-xs text-success">Earned</div>}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </PageShell>
  );
}
