import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity, AlertTriangle, Bot, ChevronRight, Download, LogOut, LockKeyhole, Radar,
  ScanFace, Send, ShieldCheck, SlidersHorizontal, Target, X,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine,
  ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

interface User { id: string; email: string; username: string; created_at: string }
interface AuthResponse { user: User | null }
interface SampleRecord {
  id: string; filename: string; ground_truth: string; predicted_label: string; confidence_score: number;
  anomaly_vector: string; blur_frequency_fft: number; temporal_jitter_score: number; verdict_timestamp: string;
}
interface DashboardMetrics {
  accuracy: number; precision: number; recall: number; f1_score: number; deepfakes_caught: number;
  false_positives: number; false_negatives: number; true_positives: number; true_negatives: number;
  total_samples: number; threshold: number;
}
interface AnalyticsResponse { records: SampleRecord[]; metrics: DashboardMetrics }
interface ChatResponse { message: string; mode: string; model: string }
interface ChatMessage { role: "analyst" | "copilot"; content: string }

const chartColors = ["#10b981", "#ef4444", "#8b5cf6", "#06b6d4"];
const tooltipStyle = { background: "#0b0f17", border: "1px solid rgba(255,255,255,.12)", borderRadius: 10, color: "#e2e8f0" };
const tick = { fill: "#64748b", fontSize: 10 };

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && typeof error.body === "object" && error.body !== null && "detail" in error.body) {
    return String((error.body as { detail: unknown }).detail);
  }
  return fallback;
}

/* ---------------- Register / Sign in ---------------- */
function AuthTerminal({ onAuthenticated }: { onAuthenticated: (user: User) => void }) {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  const onAuthSuccess = (data: AuthResponse, msg: string) => {
    if (!data.user) { setError("The session could not be opened. Please sign in."); return; }
    queryClient.setQueryData(["auth-me"], data);
    onAuthenticated(data.user);
    toast.success(msg);
  };
  const registerMutation = useMutation({
    mutationFn: () => apiPost<AuthResponse>("/auth/register", { email, username, password }),
    onSuccess: (data) => onAuthSuccess(data, "Analyst profile activated"),
    onError: (err) => setError(errorMessage(err, "Could not create analyst profile.")),
  });
  const loginMutation = useMutation({
    mutationFn: () => apiPost<AuthResponse>("/auth/login", { identifier, password }),
    onSuccess: (data) => onAuthSuccess(data, "Secure session established"),
    onError: (err) => setError(errorMessage(err, "That sign-in did not match. Check your details and try again.")),
  });
  const busy = registerMutation.isPending || loginMutation.isPending;

  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (mode === "register") registerMutation.mutate(); else loginMutation.mutate();
  }
  const switchMode = (m: "register" | "login") => { setMode(m); setError(""); };
  const inputCls = "h-12 border-white/10 bg-white/[.03]";

  return (
    <main className="grid-noise min-h-svh overflow-hidden px-4 py-6 text-slate-100 sm:px-8 lg:px-12">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d1117]/90 shadow-2xl shadow-cyan-950/20 lg:grid-cols-[1.1fr_.9fr]">
        <section
          className="relative hidden overflow-hidden border-r border-white/10 p-10 lg:flex lg:flex-col lg:justify-between xl:p-16"
          style={{ backgroundImage: "linear-gradient(120deg, rgba(8,11,16,.9), rgba(8,11,16,.48)), url(https://images.unsplash.com/photo-1643306712510-816415dca672?auto=format&fit=crop&w=1400&q=80)", backgroundPosition: "center", backgroundSize: "cover" }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(6,182,212,.26),transparent_32%)]" />
          <div className="relative">
            <div className="mb-20 flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-300"><ScanFace className="size-5" /></div>
              <span className="font-heading text-lg font-semibold tracking-tight">DEEPGUARD<span className="text-cyan-400">/</span>SENTINEL</span>
            </div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[.28em] text-cyan-300/80">Forensic intelligence terminal</p>
            <h1 className="max-w-xl font-heading text-5xl font-semibold leading-[1.05] tracking-[-.05em] text-slate-100 xl:text-7xl">
              See the signal<br /><span className="text-cyan-300">behind the verdict.</span>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-7 text-slate-300/80">A command surface for tracing synthetic media artifacts, calibration drift, and the false negatives that matter most.</p>
          </div>
          <div className="relative grid grid-cols-2 gap-3 font-mono text-xs text-slate-400">
            <div className="rounded-xl border border-white/10 bg-black/20 p-4"><span className="mb-2 block text-slate-500">NODE STATUS</span><span className="flex items-center gap-2 text-emerald-300"><span className="size-2 animate-pulse rounded-full bg-emerald-400" /> 04 ACTIVE NODES</span></div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4"><span className="mb-2 block text-slate-500">LATENCY</span><span className="text-cyan-300">18ms / NOMINAL</span></div>
          </div>
        </section>

        <section className="flex items-center justify-center p-6 sm:p-12 lg:p-16">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden"><span className="font-heading text-lg font-semibold">DEEPGUARD<span className="text-cyan-400">/</span>SENTINEL</span></div>
            <div className="mb-8">
              <Badge variant="outline" className="mb-5 border-cyan-400/30 bg-cyan-400/5 font-mono text-[10px] uppercase tracking-[.2em] text-cyan-300"><LockKeyhole className="mr-2 size-3" /> Secure analyst access</Badge>
              <h2 className="font-heading text-3xl font-semibold tracking-tight">{mode === "register" ? "Create your analyst profile" : "Resume secure session"}</h2>
              <p className="mt-2 text-sm text-slate-400">{mode === "register" ? "Calibrate your view of the evidence." : "Sign in to your forensic workspace."}</p>
            </div>
            <div className="mb-7 flex gap-6 border-b border-white/10">
              {(["register", "login"] as const).map((m) => (
                <button key={m} type="button" onClick={() => switchMode(m)}
                  className={`px-1 pb-3 text-sm ${mode === m ? "border-b-2 border-cyan-400 text-cyan-300" : "text-slate-500 hover:text-slate-300"}`}>
                  {m === "register" ? "Register analyst" : "Sign in"}
                </button>
              ))}
            </div>
            <form className="space-y-5" onSubmit={submit}>
              {mode === "register" ? (
                <>
                  <div className="space-y-2"><Label htmlFor="email">Work email</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="analyst@studio.org" className={inputCls} /></div>
                  <div className="space-y-2"><Label htmlFor="username">Analyst handle</Label><Input id="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="signal_reader" className={inputCls} /></div>
                  <div className="space-y-2"><Label htmlFor="password">Passphrase</Label><Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ characters" className={inputCls} /></div>
                </>
              ) : (
                <>
                  <div className="space-y-2"><Label htmlFor="identifier">Email or analyst handle</Label><Input id="identifier" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="analyst@studio.org" className={inputCls} /></div>
                  <div className="space-y-2"><Label htmlFor="login-password">Passphrase</Label><Input id="login-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your secure passphrase" className={inputCls} /></div>
                </>
              )}
              {error && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm leading-5 text-red-200">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" /><span>{error}</span>
                </div>
              )}
              <Button type="submit" disabled={busy} className="h-12 w-full bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
                {busy ? "Verifying credentials…" : mode === "register" ? "Activate analyst profile" : "Enter workspace"}
                <ChevronRight className="ml-auto size-4" />
              </Button>
              <p className="text-center text-xs leading-5 text-slate-500">Your detector evidence stays inside this workspace. Groq is used only for explanations.</p>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

/* ---------------- Small building blocks ---------------- */
function ChartCard({ title, eyebrow, children, className = "" }: { title: string; eyebrow: string; children: ReactNode; className?: string }) {
  return (
    <Card className={`border-white/10 bg-[#121824]/85 shadow-xl shadow-black/10 ${className}`}>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[.2em] text-cyan-300/75">{eyebrow}</p>
          <CardTitle className="mt-1 font-heading text-base font-medium text-slate-100">{title}</CardTitle>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[.03] p-2 text-slate-500"><Activity className="size-4" /></div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function MetricCard({ label, value, delta, icon, color }: { label: string; value: string; delta: string; icon: ReactNode; color: string }) {
  const colorMap: Record<string, string> = { cyan: "text-cyan-300 bg-cyan-400/10", emerald: "text-emerald-300 bg-emerald-400/10", amber: "text-amber-300 bg-amber-400/10", violet: "text-violet-300 bg-violet-400/10" };
  return (
    <Card className="border-white/10 bg-[#121824]/85">
      <CardContent className="p-4 sm:p-5">
        <div className="mb-5 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[.16em] text-slate-500">{label}</span>
          <span className={`rounded-lg p-2 ${colorMap[color]}`}>{icon}</span>
        </div>
        <p className="font-mono text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">{value}</p>
        <p className="mt-2 text-xs text-slate-500">{delta}</p>
      </CardContent>
    </Card>
  );
}

function MatrixCell({ label, value, hint, tone, active, onClick }: { label: string; value: number; hint: string; tone: string; active: boolean; onClick: () => void }) {
  const tones: Record<string, string> = { red: "border-red-400/20 bg-red-400/10 text-red-200", orange: "border-orange-400/20 bg-orange-400/10 text-orange-200", amber: "border-amber-400/20 bg-amber-400/10 text-amber-200", green: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200" };
  return (
    <button type="button" onClick={onClick} className={`min-h-28 rounded-xl border p-4 text-left hover:-translate-y-0.5 ${tones[tone]} ${active ? "ring-2 ring-cyan-300/70" : ""}`}>
      <span className="block font-mono text-[10px] uppercase tracking-wider opacity-70">{label}</span>
      <span className="mt-3 block font-mono text-3xl font-semibold">{value}</span>
      <span className="mt-1 block text-xs opacity-70">{hint}</span>
    </button>
  );
}

const CELL_NAMES: Record<string, string> = { tp: "true positives", fp: "false positives", fn: "false negatives", tn: "true negatives" };
function matchesCell(r: SampleRecord, cell: string) {
  const fake = r.ground_truth === "Deepfake";
  const flagged = r.predicted_label === "Deepfake";
  return cell === "tp" ? fake && flagged : cell === "fp" ? !fake && flagged : cell === "fn" ? fake && !flagged : !fake && !flagged;
}

/* ---------------- Dashboard ---------------- */
function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [threshold, setThreshold] = useState(0.5);
  const [selectedCell, setSelectedCell] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: "copilot", content: "Sentinel online. Ask me to interpret the current matrix, anomaly clusters, or threshold trade-offs." },
  ]);

  const dashboardQuery = useQuery({
    queryKey: ["dashboard", threshold],
    queryFn: () => apiGet<AnalyticsResponse>(`/analytics/dashboard?threshold=${threshold.toFixed(2)}`),
    retry: false,
  });
  const chatMutation = useMutation({
    mutationFn: (prompt: string) => apiPost<ChatResponse>("/chat", {
      message: prompt, session_id: user.id,
      dashboard_context: { metrics: dashboardQuery.data?.metrics, threshold, selected_cell: selectedCell },
    }),
    onSuccess: (data, prompt) => {
      setChatMessages((msgs) => [...msgs, { role: "analyst", content: prompt }, { role: "copilot", content: data.message }]);
      setMessage("");
    },
    onError: (err) => toast.error(errorMessage(err, "Copilot is temporarily unavailable.")),
  });

  const records = dashboardQuery.data?.records ?? [];
  const metrics = dashboardQuery.data?.metrics;

  const pieData = useMemo(() => {
    const counts: Record<string, number> = {};
    records.forEach((r) => { counts[r.anomaly_vector] = (counts[r.anomaly_vector] ?? 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [records]);

  const buckets = useMemo(() => Array.from({ length: 10 }, (_, i) => {
    const min = i / 10;
    const inBucket = records.filter((r) => r.confidence_score >= min && r.confidence_score < min + 0.1);
    return {
      bucket: `${i * 10}%`, label: `${min}`, density: inBucket.length,
      authentic: inBucket.filter((r) => r.ground_truth === "Authentic").length,
      deepfake: inBucket.filter((r) => r.ground_truth === "Deepfake").length,
    };
  }), [records]);

  const filteredRecords = useMemo(
    () => (selectedCell ? records.filter((r) => matchesCell(r, selectedCell)) : records),
    [records, selectedCell],
  );

  function exportReport() {
    const rows = [
      "id,filename,ground_truth,predicted_label,confidence_score,anomaly_vector",
      ...records.map((r) => [r.id, r.filename, r.ground_truth, r.predicted_label, r.confidence_score, r.anomaly_vector].join(",")),
    ];
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "deepguard-forensic-report.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Forensic report exported");
  }
  function submitChat(event: FormEvent) {
    event.preventDefault();
    const prompt = message.trim();
    if (prompt) chatMutation.mutate(prompt);
  }
  const quickPrompts = ["Explain the false negative risk", "Interpret the anomaly cluster", "Generate an executive audit summary"];

  return (
    <div className="min-h-svh bg-[#080b10] text-slate-200">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080b10]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center gap-4 px-4 py-3 sm:px-7">
          <div className="flex min-w-fit items-center gap-2">
            <div className="grid size-8 place-items-center rounded-lg bg-cyan-400/10 text-cyan-300"><ScanFace className="size-4" /></div>
            <span className="font-heading text-sm font-semibold tracking-tight text-slate-100">DEEPGUARD<span className="text-cyan-400">/</span>SENTINEL</span>
          </div>
          <div className="hidden items-center gap-2 text-xs text-slate-500 md:flex"><span className="size-1.5 rounded-full bg-emerald-400" /> Live telemetry</div>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline" className="hidden border-emerald-400/20 bg-emerald-400/5 font-mono text-[10px] text-emerald-300 sm:flex">18ms / NOMINAL</Badge>
            <button type="button" onClick={() => setChatOpen(true)} className="rounded-lg border border-orange-400/25 bg-orange-400/10 p-2 text-orange-300 hover:bg-orange-400/20"><Bot className="size-4" /></button>
            <button type="button" onClick={onLogout} className="rounded-lg border border-white/10 p-2 text-slate-400 hover:border-red-400/30 hover:text-red-300"><LogOut className="size-4" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-8 sm:px-7 lg:py-10">
        {/* Title + controls */}
        <div className="mb-8 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[.24em] text-cyan-300/70">Inspection session / {user.username}</p>
            <h1 className="font-heading text-3xl font-semibold tracking-[-.04em] text-slate-100 sm:text-5xl">Forensic command center</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">Read the artifacts behind each verdict. Tune the operating threshold and trace how your model trades recall for precision.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#121824]/75 p-3">
            <div className="flex items-center gap-3 px-2">
              <SlidersHorizontal className="size-4 text-cyan-300" />
              <label htmlFor="threshold" className="font-mono text-[10px] uppercase tracking-[.16em] text-slate-500">Threshold <span className="ml-2 text-slate-100">{threshold.toFixed(2)}</span></label>
              <input id="threshold" type="range" min="0" max="1" step="0.01" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-32 accent-cyan-400" />
            </div>
            <Button variant="outline" size="sm" className="border-white/10 bg-transparent text-slate-300" onClick={exportReport}><Download className="mr-2 size-3.5" /> Export report</Button>
          </div>
        </div>

        {/* Score cards */}
        <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <MetricCard label="Overall accuracy" value={`${((metrics?.accuracy ?? 0) * 100).toFixed(1)}%`} delta="Model health" icon={<Target className="size-4" />} color="cyan" />
          <MetricCard label="Deepfakes caught" value={String(metrics?.deepfakes_caught ?? 0)} delta={`of ${metrics?.total_samples ?? 0} samples`} icon={<ShieldCheck className="size-4" />} color="emerald" />
          <MetricCard label="False positives" value={String(metrics?.false_positives ?? 0)} delta="Authentic flagged" icon={<AlertTriangle className="size-4" />} color="amber" />
          <MetricCard label="F1 score" value={((metrics?.f1_score ?? 0) * 100).toFixed(1)} delta={`Recall ${((metrics?.recall ?? 0) * 100).toFixed(0)}%`} icon={<Radar className="size-4" />} color="violet" />
        </div>

        {dashboardQuery.isError ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/10 p-5 text-sm text-red-200">Analytics service is unavailable. Check that the backend is running on port 8001, then refresh.</div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 1. Confusion matrix */}
            <ChartCard eyebrow="01 / Calibration" title="Confusion matrix" className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-2">
                <MatrixCell label="True positive" value={metrics?.true_positives ?? 0} hint="Deepfake caught" tone="red" active={selectedCell === "tp"} onClick={() => setSelectedCell("tp")} />
                <MatrixCell label="False negative" value={metrics?.false_negatives ?? 0} hint="Deepfake missed" tone="orange" active={selectedCell === "fn"} onClick={() => setSelectedCell("fn")} />
                <MatrixCell label="False positive" value={metrics?.false_positives ?? 0} hint="Authentic flagged" tone="amber" active={selectedCell === "fp"} onClick={() => setSelectedCell("fp")} />
                <MatrixCell label="True negative" value={metrics?.true_negatives ?? 0} hint="Authentic verified" tone="green" active={selectedCell === "tn"} onClick={() => setSelectedCell("tn")} />
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-500">
                <span>Threshold calibration</span>
                <span className="font-mono text-cyan-300">{threshold.toFixed(2)} <span className="text-slate-600">/</span> 1.00</span>
              </div>
            </ChartCard>

            {/* 2. Pie / donut */}
            <ChartCard eyebrow="02 / Attack surface" title="Verdicts & attack vector distribution" className="lg:col-span-7">
              <div className="h-[255px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={66} outerRadius={92} paddingAngle={3} stroke="none">
                      {pieData.map((item, i) => <Cell key={item.name} fill={chartColors[i % chartColors.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {pieData.map((item, i) => (
                  <div key={item.name} className="flex items-center gap-2 text-slate-400">
                    <span className="size-2 rounded-full" style={{ backgroundColor: chartColors[i % chartColors.length] }} />
                    <span>{item.name}</span><span className="ml-auto font-mono text-slate-200">{item.value}</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            {/* 3. Bar chart */}
            <ChartCard eyebrow="03 / Confidence" title="Confidence score buckets" className="lg:col-span-6">
              <div className="h-[255px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={buckets} barGap={2}>
                    <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
                    <XAxis dataKey="bucket" tick={tick} axisLine={false} tickLine={false} />
                    <YAxis tick={tick} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="authentic" fill="#10b981" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="deepfake" fill="#ef4444" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex gap-4 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <span><i className="mr-1 inline-block size-2 rounded-full bg-emerald-400" /> Authentic</span>
                <span><i className="mr-1 inline-block size-2 rounded-full bg-red-400" /> Deepfake</span>
              </div>
            </ChartCard>

            {/* 4. Scatter plot */}
            <ChartCard eyebrow="04 / Artifact telemetry" title="FFT discrepancy vs landmark jitter" className="lg:col-span-6">
              <div className="h-[255px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ left: -15, right: 10, bottom: 4 }}>
                    <CartesianGrid stroke="rgba(255,255,255,.06)" />
                    <XAxis type="number" dataKey="blur_frequency_fft" name="FFT discrepancy" tick={tick} axisLine={false} />
                    <YAxis type="number" dataKey="temporal_jitter_score" name="Landmark jitter" tick={tick} axisLine={false} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={tooltipStyle} />
                    <Scatter name="Authentic" data={records.filter((r) => r.ground_truth === "Authentic")} fill="#10b981" />
                    <Scatter name="Deepfake" data={records.filter((r) => r.ground_truth === "Deepfake")} fill="#ef4444" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">Green = authentic / Red = synthetic</p>
            </ChartCard>

            {/* 5. Histogram */}
            <ChartCard eyebrow="05 / Temporal probability" title="Prediction probability density" className="lg:col-span-12">
              <div className="h-[230px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={buckets}>
                    <defs>
                      <linearGradient id="densityFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.42} />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
                    <XAxis dataKey="label" tick={tick} axisLine={false} />
                    <YAxis tick={tick} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <ReferenceLine x={threshold.toFixed(1)} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "decision boundary", fill: "#f59e0b", fontSize: 10 }} />
                    <Area type="monotone" dataKey="density" stroke="#06b6d4" fill="url(#densityFill)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <span>0.00 authentic</span><span className="text-amber-300">Boundary {threshold.toFixed(2)}</span><span>1.00 synthesized</span>
              </div>
            </ChartCard>
          </div>
        )}

        {/* Evidence inspector */}
        <section className="mt-5 rounded-2xl border border-white/10 bg-[#121824]/85 shadow-xl shadow-black/10">
          <div className="flex flex-col gap-3 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[.2em] text-cyan-300/75">Evidence inspector</p>
              <h2 className="mt-1 font-heading text-lg font-medium text-slate-100">{selectedCell ? `Filtered: ${CELL_NAMES[selectedCell]}` : "Latest inspected samples"}</h2>
            </div>
            <button type="button" onClick={() => setSelectedCell(null)} className="flex items-center gap-2 self-start text-xs text-slate-500 hover:text-cyan-300">
              {selectedCell && <X className="size-3" />} {selectedCell ? "Clear filter" : `${filteredRecords.length} records`}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="font-mono uppercase tracking-wider text-slate-500">
                <tr>{["Sample", "Ground truth", "Vector", "Confidence", "Status"].map((h) => <th key={h} className="px-5 py-3 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {filteredRecords.slice(0, 6).map((r) => (
                  <tr key={r.id} className="border-t border-white/5 text-slate-300">
                    <td className="px-5 py-3"><span className="font-mono text-cyan-300">{r.id}</span><span className="ml-2 text-slate-500">{r.filename}</span></td>
                    <td className="px-5 py-3">{r.ground_truth}</td>
                    <td className="px-5 py-3 text-slate-400">{r.anomaly_vector}</td>
                    <td className="px-5 py-3 font-mono">{(r.confidence_score * 100).toFixed(1)}%</td>
                    <td className="px-5 py-3"><span className={r.predicted_label === "Deepfake" ? "text-red-300" : "text-emerald-300"}>{r.predicted_label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Groq chat drawer */}
      {chatOpen && (
        <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-[#0d1117] shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-xl bg-orange-400/10 text-orange-300"><Bot className="size-5" /></div>
              <div>
                <h2 className="font-heading font-medium text-slate-100">Sentinel copilot</h2>
                <p className="font-mono text-[10px] uppercase tracking-wider text-orange-300/70">Groq analysis layer</p>
              </div>
            </div>
            <button type="button" onClick={() => setChatOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-slate-200"><X className="size-4" /></button>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {chatMessages.map((chat, i) => (
              <div key={i} className={chat.role === "copilot"
                ? "mr-7 whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-orange-400/15 bg-orange-400/[.06] p-4 text-sm leading-6 text-slate-300"
                : "ml-7 rounded-2xl rounded-tr-sm bg-cyan-400/10 p-4 text-sm leading-6 text-slate-200"}>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">{chat.role === "copilot" ? "SENTINEL" : "ANALYST"}</p>
                {chat.content}
              </div>
            ))}
            {chatMutation.isPending && <div className="mr-7 rounded-2xl border border-white/10 p-4 text-sm text-slate-500">Reading telemetry…</div>}
          </div>
          <div className="border-t border-white/10 p-5">
            <div className="mb-3 flex flex-wrap gap-2">
              {quickPrompts.map((p) => (
                <button key={p} type="button" onClick={() => chatMutation.mutate(p)} className="rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-slate-400 hover:border-orange-300/30 hover:text-orange-200">{p}</button>
              ))}
            </div>
            <form className="flex gap-2" onSubmit={submitChat}>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask about this inspection…" rows={2} className="min-h-0 resize-none border-white/10 bg-white/[.03]" />
              <Button type="submit" size="icon" disabled={chatMutation.isPending || !message.trim()} className="size-10 shrink-0 self-end bg-orange-400 text-slate-950 hover:bg-orange-300"><Send className="size-4" /></Button>
            </form>
          </div>
        </aside>
      )}
    </div>
  );
}

/* ---------------- Page ---------------- */
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const meQuery = useQuery({ queryKey: ["auth-me"], queryFn: () => apiGet<AuthResponse>("/auth/me"), retry: false });
  const activeUser = user ?? meQuery.data?.user ?? null;
  const logoutMutation = useMutation({
    mutationFn: () => apiPost<void>("/auth/logout"),
    onSuccess: () => { setUser(null); window.location.reload(); },
  });
  return (
    <>
      {activeUser ? <Dashboard user={activeUser} onLogout={() => logoutMutation.mutate()} /> : <AuthTerminal onAuthenticated={setUser} />}
      <Toaster richColors />
    </>
  );
}
