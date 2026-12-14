import { useEffect, useState } from "react";

const API_BASE = "http://https://careerbridge-backend-f2ea.onrender.com/api";

function formatDateTime(value) {
  if (!value) return "Not available";
  let date;
  if (Array.isArray(value)) {
    date = new Date(value[0], value[1] - 1, value[2], value[3] || 0, value[4] || 0, value[5] || 0);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function RecruiterInterviewDetails({ applicationId, company, onBack }) {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);

  async function loadInterviews() {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(`${API_BASE}/interviews/application/${applicationId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || data.message || "Unable to load interview details.");
      const rows = Array.isArray(data) ? data : [];
      rows.sort((a, b) => Number(a.roundNumber || 0) - Number(b.roundNumber || 0));
      setInterviews(rows);
    } catch (err) {
      setError(err.message || "Unable to load interview details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInterviews();
  }, [applicationId]);

  async function updateResult(interviewId, result) {
    if (!company?.companyId) {
      setError("Recruiter company information is unavailable.");
      return;
    }
    if (!window.confirm(`Mark this interview as ${result}?`)) return;
    setBusyId(interviewId);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_BASE}/interviews/${interviewId}/result`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recruiterCompanyId: company.companyId, result })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || data.message || "Unable to update interview result.");
      setNotice(`Interview #${interviewId} marked ${result}.`);
      await loadInterviews();
    } catch (err) {
      setError(err.message || "Unable to update interview result.");
    } finally {
      setBusyId(null);
    }
  }

  async function cancelInterview(interviewId) {
    if (!company?.companyId) {
      setError("Recruiter company information is unavailable.");
      return;
    }
    if (!window.confirm("Cancel this scheduled interview?")) return;
    setBusyId(interviewId);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_BASE}/interviews/${interviewId}/cancel`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recruiterCompanyId: company.companyId })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || data.message || "Unable to cancel interview.");
      setNotice(`Interview #${interviewId} cancelled.`);
      await loadInterviews();
    } catch (err) {
      setError(err.message || "Unable to cancel interview.");
    } finally {
      setBusyId(null);
    }
  }

  const first = interviews[0];
  const scheduledCount = interviews.filter(x => String(x.status || "").toLowerCase() === "scheduled").length;
  const completedCount = interviews.filter(x => String(x.status || "").toLowerCase() === "completed").length;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <button onClick={onBack} className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
          ← Back to Recruiter Dashboard
        </button>

        <section className="rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-600 p-7 text-white shadow-lg">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-100">Recruiter Portal · Student Interview Management</p>
          <h1 className="mt-3 text-3xl font-extrabold">Manage Student</h1>
          <p className="mt-2 text-indigo-100">Application ID: {applicationId}</p>
          {first && (
            <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-indigo-100">
              <span>Student ID: {first.studentId}</span>
              <span>Job ID: {first.jobId}</span>
            </div>
          )}
        </section>

        {notice && <p className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">{notice}</p>}
        {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {loading ? (
          <div className="mt-6 rounded-2xl bg-white p-10 text-center text-slate-500">Loading student interviews...</div>
        ) : interviews.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-white p-10 text-center text-slate-500">No interview records found for this application.</div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <Summary label="Total Interviews" value={interviews.length} />
              <Summary label="Scheduled" value={scheduledCount} />
              <Summary label="Completed" value={completedCount} />
            </div>

            <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900">Student & Application</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Info label="Student ID" value={first?.studentId} />
                <Info label="Application ID" value={applicationId} />
                <Info label="Job ID" value={first?.jobId} />
                <Info label="Recruiter Company" value={company?.companyName || company?.name || "Your company"} />
              </div>
            </section>

            <section className="mt-7">
              <h2 className="text-xl font-extrabold text-slate-900">Interview Rounds</h2>
              <p className="mt-1 text-sm text-slate-500">Review each round and update its result.</p>
              <div className="mt-5 space-y-5">
                {interviews.map(interview => (
                  <article key={interview.interviewId} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Round {interview.roundNumber || "—"}</p>
                        <h3 className="mt-1 text-xl font-extrabold text-slate-900">{interview.roundName || "Interview"}</h3>
                        <p className="mt-1 text-sm text-slate-500">Interview ID: {interview.interviewId}</p>
                      </div>
                      <div className="flex gap-2">
                        <span className="h-fit rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">{interview.status || "Unknown"}</span>
                        <span className="h-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">{interview.result || "Pending"}</span>
                      </div>
                    </div>
                    <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                      <Info label="Start" value={formatDateTime(interview.interviewDateTime)} />
                      <Info label="End" value={formatDateTime(interview.interviewEndDateTime)} />
                      <Info label="Mode" value={interview.interviewMode} />
                      <Info label={String(interview.interviewMode || "").toLowerCase() === "online" ? "Meeting Link" : "Venue"} value={interview.meetingLink || interview.location} />
                    </div>
                    {interview.instructions && <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700"><strong>Instructions:</strong> {interview.instructions}</p>}
                    {String(interview.status || "").toLowerCase() === "scheduled" && (
                      <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                        <button disabled={busyId === interview.interviewId} onClick={() => updateResult(interview.interviewId, "Passed")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50">Mark Passed</button>
                        <button disabled={busyId === interview.interviewId} onClick={() => updateResult(interview.interviewId, "Failed")} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">Mark Failed</button>
                        <button disabled={busyId === interview.interviewId} onClick={() => cancelInterview(interview.interviewId)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel Interview</button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Summary({ label, value }) {
  return <div className="rounded-xl bg-indigo-50 p-4"><p className="text-sm text-indigo-600">{label}</p><p className="mt-1 text-2xl font-bold text-indigo-800">{value}</p></div>;
}

function Info({ label, value }) {
  return <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 break-all font-semibold text-slate-800">{value || "Not provided"}</p></div>;
}
