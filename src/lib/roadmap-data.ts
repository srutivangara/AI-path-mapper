export type RoadmapTopic = { slug: string; name: string; difficulty: "Easy" | "Medium" | "Hard"; hours: number; resources: { label: string; url: string }[] };
export type RoadmapSection = { key: string; name: string; icon: string; color: string; topics: RoadmapTopic[] };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const t = (name: string, difficulty: RoadmapTopic["difficulty"], hours: number, resources: { label: string; url: string }[] = []): RoadmapTopic => ({ slug: slug(name), name, difficulty, hours, resources });

export const ROADMAP: RoadmapSection[] = [
  { key: "programming", name: "Programming", icon: "Code2", color: "chart-1", topics: [
    t("Python", "Easy", 40, [{ label: "Docs", url: "https://docs.python.org/3/" }, { label: "YouTube", url: "https://www.youtube.com/results?search_query=python+full+course" }]),
    t("Git & GitHub", "Easy", 10, [{ label: "Docs", url: "https://git-scm.com/doc" }]),
    t("SQL", "Easy", 20, [{ label: "Docs", url: "https://www.postgresql.org/docs/" }]),
    t("HTML", "Easy", 8, []),
    t("CSS", "Easy", 12, []),
    t("JavaScript", "Medium", 30, []),
    t("Data Structures", "Medium", 40, []),
    t("Algorithms", "Hard", 50, []),
  ]},
  { key: "mathematics", name: "Mathematics", icon: "Sigma", color: "chart-2", topics: [
    t("Linear Algebra", "Medium", 30, []),
    t("Calculus", "Medium", 30, []),
    t("Probability", "Medium", 25, []),
    t("Statistics", "Medium", 25, []),
  ]},
  { key: "data-analysis", name: "Data Analysis", icon: "BarChart3", color: "chart-3", topics: [
    t("NumPy", "Easy", 12, []),
    t("Pandas", "Medium", 20, []),
    t("Matplotlib", "Easy", 8, []),
    t("Seaborn", "Easy", 6, []),
    t("Plotly", "Easy", 6, []),
    t("EDA", "Medium", 15, []),
  ]},
  { key: "machine-learning", name: "Machine Learning", icon: "Brain", color: "chart-4", topics: [
    t("Regression", "Medium", 12, []),
    t("Classification", "Medium", 12, []),
    t("Decision Trees", "Medium", 8, []),
    t("Random Forest", "Medium", 8, []),
    t("SVM", "Hard", 10, []),
    t("KNN", "Easy", 6, []),
    t("Clustering", "Medium", 10, []),
    t("PCA", "Medium", 8, []),
    t("Feature Engineering", "Medium", 12, []),
  ]},
  { key: "deep-learning", name: "Deep Learning", icon: "Network", color: "chart-5", topics: [
    t("Neural Networks", "Hard", 20, []),
    t("CNN", "Hard", 18, []),
    t("RNN", "Hard", 15, []),
    t("LSTM", "Hard", 15, []),
    t("Transformers", "Hard", 25, []),
    t("PyTorch", "Medium", 20, []),
  ]},
  { key: "computer-vision", name: "Computer Vision", icon: "Eye", color: "chart-1", topics: [
    t("OpenCV", "Medium", 15, []),
    t("Image Classification", "Medium", 12, []),
    t("Object Detection", "Hard", 20, []),
    t("Segmentation", "Hard", 15, []),
  ]},
  { key: "nlp", name: "Natural Language Processing", icon: "MessageSquare", color: "chart-2", topics: [
    t("Tokenization", "Easy", 6, []),
    t("Embeddings", "Medium", 10, []),
    t("BERT", "Hard", 15, []),
    t("GPT", "Hard", 15, []),
    t("LLM Fundamentals", "Hard", 20, []),
  ]},
  { key: "generative-ai", name: "Generative AI", icon: "Sparkles", color: "chart-3", topics: [
    t("Prompt Engineering", "Easy", 8, []),
    t("LangChain", "Medium", 15, []),
    t("LangGraph", "Medium", 10, []),
    t("RAG", "Medium", 15, []),
    t("Vector Databases", "Medium", 10, []),
    t("AI Agents", "Hard", 20, []),
    t("Hugging Face", "Medium", 10, []),
    t("OpenAI API", "Easy", 6, []),
    t("Gemini API", "Easy", 6, []),
  ]},
  { key: "mlops", name: "MLOps", icon: "Cloud", color: "chart-4", topics: [
    t("FastAPI", "Medium", 12, []),
    t("Docker", "Medium", 12, []),
    t("MLflow", "Medium", 10, []),
    t("CI/CD", "Medium", 10, []),
    t("AWS", "Hard", 20, []),
    t("Azure", "Hard", 18, []),
    t("GCP", "Hard", 18, []),
    t("Streamlit", "Easy", 6, []),
  ]},
];

export const TOTAL_TOPICS = ROADMAP.reduce((n, s) => n + s.topics.length, 0);

export type Badge = { key: string; name: string; description: string; icon: string; check: (stats: BadgeStats) => boolean };
export type BadgeStats = { projects: number; streak: number; leetcode: number; aiProjects: number; githubRepos: number; mlCompleted: number; dlCompleted: number; genaiCompleted: number };

export const BADGES: Badge[] = [
  { key: "first-project", name: "First Project", description: "Create your first project", icon: "Rocket", check: s => s.projects >= 1 },
  { key: "streak-7", name: "7 Day Streak", description: "Study 7 days in a row", icon: "Flame", check: s => s.streak >= 7 },
  { key: "streak-30", name: "30 Day Streak", description: "A full month of consistency", icon: "Trophy", check: s => s.streak >= 30 },
  { key: "leetcode-100", name: "100 Problems Solved", description: "Solve 100 LeetCode problems", icon: "Target", check: s => s.leetcode >= 100 },
  { key: "first-ai-project", name: "First AI Project", description: "Ship your first AI project", icon: "Sparkles", check: s => s.aiProjects >= 1 },
  { key: "github-master", name: "GitHub Master", description: "Track 10+ repositories", icon: "Github", check: s => s.githubRepos >= 10 },
  { key: "ml-expert", name: "Machine Learning Expert", description: "Complete all ML topics", icon: "Brain", check: s => s.mlCompleted >= 9 },
  { key: "dl-explorer", name: "Deep Learning Explorer", description: "Complete all DL topics", icon: "Network", check: s => s.dlCompleted >= 6 },
  { key: "genai-builder", name: "GenAI Builder", description: "Master Generative AI", icon: "Wand2", check: s => s.genaiCompleted >= 9 },
];
