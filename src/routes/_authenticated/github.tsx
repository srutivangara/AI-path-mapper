import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader, StatCard } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Github, Star, GitCommit, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { format, subDays, eachDayOfInterval } from "date-fns";

export const Route = createFileRoute("/_authenticated/github")({
  head: () => ({ meta: [{ title: "GitHub Tracker — AI Engineer Tracker" }] }),
  component: GithubPage,
});

function GithubPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: repos = [] } = useQuery({
    queryKey: ["gh-repos", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("github_entries").select("*").eq("user_id", user!.id).order("updated_at", { ascending: false })).data ?? [],
  });
  const { data: contribs = [] } = useQuery({
    queryKey: ["gh-contribs", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("github_contributions").select("*").eq("user_id", user!.id)).data ?? [],
  });

  const totalStars = repos.reduce((a: number, r: any) => a + (r.stars || 0), 0);
  const totalCommits = repos.reduce((a: number, r: any) => a + (r.commits || 0), 0);

  const contribMap: Record<string, number> = {};
  contribs.forEach((c: any) => { contribMap[c.contribution_date] = c.count; });
  const days = eachDayOfInterval({ start: subDays(new Date(), 119), end: new Date() }).map(d => ({
    date: format(d, "yyyy-MM-dd"),
    count: contribMap[format(d, "yyyy-MM-dd")] ?? 0,
  }));

  const logToday = async () => {
    const today = format(new Date(), "yyyy-MM-dd");
    const existing = contribMap[today] ?? 0;
    await supabase.from("github_contributions").upsert({ user_id: user!.id, contribution_date: today, count: existing + 1 });
    qc.invalidateQueries({ queryKey: ["gh-contribs"] });
    toast.success("+1 contribution");
  };

  const del = useMutation({
    mutationFn: async (id: string) => { await supabase.from("github_entries").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["gh-repos"] }),
  });

  return (
    <PageShell>
      <PageHeader title="GitHub Tracker" description="Track your public work and commit cadence." actions={
        <div className="flex gap-2">
          <Button variant="outline" onClick={logToday}><GitCommit className="mr-1 h-4 w-4" /> Log contribution</Button>
          <AddRepo />
        </div>
      } />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Repositories" value={repos.length} icon={Github} />
        <StatCard label="Total Stars" value={totalStars} icon={Star} accent="bg-gradient-to-br from-amber-500 to-orange-500" />
        <StatCard label="Total Commits" value={totalCommits} icon={GitCommit} />
      </div>

      <Card className="mt-6 p-6">
        <h3 className="mb-3 text-lg font-semibold">Contribution graph (120 days)</h3>
        <div className="grid grid-cols-[repeat(17,minmax(0,1fr))] gap-1">
          {days.map(d => {
            const level = d.count === 0 ? 0 : d.count < 2 ? 1 : d.count < 4 ? 2 : d.count < 7 ? 3 : 4;
            const bg = ["bg-muted", "bg-primary/25", "bg-primary/50", "bg-primary/75", "bg-primary"][level];
            return <div key={d.date} title={`${d.date}: ${d.count}`} className={`h-3.5 w-3.5 rounded-sm ${bg}`} />;
          })}
        </div>
      </Card>

      <div className="mt-6">
        <h3 className="mb-3 text-lg font-semibold">Repositories</h3>
        {repos.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">Add your first repo.</Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {repos.map((r: any) => (
              <Card key={r.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <a href={r.repo_url ?? "#"} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-primary">{r.repo_name}</a>
                    {r.description && <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>}
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" /> {r.stars}</span>
                      <span className="inline-flex items-center gap-1"><GitCommit className="h-3 w-3" /> {r.commits}</span>
                      {r.language && <span className="rounded bg-accent px-1.5 py-0.5">{r.language}</span>}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => del.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}

function AddRepo() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ repo_name: "", repo_url: "", description: "", stars: 0, commits: 0, language: "" });
  const save = async () => {
    if (!f.repo_name.trim()) return;
    const { error } = await supabase.from("github_entries").insert({ ...f, user_id: user!.id, stars: Number(f.stars), commits: Number(f.commits) });
    if (error) return toast.error(error.message);
    toast.success("Repo added"); qc.invalidateQueries({ queryKey: ["gh-repos"] }); setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-gradient-primary shadow-glow"><Plus className="mr-1 h-4 w-4" /> Add repo</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add repository</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Repo name</Label><Input value={f.repo_name} onChange={e => setF({ ...f, repo_name: e.target.value })} /></div>
          <div><Label>URL</Label><Input value={f.repo_url} onChange={e => setF({ ...f, repo_url: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea rows={2} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-2">
            <div><Label>Stars</Label><Input type="number" value={f.stars} onChange={e => setF({ ...f, stars: Number(e.target.value) })} /></div>
            <div><Label>Commits</Label><Input type="number" value={f.commits} onChange={e => setF({ ...f, commits: Number(e.target.value) })} /></div>
            <div><Label>Language</Label><Input value={f.language} onChange={e => setF({ ...f, language: e.target.value })} /></div>
          </div>
          <Button onClick={save} className="w-full bg-gradient-primary">Add</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
