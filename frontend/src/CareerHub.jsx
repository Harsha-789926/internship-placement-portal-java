import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://https://careerbridge-backend-f2ea.onrender.com/api";

async function readResponse(response, fallback) {
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new Error(
      typeof data === "string" ? data : data?.message || data?.error || fallback
    );
  }

  return data;
}

function parseAnalysis(record) {
  if (!record?.analysisJson) return null;
  try {
    return JSON.parse(record.analysisJson);
  } catch {
    return null;
  }
}

function CareerHub({ student, onClose }) {
  const studentId = student?.studentId;
  const [activeTab, setActiveTab] = useState("resume");
  const [selectedFile, setSelectedFile] = useState(null);
  const [analysing, setAnalysing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [currentAnalysis, setCurrentAnalysis] = useState(null);
  const [targetRole, setTargetRole] = useState("");
  const [durationWeeks, setDurationWeeks] = useState(8);
  const [roadmaps, setRoadmaps] = useState([]);
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  useEffect(() => {
    if (!studentId) {
      setError("Student information is unavailable. Please sign in again.");
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [analysesResponse, roadmapsResponse] = await Promise.all([
          fetch(`${API_BASE}/career-hub/students/${studentId}/resume-analysis`),
          fetch(`${API_BASE}/career-hub/students/${studentId}/roadmaps`),
        ]);

        const [analyses, roadmapList] = await Promise.all([
          readResponse(analysesResponse, "Unable to load resume history."),
          readResponse(roadmapsResponse, "Unable to load your roadmaps."),
        ]);

        setAnalysisHistory(Array.isArray(analyses) ? analyses : []);
        setRoadmaps(Array.isArray(roadmapList) ? roadmapList : []);

        if (Array.isArray(analyses) && analyses.length > 0) {
          setCurrentAnalysis(analyses[0]);
        }

        if (Array.isArray(roadmapList) && roadmapList.length > 0) {
          const detailResponse = await fetch(
            `${API_BASE}/career-hub/students/${studentId}/roadmaps/${roadmapList[0].roadmapId}`
          );
          const detail = await readResponse(detailResponse, "Unable to load roadmap.");
          setActiveRoadmap(detail);
          setTargetRole(roadmapList[0].targetRole || "");
        }
      } catch (loadError) {
        setError(loadError.message || "Unable to load Career Hub.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [studentId]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setError("");
    setNotice("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("The PDF must be 5 MB or smaller.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleAnalyzeResume = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError("Choose a PDF resume first.");
      return;
    }

    setAnalysing(true);
    setError("");
    setNotice("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `${API_BASE}/career-hub/students/${studentId}/resume-analysis`,
        { method: "POST", body: formData }
      );
      const result = await readResponse(response, "Resume analysis failed.");

      setCurrentAnalysis(result);
      setAnalysisHistory((previous) => [result, ...previous]);
      setSelectedFile(null);
      setNotice("Your resume analysis is ready.");
      event.target.reset();
    } catch (uploadError) {
      setError(uploadError.message || "Resume analysis failed.");
    } finally {
      setAnalysing(false);
    }
  };

  const loadRoadmap = async (roadmapId) => {
    if (!roadmapId) return;
    setLoadingRoadmap(true);
    setError("");
    try {
      const response = await fetch(
        `${API_BASE}/career-hub/students/${studentId}/roadmaps/${roadmapId}`
      );
      const data = await readResponse(response, "Unable to load this roadmap.");
      setActiveRoadmap(data);
      setTargetRole(data.targetRole || "");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoadingRoadmap(false);
    }
  };

  const handleGenerateRoadmap = async (event) => {
    event.preventDefault();
    if (!targetRole.trim()) {
      setError("Enter the role you are preparing for.");
      return;
    }

    setGenerating(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_BASE}/career-hub/students/${studentId}/roadmaps`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetRole: targetRole.trim(),
            durationWeeks: Number(durationWeeks),
          }),
        }
      );
      const result = await readResponse(response, "Unable to generate roadmap.");
      setActiveRoadmap(result);
      setRoadmaps((previous) => [
        {
          roadmapId: result.roadmapId,
          targetRole: result.targetRole,
          durationWeeks: result.durationWeeks,
          totalTasks: result.totalTasks,
          completedTasks: result.completedTasks,
          createdAt: result.createdAt,
        },
        ...previous.filter((item) => item.roadmapId !== result.roadmapId),
      ]);
      setNotice("Your personalized roadmap has been created.");
    } catch (generationError) {
      setError(generationError.message || "Roadmap generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleTaskToggle = async (task) => {
    setUpdatingTaskId(task.taskId);
    setError("");
    try {
      const response = await fetch(
        `${API_BASE}/career-hub/students/${studentId}/tasks/${task.taskId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: !task.completed }),
        }
      );
      const updated = await readResponse(response, "Unable to update task.");
      setActiveRoadmap(updated);
      setRoadmaps((previous) =>
        previous.map((item) =>
          item.roadmapId === updated.roadmapId
            ? {
                ...item,
                totalTasks: updated.totalTasks,
                completedTasks: updated.completedTasks,
              }
            : item
        )
      );
    } catch (taskError) {
      setError(taskError.message || "Unable to update task.");
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const analysis = useMemo(() => parseAnalysis(currentAnalysis), [currentAnalysis]);
  const tasks = activeRoadmap?.tasks || [];
  const completedCount = tasks.filter((task) => task.completed).length;
  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const groupedWeeks = tasks.reduce((groups, task) => {
    const key = task.weekNumber;
    if (!groups[key]) groups[key] = { title: task.weekTitle, tasks: [] };
    groups[key].tasks.push(task);
    return groups;
  }, {});

  const tabs = [
    { id: "resume", label: "Resume Analyser", icon: "▤" },
    { id: "roadmap", label: "AI Career Roadmap", icon: "⌁" },
    { id: "progress", label: "My Progress", icon: "◷" },
  ];

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/60 p-0 backdrop-blur-sm sm:p-5">
      <section className="mx-auto min-h-screen w-full max-w-6xl bg-slate-50 shadow-2xl sm:min-h-[calc(100vh-2.5rem)] sm:rounded-3xl">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:rounded-t-3xl sm:px-8">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-indigo-600">CAREERBRIDGE</p>
            <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">Career Hub</h1>
            <p className="mt-1 text-xs text-slate-500">Build your profile. Plan your next step.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Career Hub"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            ✕ <span className="hidden sm:inline">Close</span>
          </button>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setActiveTab(tab.id); setError(""); setNotice(""); }}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="mr-2">{tab.icon}</span>{tab.label}
            </button>
          ))}
        </nav>

        <main className="px-4 py-6 sm:px-8 sm:py-8">
          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {notice}
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-sm text-slate-500">Loading your Career Hub...</div>
          ) : (
            <>
              {activeTab === "resume" && (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                    <p className="text-xs font-bold tracking-wider text-indigo-600">AI RESUME REVIEW</p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900">Make your resume placement-ready</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      Upload a text-based PDF to receive a score, strengths, missing sections and actionable improvements.
                    </p>

                    <form onSubmit={handleAnalyzeResume} className="mt-6">
                      <label htmlFor="careerHubResume" className="mb-2 block text-sm font-semibold text-slate-700">
                        Resume PDF (maximum 5 MB)
                      </label>
                      <input
                        id="careerHubResume"
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleFileChange}
                        className="block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                      />
                      {selectedFile && (
                        <p className="mt-2 text-xs text-slate-500">
                          Selected: {selectedFile.name} · {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={analysing || !selectedFile}
                        className="mt-5 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        {analysing ? "Analysing resume..." : "Analyse My Resume"}
                      </button>
                    </form>

                    <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                      Privacy note: the extracted PDF text and relevant profile details are sent to Groq to generate feedback. Avoid uploading documents containing information you do not want processed by the AI provider.
                    </p>

                    {analysis && currentAnalysis && (
                      <div className="mt-7 border-t border-slate-100 pt-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold tracking-wider text-slate-500">LATEST REVIEW</p>
                            <h3 className="mt-1 font-bold text-slate-900">{currentAnalysis.fileName}</h3>
                          </div>
                          <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                            <strong className="text-2xl">{currentAnalysis.score}</strong>
                            <span className="text-[10px] font-bold uppercase">/ 100</span>
                          </div>
                        </div>
                        <p className="mt-4 text-sm leading-6 text-slate-700">{analysis.summary}</p>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                          <div className="rounded-xl bg-emerald-50 p-4">
                            <h4 className="font-bold text-emerald-800">Strengths</h4>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-emerald-900">
                              {(analysis.strengths || []).map((item, index) => <li key={index}>{item}</li>)}
                            </ul>
                          </div>
                          <div className="rounded-xl bg-amber-50 p-4">
                            <h4 className="font-bold text-amber-800">Improvements</h4>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
                              {(analysis.improvements || []).map((item, index) => <li key={index}>{item}</li>)}
                            </ul>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <div className="rounded-xl border border-slate-200 p-4">
                            <h4 className="font-bold text-slate-800">Skills detected</h4>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {(analysis.skillsDetected || []).length ? analysis.skillsDetected.map((item, index) => (
                                <span key={index} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">{item}</span>
                              )) : <span className="text-sm text-slate-500">No skills detected.</span>}
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-200 p-4">
                            <h4 className="font-bold text-slate-800">Missing sections</h4>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                              {(analysis.missingSections || []).length
                                ? analysis.missingSections.map((item, index) => <li key={index}>{item}</li>)
                                : <li>No obvious missing sections identified.</li>}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>

                  <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <h3 className="text-lg font-bold text-slate-900">Previous analyses</h3>
                    <p className="mt-1 text-sm text-slate-500">Your saved resume review history.</p>
                    <div className="mt-4 space-y-3">
                      {analysisHistory.length === 0 && (
                        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No resume analyses yet. Upload your first PDF to get started.</p>
                      )}
                      {analysisHistory.map((item) => (
                        <button
                          key={item.analysisId}
                          type="button"
                          onClick={() => setCurrentAnalysis(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                            currentAnalysis?.analysisId === item.analysisId
                              ? "border-indigo-300 bg-indigo-50"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-800">{item.fileName}</span>
                            <span className="mt-1 block text-xs text-slate-500">
                              {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Saved analysis"}
                            </span>
                          </span>
                          <strong className="shrink-0 text-lg text-indigo-700">{item.score}</strong>
                        </button>
                      ))}
                    </div>
                  </aside>
                </div>
              )}

              {activeTab === "roadmap" && (
                <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
                  <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-bold tracking-wider text-indigo-600">PERSONALIZED PLAN</p>
                    <h2 className="mt-2 text-xl font-bold text-slate-900">Create your roadmap</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      The AI uses your saved skills, education, projects and career interests to shape the plan.
                    </p>
                    <form onSubmit={handleGenerateRoadmap} className="mt-5 space-y-4">
                      <div>
                        <label htmlFor="targetRole" className="mb-2 block text-sm font-semibold text-slate-700">Target role</label>
                        <input
                          id="targetRole"
                          value={targetRole}
                          onChange={(event) => setTargetRole(event.target.value)}
                          maxLength={150}
                          placeholder="e.g. Java Backend Developer"
                          className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                      <div>
                        <label htmlFor="durationWeeks" className="mb-2 block text-sm font-semibold text-slate-700">Plan duration</label>
                        <select
                          id="durationWeeks"
                          value={durationWeeks}
                          onChange={(event) => setDurationWeeks(Number(event.target.value))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-500"
                        >
                          {[4, 8, 12, 16].map((weeks) => <option key={weeks} value={weeks}>{weeks} weeks</option>)}
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={generating}
                        className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {generating ? "Building your roadmap..." : "Generate AI Roadmap"}
                      </button>
                    </form>

                    <div className="mt-6 border-t border-slate-100 pt-5">
                      <label htmlFor="savedRoadmaps" className="mb-2 block text-sm font-semibold text-slate-700">Saved roadmaps</label>
                      <select
                        id="savedRoadmaps"
                        value={activeRoadmap?.roadmapId || ""}
                        onChange={(event) => loadRoadmap(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"
                      >
                        {roadmaps.length === 0 && <option value="">No saved roadmaps</option>}
                        {roadmaps.map((item) => (
                          <option key={item.roadmapId} value={item.roadmapId}>
                            {item.targetRole} · {item.durationWeeks} weeks
                          </option>
                        ))}
                      </select>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                    {loadingRoadmap ? (
                      <p className="py-12 text-center text-sm text-slate-500">Loading roadmap...</p>
                    ) : activeRoadmap ? (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold tracking-wider text-indigo-600">YOUR LEARNING PATH</p>
                            <h2 className="mt-2 text-2xl font-bold text-slate-900">{activeRoadmap.targetRole}</h2>
                            <p className="mt-1 text-sm text-slate-500">{activeRoadmap.durationWeeks}-week plan</p>
                          </div>
                          <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">
                            {completedCount}/{tasks.length} tasks complete
                          </span>
                        </div>
                        <p className="mt-4 text-sm leading-6 text-slate-600">{activeRoadmap.overview}</p>
                        <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="mt-2 text-right text-xs font-semibold text-slate-500">{progress}% completed</p>

                        <div className="mt-6 space-y-5">
                          {Object.entries(groupedWeeks).sort(([a], [b]) => Number(a) - Number(b)).map(([week, group]) => (
                            <div key={week} className="rounded-xl border border-slate-200 p-4 sm:p-5">
                              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Week {week}</p>
                              <h3 className="mt-1 text-lg font-bold text-slate-900">{group.title}</h3>
                              <div className="mt-4 space-y-3">
                                {group.tasks.map((task) => (
                                  <label key={task.taskId} className="flex cursor-pointer gap-3 rounded-xl bg-slate-50 p-3 hover:bg-slate-100">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(task.completed)}
                                      disabled={updatingTaskId === task.taskId}
                                      onChange={() => handleTaskToggle(task)}
                                      className="mt-1 h-4 w-4 shrink-0 accent-indigo-600"
                                    />
                                    <span className="min-w-0">
                                      <span className={`block text-sm font-semibold ${task.completed ? "text-slate-400 line-through" : "text-slate-800"}`}>{task.title}</span>
                                      <span className="mt-1 block text-sm leading-5 text-slate-600">{task.description}</span>
                                    </span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex min-h-80 flex-col items-center justify-center text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-indigo-700">⌁</div>
                        <h3 className="mt-4 text-lg font-bold text-slate-900">Your roadmap starts here</h3>
                        <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                          Enter a target role and generate a learning plan matched to your current profile.
                        </p>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {activeTab === "progress" && (
                <div className="mx-auto max-w-4xl">
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
                    <p className="text-xs font-bold tracking-wider text-indigo-600">LEARNING TRACKER</p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900">My Progress</h2>
                    <p className="mt-2 text-sm text-slate-600">Track the tasks you have completed in your selected career roadmap.</p>

                    {activeRoadmap ? (
                      <>
                        <div className="mt-6 rounded-2xl bg-indigo-50 p-5">
                          <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-indigo-800">{activeRoadmap.targetRole}</p>
                              <p className="mt-1 text-xs text-indigo-600">{activeRoadmap.durationWeeks}-week learning plan</p>
                            </div>
                            <strong className="text-3xl text-indigo-700">{progress}%</strong>
                          </div>
                          <div className="mt-4 h-3 overflow-hidden rounded-full bg-white">
                            <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
                          </div>
                          <p className="mt-2 text-xs font-semibold text-indigo-700">{completedCount} of {tasks.length} tasks completed</p>
                        </div>

                        <div className="mt-6 grid gap-4 sm:grid-cols-3">
                          <div className="rounded-xl border border-slate-200 p-4">
                            <p className="text-xs text-slate-500">Total tasks</p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">{tasks.length}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200 p-4">
                            <p className="text-xs text-slate-500">Completed</p>
                            <p className="mt-1 text-2xl font-bold text-emerald-600">{completedCount}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200 p-4">
                            <p className="text-xs text-slate-500">Remaining</p>
                            <p className="mt-1 text-2xl font-bold text-amber-600">{tasks.length - completedCount}</p>
                          </div>
                        </div>

                        <div className="mt-6">
                          <label htmlFor="progressRoadmap" className="mb-2 block text-sm font-semibold text-slate-700">View progress for</label>
                          <select
                            id="progressRoadmap"
                            value={activeRoadmap.roadmapId}
                            onChange={(event) => loadRoadmap(event.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm sm:max-w-md"
                          >
                            {roadmaps.map((item) => (
                              <option key={item.roadmapId} value={item.roadmapId}>{item.targetRole}</option>
                            ))}
                          </select>
                        </div>
                      </>
                    ) : (
                      <div className="mt-6 rounded-xl bg-slate-50 p-6 text-center">
                        <p className="text-sm text-slate-600">You don't have a roadmap yet. Create one in the AI Career Roadmap tab to start tracking progress.</p>
                        <button type="button" onClick={() => setActiveTab("roadmap")} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">Create a roadmap</button>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </main>
      </section>
    </div>
  );
}

export default CareerHub;
