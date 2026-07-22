import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Calendar as Cal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const CATEGORIES = ["study", "projects", "coding", "reading", "revision", "hackathons", "internships"];
const PRIORITIES = ["low", "medium", "high"];

export const Route = createFileRoute("/_authenticated/missions")({
  head: () => ({ meta: [{ title: "Daily Missions — AI Engineer Tracker" }] }),
  component: MissionsPage,
});

function MissionsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");

  const { data: missions = [] } = useQuery({
    queryKey: ["missions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("missions").select("*").eq("user_id", user!.id).order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const toggle = useMutation({
    mutationFn: async (m: any) => {
      const { error } = await supabase.from("missions").update({ completed: !m.completed, completed_at: !m.completed ? new Date().toISOString() : null }).eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["missions"] }),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { await supabase.from("missions").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["missions"] }),
  });

  const filtered = missions.filter((m: any) => filter === "all" ? true : filter === "active" ? !m.completed : filter === "done" ? m.completed : m.category === filter);

  return (
    <PageShell>
      <PageHeader title="Daily Missions" description="Small consistent actions compound into mastery." actions={<AddMission />} />
      <Tabs value={filter} onValueChange={setFilter} className="mb-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="done">Done</TabsTrigger>
          {CATEGORIES.map(c => <TabsTrigger key={c} value={c} className="capitalize">{c}</TabsTrigger>)}
        </TabsList>
      </Tabs>
      <div className="space-y-2">
        {filtered.length === 0 && <Card className="p-10 text-center text-sm text-muted-foreground">No missions yet — add one above.</Card>}
        {filtered.map((m: any) => (
          <Card key={m.id} className="flex items-center gap-3 p-4">
            <Checkbox checked={m.completed} onCheckedChange={() => toggle.mutate(m)} />
            <div className="min-w-0 flex-1">
              <div className={`font-medium ${m.completed ? "text-muted-foreground line-through" : ""}`}>{m.title}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full bg-accent px-2 py-0.5 capitalize">{m.category}</span>
                <span className={`rounded-full px-2 py-0.5 ${m.priority === "high" ? "bg-destructive/20 text-destructive" : m.priority === "medium" ? "bg-warning/20 text-warning-foreground" : "bg-muted"}`}>{m.priority}</span>
                {m.deadline && <span className="inline-flex items-center gap-1"><Cal className="h-3 w-3" />{m.deadline}</span>}
                {m.recurring && m.recurring !== "none" && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">↻ {m.recurring}</span>}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => del.mutate(m.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}

function AddMission() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("study");
  const [priority, setPriority] = useState("medium");
  const [deadline, setDeadline] = useState("");
  const [recurring, setRecurring] = useState("none");

  const save = async () => {
    if (!title.trim()) return;
    const { error } = await supabase.from("missions").insert({ user_id: user!.id, title, description, category, priority, deadline: deadline || null, recurring });
    if (error) return toast.error(error.message);
    toast.success("Mission added");
    qc.invalidateQueries({ queryKey: ["missions"] });
    setOpen(false);
    setTitle(""); setDescription(""); setDeadline("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-gradient-primary shadow-glow"><Plus className="mr-1 h-4 w-4" /> Add mission</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>New mission</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label>Title</Label><Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Study transformers 1h" /></div>
          <div className="space-y-1"><Label>Description</Label><Textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Deadline</Label><Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></div>
            <div className="space-y-1">
              <Label>Recurring</Label>
              <Select value={recurring} onValueChange={setRecurring}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={save} className="w-full bg-gradient-primary">Add mission</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
