import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { PageShell, PageHeader } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Download, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/resume")({
  head: () => ({ meta: [{ title: "Resume Builder — AI Engineer Tracker" }] }),
  component: Page,
});

function Page() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["resume", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("resume_data").select("*").eq("user_id", user!.id).maybeSingle()).data,
  });

  const [f, setF] = useState<any>({
    full_name: "", email: "", phone: "", location: "", summary: "",
    skills: "", education: "", experience: "", projects: "", certifications: "",
    github: "", linkedin: "", portfolio: "",
  });

  useEffect(() => {
    if (data) {
      setF({
        full_name: data.full_name ?? "", email: data.email ?? "", phone: data.phone ?? "", location: data.location ?? "",
        summary: data.summary ?? "",
        skills: (data.skills ?? []).join(", "),
        education: JSON.stringify(data.education ?? [], null, 2),
        experience: JSON.stringify(data.experience ?? [], null, 2),
        projects: JSON.stringify(data.projects ?? [], null, 2),
        certifications: JSON.stringify(data.certifications ?? [], null, 2),
        github: (data.links as any)?.github ?? "", linkedin: (data.links as any)?.linkedin ?? "", portfolio: (data.links as any)?.portfolio ?? "",
      });
    }
  }, [data]);

  const parseJSON = (s: string, fallback: any) => { try { return JSON.parse(s); } catch { return fallback; } };

  const save = async () => {
    const payload = {
      user_id: user!.id, full_name: f.full_name, email: f.email, phone: f.phone, location: f.location, summary: f.summary,
      skills: f.skills.split(",").map((s: string) => s.trim()).filter(Boolean),
      education: parseJSON(f.education, []),
      experience: parseJSON(f.experience, []),
      projects: parseJSON(f.projects, []),
      certifications: parseJSON(f.certifications, []),
      links: { github: f.github, linkedin: f.linkedin, portfolio: f.portfolio },
    };
    const { error } = await supabase.from("resume_data").upsert(payload);
    if (error) return toast.error(error.message);
    toast.success("Resume saved");
  };

  const download = () => {
    const html = renderResumeHtml(f);
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 300);
  };

  return (
    <PageShell>
      <PageHeader title="Resume Builder" description="Craft it once, keep it fresh." actions={
        <div className="flex gap-2">
          <Button onClick={save} variant="outline"><Save className="mr-1 h-4 w-4" /> Save</Button>
          <Button onClick={download} className="bg-gradient-primary shadow-glow"><Download className="mr-1 h-4 w-4" /> Download PDF</Button>
        </div>
      } />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6 space-y-3">
          <h3 className="font-semibold">Contact</h3>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Full name</Label><Input value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /></div>
            <div><Label>Email</Label><Input value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></div>
            <div><Label>Phone</Label><Input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></div>
            <div><Label>Location</Label><Input value={f.location} onChange={e => setF({ ...f, location: e.target.value })} /></div>
            <div><Label>GitHub</Label><Input value={f.github} onChange={e => setF({ ...f, github: e.target.value })} /></div>
            <div><Label>LinkedIn</Label><Input value={f.linkedin} onChange={e => setF({ ...f, linkedin: e.target.value })} /></div>
            <div className="col-span-2"><Label>Portfolio</Label><Input value={f.portfolio} onChange={e => setF({ ...f, portfolio: e.target.value })} /></div>
          </div>
          <div><Label>Summary</Label><Textarea rows={4} value={f.summary} onChange={e => setF({ ...f, summary: e.target.value })} /></div>
          <div><Label>Skills (comma separated)</Label><Textarea rows={3} value={f.skills} onChange={e => setF({ ...f, skills: e.target.value })} /></div>
        </Card>
        <Card className="p-6 space-y-3">
          <h3 className="font-semibold">Sections (JSON arrays)</h3>
          <div><Label>Education</Label><Textarea rows={4} value={f.education} onChange={e => setF({ ...f, education: e.target.value })} placeholder='[{"school":"...", "degree":"...", "year":"2024"}]' /></div>
          <div><Label>Experience</Label><Textarea rows={4} value={f.experience} onChange={e => setF({ ...f, experience: e.target.value })} placeholder='[{"company":"...", "role":"...", "duration":"...", "bullets":["..."]}]' /></div>
          <div><Label>Projects</Label><Textarea rows={4} value={f.projects} onChange={e => setF({ ...f, projects: e.target.value })} placeholder='[{"name":"...", "description":"...", "tech":"..."}]' /></div>
          <div><Label>Certifications</Label><Textarea rows={3} value={f.certifications} onChange={e => setF({ ...f, certifications: e.target.value })} placeholder='[{"name":"...", "issuer":"...", "year":"2024"}]' /></div>
        </Card>
      </div>
    </PageShell>
  );
}

function renderResumeHtml(f: any) {
  const parse = (s: string) => { try { return JSON.parse(s); } catch { return []; } };
  const edu = parse(f.education); const exp = parse(f.experience); const proj = parse(f.projects); const cert = parse(f.certifications);
  const skills = f.skills.split(",").map((s: string) => s.trim()).filter(Boolean);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${f.full_name || "Resume"}</title><style>
body{font-family:-apple-system,Inter,sans-serif;max-width:800px;margin:40px auto;padding:20px;color:#111;line-height:1.5}
h1{font-size:28px;margin:0}h2{font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#555;border-bottom:1px solid #ddd;padding-bottom:4px;margin-top:24px}
.contact{color:#555;font-size:13px;margin-top:6px}.item{margin-top:10px}.item .h{font-weight:600}.muted{color:#666;font-size:13px}
ul{margin:6px 0 0 18px;padding:0}.skills{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.skill{background:#f2f2f5;padding:3px 8px;border-radius:6px;font-size:12px}
</style></head><body>
<h1>${f.full_name || ""}</h1>
<div class="contact">${[f.email, f.phone, f.location, f.github, f.linkedin, f.portfolio].filter(Boolean).join(" · ")}</div>
${f.summary ? `<h2>Summary</h2><p>${f.summary}</p>` : ""}
${skills.length ? `<h2>Skills</h2><div class="skills">${skills.map((s: string) => `<span class="skill">${s}</span>`).join("")}</div>` : ""}
${exp.length ? `<h2>Experience</h2>${exp.map((e: any) => `<div class="item"><div class="h">${e.role || ""} — ${e.company || ""}</div><div class="muted">${e.duration || ""}</div>${e.bullets ? `<ul>${e.bullets.map((b: string) => `<li>${b}</li>`).join("")}</ul>` : ""}</div>`).join("")}` : ""}
${proj.length ? `<h2>Projects</h2>${proj.map((p: any) => `<div class="item"><div class="h">${p.name || ""}</div><div class="muted">${p.tech || ""}</div><div>${p.description || ""}</div></div>`).join("")}` : ""}
${edu.length ? `<h2>Education</h2>${edu.map((e: any) => `<div class="item"><div class="h">${e.school || ""}</div><div class="muted">${e.degree || ""} · ${e.year || ""}</div></div>`).join("")}` : ""}
${cert.length ? `<h2>Certifications</h2>${cert.map((c: any) => `<div class="item"><div class="h">${c.name || ""}</div><div class="muted">${c.issuer || ""} · ${c.year || ""}</div></div>`).join("")}` : ""}
</body></html>`;
}
