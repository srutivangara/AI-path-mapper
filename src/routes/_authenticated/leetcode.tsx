import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader, StatCard } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Target, Flame, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { format, subDays, startOfWeek, differenceInCalendarDays } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/leetcode")({
  head: () => ({ meta: [{ title: "LeetCode Tracker — AI Engineer Tracker" }] }),
  component: LeetPage,
});

function LeetPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: entries = [] } = useQuery({
    queryKey: ["leetcode", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("leetcode_entries").select("*").eq("user_id", user!.id).order("solved_at", { ascending: false })).data ?? [],
  });
  const { data: settings } = useQuery({
    queryKey: ["leetcode-settings", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("leetcode_settings").select("*").eq("user_id", user!.id).maybeSingle();
      return data ?? { daily_goal: 1 };
    },
  });

  const total = entries.length;
  const easy = entries.filter((e: any) => e.difficulty === "Easy").length;
  const medium = entries.filter((e: any) => e.difficulty === "Medium").length;
  const hard = entries.filter((e: any) => e.difficulty === "Hard").length;

  // streak
  const dates = new Set(entries.map((e: any) => e.solved_at));
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = format(subDays(new Date(), i), "yyyy-MM-dd");
    if (dates.has(d)) streak++;
    else if (i > 0) break;
  }

  // weekly chart
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekly = Array.from({ length: 7 }, (_, i) => {
    const d = format(subDays(new Date(), 6 - i), "yyyy-MM-dd");
    return { day: format(subDays(new Date(), 6 - i), "EEE"), count: entries.filter((e: any) => e.solved_at === d).length };
  });

  const del = useMutation({
    mutationFn: async (id: string) => { await supabase.from("leetcode_entries").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["leetcode"] }),
  });

  const setGoal = async (v: number) => {
    await supabase.from("leetcode_settings").upsert({ user_id: user!.id, daily_goal: v });
    qc.invalidateQueries({ queryKey: ["leetcode-settings"] });
  };

  return (
    <PageShell>
      <PageHeader title="LeetCode Tracker" description="Consistency beats intensity." actions={<AddProblem />} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Solved" value={total} icon={Target} />
        <StatCard label="Easy" value={easy} accent="bg-gradient-to-br from-emerald-500 to-teal-500" icon={Target} />
        <StatCard label="Medium" value={medium} accent="bg-gradient-to-br from-amber-500 to-orange-500" icon={Target} />
        <StatCard label="Hard" value={hard} accent="bg-gradient-to-br from-rose-500 to-red-500" icon={Target} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold">Weekly progress</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="day" stroke="currentColor" fontSize={12} />
                <YAxis stroke="currentColor" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Bar dataKey="count" fill="oklch(0.62 0.22 280)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-2 text-lg font-semibold"><Flame className="h-5 w-5 text-orange-500" /> Streak</div>
          <div className="mt-3 text-5xl font-bold text-gradient">{streak}</div>
          <div className="text-sm text-muted-foreground">days in a row</div>
          <div className="mt-6">
            <Label>Daily goal</Label>
            <Input type="number" min={1} value={settings?.daily_goal ?? 1} onChange={e => setGoal(Math.max(1, Number(e.target.value)))} />
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <h3 className="mb-3 text-lg font-semibold">Recent problems</h3>
        <div className="space-y-2">
          {entries.length === 0 && <Card className="p-8 text-center text-sm text-muted-foreground">Log your first problem above.</Card>}
          {entries.slice(0, 30).map((e: any) => (
            <Card key={e.id} className="flex items-center gap-3 p-3">
              <span className={`rounded-full px-2 py-0.5 text-xs ${e.difficulty === "Easy" ? "bg-success/20 text-success" : e.difficulty === "Medium" ? "bg-warning/20 text-warning-foreground" : "bg-destructive/20 text-destructive"}`}>{e.difficulty}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{e.problem_title}</div>
                <div className="text-xs text-muted-foreground">{e.solved_at}</div>
              </div>
              {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">Open</a>}
              <Button variant="ghost" size="icon" onClick={() => del.mutate(e.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </Card>
          ))}
        </div>
      </div>
    </PageShell>
  );
}

function AddProblem() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState("Easy");
  const [url, setUrl] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const save = async () => {
    if (!title.trim()) return;
    const { error } = await supabase.from("leetcode_entries").insert({ user_id: user!.id, problem_title: title, difficulty, url: url || null, solved_at: date });
    if (error) return toast.error(error.message);
    toast.success("Logged!");
    qc.invalidateQueries({ queryKey: ["leetcode"] });
    setOpen(false); setTitle(""); setUrl("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-gradient-primary shadow-glow"><Plus className="mr-1 h-4 w-4" /> Log problem</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log a problem</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Title</Label><Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Two Sum" /></div>
          <div><Label>Difficulty</Label><Select value={difficulty} onValueChange={setDifficulty}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Easy">Easy</SelectItem><SelectItem value="Medium">Medium</SelectItem><SelectItem value="Hard">Hard</SelectItem></SelectContent></Select></div>
          <div><Label>URL</Label><Input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://leetcode.com/problems/..." /></div>
          <div><Label>Date</Label><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
          <Button onClick={save} className="w-full bg-gradient-primary">Log</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
