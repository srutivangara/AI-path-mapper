import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus, Github, ExternalLink, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const CATEGORIES = ["Machine Learning", "Deep Learning", "Computer Vision", "NLP", "GenAI", "Web Development"];
const STATUS = ["planned", "in_progress", "completed"];
const DIFFICULTY = ["easy", "medium", "hard"];

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({ meta: [{ title: "Projects — AI Engineer Tracker" }] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: projects = [] } = useQuery({
    queryKey: ["projects", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("projects").select("*").eq("user_id", user!.id).order("created_at", { ascending: false })).data ?? [],
  });
  const del = useMutation({
    mutationFn: async (id: string) => { await supabase.from("projects").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });

  return (
    <PageShell>
      <PageHeader title="Project Tracker" description="Every AI Engineer is measured by shipped work." actions={<AddProject />} />
      {projects.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">No projects yet — add your first AI project.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p: any) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-lg font-semibold">{p.name}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-accent px-2 py-0.5">{p.category}</span>
                    <span className={`rounded-full px-2 py-0.5 ${p.status === "completed" ? "bg-success/20 text-success" : p.status === "in_progress" ? "bg-warning/20 text-warning-foreground" : "bg-muted"}`}>{p.status}</span>
                    <span className={`rounded-full px-2 py-0.5 ${p.difficulty === "hard" ? "bg-destructive/20 text-destructive" : p.difficulty === "medium" ? "bg-warning/20 text-warning-foreground" : "bg-success/20 text-success"}`}>{p.difficulty}</span>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => del.mutate(p.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
              {p.description && <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{p.description}</p>}
              {p.tech_stack?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {p.tech_stack.map((t: string) => <span key={t} className="rounded bg-secondary px-1.5 py-0.5 text-xs">{t}</span>)}
                </div>
              )}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground"><span>Progress</span><span>{p.progress}%</span></div>
                <Progress value={p.progress} className="mt-1 h-1.5" />
              </div>
              <div className="mt-4 flex gap-2">
                {p.github_url && <a href={p.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-accent"><Github className="h-3 w-3" /> Code</a>}
                {p.demo_url && <a href={p.demo_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-accent"><ExternalLink className="h-3 w-3" /> Demo</a>}
                {p.deadline && <span className="text-xs text-muted-foreground">Due {p.deadline}</span>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}

function AddProject() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<any>({ name: "", description: "", category: "Machine Learning", difficulty: "medium", status: "planned", progress: 0, tech: "", github_url: "", demo_url: "", start_date: "", deadline: "", notes: "" });

  const save = async () => {
    if (!f.name.trim()) return;
    const { error } = await supabase.from("projects").insert({
      user_id: user!.id, name: f.name, description: f.description, category: f.category, difficulty: f.difficulty,
      status: f.status, progress: Number(f.progress), github_url: f.github_url || null, demo_url: f.demo_url || null,
      start_date: f.start_date || null, deadline: f.deadline || null, notes: f.notes,
      tech_stack: f.tech.split(",").map((s: string) => s.trim()).filter(Boolean),
    });
    if (error) return toast.error(error.message);
    toast.success("Project added");
    qc.invalidateQueries({ queryKey: ["projects"] });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-gradient-primary shadow-glow"><Plus className="mr-1 h-4 w-4" /> New project</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New project</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea rows={3} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Category</Label><Select value={f.category} onValueChange={v => setF({ ...f, category: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Difficulty</Label><Select value={f.difficulty} onValueChange={v => setF({ ...f, difficulty: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{DIFFICULTY.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Status</Label><Select value={f.status} onValueChange={v => setF({ ...f, status: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STATUS.map(c => <SelectItem key={c} value={c} className="capitalize">{c.replace("_", " ")}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Progress %</Label><Input type="number" min={0} max={100} value={f.progress} onChange={e => setF({ ...f, progress: e.target.value })} /></div>
            <div><Label>Start</Label><Input type="date" value={f.start_date} onChange={e => setF({ ...f, start_date: e.target.value })} /></div>
            <div><Label>Deadline</Label><Input type="date" value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} /></div>
          </div>
          <div><Label>Tech stack (comma separated)</Label><Input value={f.tech} onChange={e => setF({ ...f, tech: e.target.value })} placeholder="PyTorch, FastAPI, Docker" /></div>
          <div><Label>GitHub URL</Label><Input value={f.github_url} onChange={e => setF({ ...f, github_url: e.target.value })} /></div>
          <div><Label>Demo URL</Label><Input value={f.demo_url} onChange={e => setF({ ...f, demo_url: e.target.value })} /></div>
          <div><Label>Notes</Label><Textarea rows={2} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></div>
          <Button onClick={save} className="w-full bg-gradient-primary">Create project</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
