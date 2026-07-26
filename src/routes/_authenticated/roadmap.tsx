import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { ROADMAP, type RoadmapTopic } from "@/lib/roadmap-data";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Check, Clock, ExternalLink, StickyNote, Youtube, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/roadmap")({
  head: () => ({ meta: [{ title: "AI Roadmap — AI Engineer Tracker" }] }),
  component: RoadmapPage,
});

function RoadmapPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: progressMap = {} } = useQuery({
    queryKey: ["roadmap", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("roadmap_progress").select("*").eq("user_id", user!.id);
      const map: Record<string, any> = {};
      for (const row of data ?? []) map[row.topic_slug] = row;
      return map;
    },
  });

  const update = useMutation({
    mutationFn: async (row: any) => {
      const { error } = await supabase.from("roadmap_progress").upsert(row, { onConflict: "user_id,topic_slug" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["roadmap"] }),
  });

  const totals = ROADMAP.reduce((acc, s) => acc + s.topics.length, 0);
  const done = Object.values(progressMap).filter((r: any) => r.status === "completed").length;

  return (
    <PageShell>
      <PageHeader title="AI Engineer Roadmap" description={`${done} of ${totals} topics completed — ${totals ? Math.round((done / totals) * 100) : 0}%`} />
      <Progress value={totals ? (done / totals) * 100 : 0} className="mb-6 h-2" />
      <Accordion type="multiple" className="space-y-3">
        {ROADMAP.map(section => {
          const secDone = section.topics.filter(t => progressMap[t.slug]?.status === "completed").length;
          return (
            <AccordionItem key={section.key} value={section.key} className="glass rounded-2xl border-none px-4">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex w-full items-center justify-between pr-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
                      <span className="text-xs font-semibold">{section.topics.length}</span>
                    </div>
                    <span className="font-semibold">{section.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{secDone}/{section.topics.length}</span>
                    <div className="hidden w-32 sm:block"><Progress value={(secDone / section.topics.length) * 100} className="h-1.5" /></div>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="grid gap-3 pb-3 md:grid-cols-2">
                  {section.topics.map(t => (
                    <TopicCard key={t.slug} section={section.key} topic={t} row={progressMap[t.slug]} onSave={r => update.mutate(r)} />
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </PageShell>
  );
}

function TopicCard({ section, topic, row, onSave }: { section: string; topic: RoadmapTopic; row: any; onSave: (r: any) => void }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState(row?.notes ?? "");
  const [open, setOpen] = useState(false);
  const status = row?.status ?? "not_started";
  const completed = status === "completed";

  const base = { user_id: user!.id, section, topic_slug: topic.slug, topic_name: topic.name };

  const markComplete = () => {
    onSave({ ...base, status: completed ? "in_progress" : "completed", progress: completed ? 50 : 100, completed_at: completed ? null : new Date().toISOString(), notes });
    toast.success(completed ? "Marked as in progress" : `${topic.name} completed 🎉`);
  };
  const saveNotes = () => {
    onSave({ ...base, status: row?.status ?? "in_progress", progress: row?.progress ?? 50, notes });
    setOpen(false);
    toast.success("Notes saved");
  };

  const diffColor = topic.difficulty === "Easy" ? "bg-success/20 text-success" : topic.difficulty === "Medium" ? "bg-warning/20 text-warning-foreground" : "bg-destructive/20 text-destructive";

  return (
    <Card className={`p-4 transition ${completed ? "bg-success/5 border-success/30" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-medium">{topic.name}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className={`rounded-full px-2 py-0.5 ${diffColor}`}>{topic.difficulty}</span>
            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{topic.hours}h</span>
          </div>
        </div>
        <Button size="sm" variant={completed ? "outline" : "default"} className={completed ? "" : "bg-gradient-primary shadow-glow"} onClick={markComplete}>
          <Check className="mr-1 h-3.5 w-3.5" />{completed ? "Done" : "Mark"}
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a href={`https://www.google.com/search?q=${encodeURIComponent(topic.name + " tutorial")}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-accent">
          <BookOpen className="h-3 w-3" /> Docs
        </a>
        <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(topic.name)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-accent">
          <Youtube className="h-3 w-3" /> YouTube
        </a>
        <a href={`https://leetcode.com/problemset/?search=${encodeURIComponent(topic.name)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-accent">
          <ExternalLink className="h-3 w-3" /> Practice
        </a>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-accent">
              <StickyNote className="h-3 w-3" /> Notes {row?.notes && "•"}
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{topic.name} — notes</DialogTitle></DialogHeader>
            <Textarea rows={8} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Key concepts, resources, mini projects..." />
            <Button onClick={saveNotes} className="bg-gradient-primary">Save notes</Button>
          </DialogContent>
        </Dialog>
      </div>
    </Card>
  );
}
