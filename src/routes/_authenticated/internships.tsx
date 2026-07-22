import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Briefcase } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const STATUS = ["applied", "screening", "interview", "offer", "rejected", "accepted"];

export const Route = createFileRoute("/_authenticated/internships")({
  head: () => ({ meta: [{ title: "Internships — AI Engineer Tracker" }] }),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["internships", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("internships").select("*").eq("user_id", user!.id).order("applied_date", { ascending: false })).data ?? [],
  });
  const del = useMutation({ mutationFn: async (id: string) => { await supabase.from("internships").delete().eq("id", id); }, onSuccess: () => qc.invalidateQueries({ queryKey: ["internships"] }) });

  return (
    <PageShell>
      <PageHeader title="Internship Tracker" description="Every application is a data point." actions={<Add />} />
      {data.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">Track your first internship application.</Card>
      ) : (
        <div className="space-y-2">
          {data.map((i: any) => (
            <Card key={i.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground"><Briefcase className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{i.company}</span><span className="text-sm text-muted-foreground">· {i.role}</span></div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-accent px-2 py-0.5 capitalize">{i.status}</span>
                  {i.applied_date && <span>Applied {i.applied_date}</span>}
                  {i.interview_round && <span>· {i.interview_round}</span>}
                  {i.resume_version && <span>· {i.resume_version}</span>}
                </div>
              </div>
              {i.result && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{i.result}</span>}
              <Button variant="ghost" size="icon" onClick={() => del.mutate(i.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </Card>
          ))}
        </div>
      )}
    </PageShell>
  );
}

function Add() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<any>({ company: "", role: "", applied_date: "", interview_round: "", resume_version: "", status: "applied", result: "", notes: "" });
  const save = async () => {
    if (!f.company.trim() || !f.role.trim()) return;
    const { error } = await supabase.from("internships").insert({ ...f, user_id: user!.id, applied_date: f.applied_date || null });
    if (error) return toast.error(error.message);
    toast.success("Added"); qc.invalidateQueries({ queryKey: ["internships"] }); setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-gradient-primary shadow-glow"><Plus className="mr-1 h-4 w-4" /> Add application</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New application</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Company</Label><Input value={f.company} onChange={e => setF({ ...f, company: e.target.value })} /></div>
            <div><Label>Role</Label><Input value={f.role} onChange={e => setF({ ...f, role: e.target.value })} /></div>
            <div><Label>Applied Date</Label><Input type="date" value={f.applied_date} onChange={e => setF({ ...f, applied_date: e.target.value })} /></div>
            <div><Label>Status</Label><Select value={f.status} onValueChange={v => setF({ ...f, status: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STATUS.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Interview Round</Label><Input value={f.interview_round} onChange={e => setF({ ...f, interview_round: e.target.value })} placeholder="Technical 1" /></div>
            <div><Label>Resume Version</Label><Input value={f.resume_version} onChange={e => setF({ ...f, resume_version: e.target.value })} placeholder="v3.pdf" /></div>
          </div>
          <div><Label>Result</Label><Input value={f.result} onChange={e => setF({ ...f, result: e.target.value })} /></div>
          <div><Label>Notes</Label><Textarea rows={3} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></div>
          <Button onClick={save} className="w-full bg-gradient-primary">Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
