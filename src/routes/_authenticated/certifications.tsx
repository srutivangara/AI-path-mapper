import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Award, Trash2, ExternalLink } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/certifications")({
  head: () => ({ meta: [{ title: "Certifications — AI Engineer Tracker" }] }),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["certs", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("certifications").select("*").eq("user_id", user!.id).order("issue_date", { ascending: false })).data ?? [],
  });
  const del = useMutation({ mutationFn: async (id: string) => { await supabase.from("certifications").delete().eq("id", id); }, onSuccess: () => qc.invalidateQueries({ queryKey: ["certs"] }) });

  return (
    <PageShell>
      <PageHeader title="Certifications" description="Proof of your continuous learning." actions={<Add />} />
      {data.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">Add your first certification.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((c: any) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow"><Award className="h-5 w-5" /></div>
                <Button variant="ghost" size="icon" onClick={() => del.mutate(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
              <div className="mt-3 font-semibold">{c.name}</div>
              <div className="text-sm text-muted-foreground">{c.platform}</div>
              <div className="mt-2 text-xs text-muted-foreground">{c.issue_date}</div>
              {c.credential_url && <a href={c.credential_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"><ExternalLink className="h-3 w-3" /> Verify</a>}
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
  const [f, setF] = useState({ name: "", platform: "", issue_date: "", credential_url: "" });
  const save = async () => {
    if (!f.name.trim()) return;
    const { error } = await supabase.from("certifications").insert({ ...f, user_id: user!.id, issue_date: f.issue_date || null, credential_url: f.credential_url || null });
    if (error) return toast.error(error.message);
    toast.success("Added"); qc.invalidateQueries({ queryKey: ["certs"] }); setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="bg-gradient-primary shadow-glow"><Plus className="mr-1 h-4 w-4" /> Add certification</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>New certification</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
          <div><Label>Platform</Label><Input value={f.platform} onChange={e => setF({ ...f, platform: e.target.value })} placeholder="Coursera / Deeplearning.AI" /></div>
          <div><Label>Issue Date</Label><Input type="date" value={f.issue_date} onChange={e => setF({ ...f, issue_date: e.target.value })} /></div>
          <div><Label>Credential URL</Label><Input value={f.credential_url} onChange={e => setF({ ...f, credential_url: e.target.value })} /></div>
          <Button onClick={save} className="w-full bg-gradient-primary">Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
