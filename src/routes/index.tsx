import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Sparkles, Rocket, Brain, Target, TrendingUp, Github, Trophy, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Engineer Tracker — Your roadmap to becoming an AI Engineer" },
      { name: "description", content: "Track your AI roadmap, projects, LeetCode, internships, and career goals in one premium dashboard." },
      { property: "og:title", content: "AI Engineer Tracker — Your roadmap to becoming an AI Engineer" },
      { property: "og:description", content: "Track your AI roadmap, projects, LeetCode, internships, and career goals in one premium dashboard." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 backdrop-blur-md bg-background/70 sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-primary shadow-glow">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold tracking-tight">AI Engineer Tracker</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost">Sign in</Button></Link>
            <Link to="/auth" search={{ redirect: "/dashboard" }}>
              <Button className="bg-gradient-primary shadow-glow">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-mesh">
        <div className="mx-auto max-w-6xl px-4 py-24 md:py-32">
          <div className="mx-auto max-w-3xl text-center animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-primary" />
              Your personal AI Engineer roadmap
            </div>
            <h1 className="mt-6 text-5xl font-bold tracking-tight md:text-7xl">
              Become an <span className="text-gradient">AI Engineer</span>.<br />One topic at a time.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground md:text-xl">
              Track every step — from Python fundamentals to shipping GenAI agents — inside a beautifully crafted personal dashboard.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/auth" search={{ redirect: "/dashboard" }}>
                <Button size="lg" className="bg-gradient-primary shadow-glow">
                  Start your journey <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/auth"><Button size="lg" variant="outline">Sign in</Button></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((f, i) => (
            <div key={f.title} className="glass rounded-2xl p-6 shadow-card animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/60 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted-foreground">
          Built for aspiring AI Engineers.
        </div>
      </footer>
    </div>
  );
}

const features = [
  { icon: Brain, title: "Structured Roadmap", desc: "9 sections, 60+ topics — from Python to GenAI agents, MLOps, and beyond." },
  { icon: Rocket, title: "Project Tracker", desc: "Ship real AI projects with progress, tech stack, GitHub, and demo links." },
  { icon: Target, title: "Daily Missions", desc: "Bite-sized tasks with priorities, deadlines, and recurring schedules." },
  { icon: TrendingUp, title: "Analytics", desc: "Beautiful charts of study hours, skill completion, and weekly progress." },
  { icon: Github, title: "LeetCode & GitHub", desc: "Track problems solved by difficulty and manage repositories." },
  { icon: Trophy, title: "Badges & Streaks", desc: "Gamified achievements to keep you motivated every single day." },
];
