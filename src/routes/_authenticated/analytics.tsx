import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { ROADMAP } from "@/lib/roadmap-data";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { format, subDays, eachDayOfInterval } from "date-fns";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics — AI Engineer Tracker" }] }),
  component: Page,
});

const COLORS = ["oklch(0.62 0.22 280)", "oklch(0.72 0.18 310)", "oklch(0.68 0.16 200)", "oklch(0.72 0.16 155)", "oklch(0.78 0.16 60)"];

function Page() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["analytics", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const [sessions, roadmap, projects, gh, leet] = await Promise.all([
        supabase.from("study_sessions").select("*").eq("user_id", uid),
        supabase.from("roadmap_progress").select("*").eq("user_id", uid),
        supabase.from("projects").select("category,status").eq("user_id", uid),
        supabase.from("github_contributions").select("*").eq("user_id", uid),
        supabase.from("leetcode_entries").select("solved_at,difficulty").eq("user_id", uid),
      ]);
      return { sessions: sessions.data ?? [], roadmap: roadmap.data ?? [], projects: projects.data ?? [], gh: gh.data ?? [], leet: leet.data ?? [] };
    },
  });

  const last30 = eachDayOfInterval({ start: subDays(new Date(), 29), end: new Date() });
  const hoursByDay = last30.map(d => {
    const key = format(d, "yyyy-MM-dd");
    const h = (data?.sessions ?? []).filter((s: any) => s.session_date === key).reduce((a: number, s: any) => a + Number(s.hours || 0), 0);
    return { day: format(d, "MMM d"), hours: h };
  });
  const leetByDay = last30.map(d => {
    const key = format(d, "yyyy-MM-dd");
    return { day: format(d, "MMM d"), solved: (data?.leet ?? []).filter((s: any) => s.solved_at === key).length };
  });

  const skillCompletion = ROADMAP.map(s => {
    const total = s.topics.length;
    const done = (data?.roadmap ?? []).filter((r: any) => r.section === s.key && r.status === "completed").length;
    return { name: s.name, pct: total ? Math.round((done / total) * 100) : 0 };
  });

  const projectsByCat: Record<string, number> = {};
  (data?.projects ?? []).forEach((p: any) => { projectsByCat[p.category] = (projectsByCat[p.category] || 0) + 1; });
  const pieData = Object.entries(projectsByCat).map(([name, value]) => ({ name, value }));

  return (
    <PageShell>
      <PageHeader title="Analytics" description="Your learning story, visualized." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="font-semibold">Study hours (last 30 days)</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <LineChart data={hoursByDay}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="day" fontSize={11} stroke="currentColor" />
                <YAxis fontSize={11} stroke="currentColor" />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Line type="monotone" dataKey="hours" stroke="oklch(0.62 0.22 280)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold">LeetCode solved (last 30 days)</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <BarChart data={leetByDay}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="day" fontSize={11} stroke="currentColor" />
                <YAxis fontSize={11} stroke="currentColor" allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="solved" fill="oklch(0.72 0.18 310)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h3 className="font-semibold">Skill completion</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <BarChart data={skillCompletion} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" domain={[0, 100]} fontSize={11} stroke="currentColor" />
                <YAxis type="category" dataKey="name" width={140} fontSize={11} stroke="currentColor" />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="pct" fill="oklch(0.62 0.22 280)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h3 className="font-semibold">Projects by category</h3>
          {pieData.length === 0 ? (
            <div className="mt-6 text-sm text-muted-foreground">No projects yet.</div>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} innerRadius={50} label>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
