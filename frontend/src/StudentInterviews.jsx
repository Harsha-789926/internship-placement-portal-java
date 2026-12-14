import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://https://careerbridge-backend-f2ea.onrender.com/api";

const formatDateTime = (value) => {
  if (!value) return "Not scheduled";
  let date;
  if (Array.isArray(value)) {
    const [year, month, day, hour = 0, minute = 0, second = 0] = value;
    date = new Date(year, month - 1, day, hour, minute, second);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
};

function StudentInterviews({ student, onBack, onViewRounds }) {
  const [interviews, setInterviews] = useState([]);
  const [jobs, setJobs] = useState({});
  const [companies, setCompanies] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const studentId = student?.studentId;

  const loadInterviews = async () => {
    if (!studentId) {
      setError("Student information is unavailable. Please sign in again.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/interviews/student/${studentId}`);
      if (!response.ok) throw new Error("Unable to load your interview schedules.");
      const data = await response.json();
      const list = Array.isArray(data) ? data : [];
      setInterviews(list);

      const jobIds = [...new Set(list.map((item) => item.jobId).filter(Boolean))];
      const jobEntries = await Promise.all(jobIds.map(async (jobId) => {
        try {
          const jobResponse = await fetch(`${API_BASE}/jobs/${jobId}`);
          if (!jobResponse.ok) return [jobId, null];
          const job = await jobResponse.json();
          return [jobId, job];
        } catch {
          return [jobId, null];
        }
      }));
      const jobMap = Object.fromEntries(jobEntries);
      setJobs(jobMap);

      const companyIds = [...new Set(jobEntries.map(([, job]) => job?.companyId).filter(Boolean))];
      const companyEntries = await Promise.all(companyIds.map(async (companyId) => {
        try {
          const companyResponse = await fetch(`${API_BASE}/companies/${companyId}`);
          if (!companyResponse.ok) return [companyId, null];
          return [companyId, await companyResponse.json()];
        } catch {
          return [companyId, null];
        }
      }));
      setCompanies(Object.fromEntries(companyEntries));
    } catch (err) {
      setError(err.message || "Unable to load your interview schedules.");
      setInterviews([]);
      setJobs({});
      setCompanies({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInterviews(); }, [studentId]);

  const applicationGroups = useMemo(() => {
    const grouped = new Map();
    interviews.forEach((interview) => {
      const key = interview.applicationId;
      if (key === null || key === undefined) return;
      if (!grouped.has(String(key))) grouped.set(String(key), []);
      grouped.get(String(key)).push(interview);
    });
    return [...grouped.entries()].map(([applicationId, rounds]) => {
      const ordered = [...rounds].sort((a, b) => {
        const aTime = new Date(Array.isArray(a.interviewDateTime)
          ? new Date(a.interviewDateTime[0], a.interviewDateTime[1]-1, a.interviewDateTime[2], a.interviewDateTime[3]||0, a.interviewDateTime[4]||0)
          : a.interviewDateTime).getTime();
        const bTime = new Date(Array.isArray(b.interviewDateTime)
          ? new Date(b.interviewDateTime[0], b.interviewDateTime[1]-1, b.interviewDateTime[2], b.interviewDateTime[3]||0, b.interviewDateTime[4]||0)
          : b.interviewDateTime).getTime();
        return aTime - bTime;
      });
      const first = ordered[0];
      const job = jobs[first?.jobId];
      const company = companies[job?.companyId];
      const upcoming = ordered.find((round) => {
        const status = String(round.status || "").toLowerCase();
        return status === "scheduled" && new Date(Array.isArray(round.interviewDateTime)
          ? new Date(round.interviewDateTime[0], round.interviewDateTime[1]-1, round.interviewDateTime[2], round.interviewDateTime[3]||0, round.interviewDateTime[4]||0)
          : round.interviewDateTime).getTime() >= Date.now();
      });
      const nextRound = upcoming || ordered[0];
      return {
        applicationId,
        rounds: ordered,
        jobTitle: job?.title || job?.jobTitle || `Job application #${applicationId}`,
        companyName: company?.companyName || company?.name || company?.company_name || `Company #${job?.companyId ?? "Not available"}`,
        nextRound
      };
    }).sort((a, b) => {
      const ta = new Date(Array.isArray(a.nextRound?.interviewDateTime)
        ? new Date(a.nextRound.interviewDateTime[0], a.nextRound.interviewDateTime[1]-1, a.nextRound.interviewDateTime[2], a.nextRound.interviewDateTime[3]||0, a.nextRound.interviewDateTime[4]||0)
        : a.nextRound?.interviewDateTime).getTime();
      const tb = new Date(Array.isArray(b.nextRound?.interviewDateTime)
        ? new Date(b.nextRound.interviewDateTime[0], b.nextRound.interviewDateTime[1]-1, b.nextRound.interviewDateTime[2], b.nextRound.interviewDateTime[3]||0, b.nextRound.interviewDateTime[4]||0)
        : b.nextRound?.interviewDateTime).getTime();
      return ta - tb;
    });
  }, [interviews, jobs, companies]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">CareerBridge · Student</p>
            <h1 className="mt-2 text-3xl font-extrabold">My Interviews</h1>
            <p className="mt-2 text-slate-500">All companies and job applications where interviews have been scheduled.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={onBack} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-100">← Dashboard</button>
            <button onClick={loadInterviews} disabled={loading} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{loading ? "Refreshing..." : "↻ Refresh"}</button>
          </div>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-slate-400">COMPANIES / APPLICATIONS</p>
            <p className="mt-2 text-3xl font-extrabold text-indigo-700">{loading ? "—" : applicationGroups.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-slate-400">TOTAL INTERVIEW ROUNDS</p>
            <p className="mt-2 text-3xl font-extrabold text-indigo-700">{loading ? "—" : interviews.length}</p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">Loading your interviews...</div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">{error}</div>
        ) : applicationGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="text-4xl">◷</div>
            <h2 className="mt-3 text-lg font-bold">No interviews scheduled yet</h2>
            <p className="mt-2 text-sm text-slate-500">When a recruiter schedules an interview for one of your applications, it will appear here.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-4 font-bold">Company</th>
                    <th className="px-5 py-4 font-bold">Job Role</th>
                    <th className="px-5 py-4 font-bold">Application</th>
                    <th className="px-5 py-4 font-bold">Next Interview</th>
                    <th className="px-5 py-4 font-bold">Status</th>
                    <th className="px-5 py-4 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applicationGroups.map((group) => (
                    <tr key={group.applicationId} className="transition hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">{group.companyName}</p>
                        <p className="mt-1 text-xs text-slate-500">{group.rounds.length} interview round{group.rounds.length === 1 ? "" : "s"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-medium text-indigo-700">{group.jobTitle}</span>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">#{group.applicationId}</td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-800">{formatDateTime(group.nextRound?.interviewDateTime)}</p>
                        <p className="mt-1 text-xs text-slate-500">{group.nextRound?.roundName || "Interview"} · Round {group.nextRound?.roundNumber || "—"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{group.nextRound?.status || "Scheduled"}</span>
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">Result: {group.nextRound?.result || "Pending"}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => onViewRounds(group.applicationId)}
                          className="whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700"
                        >
                          View Rounds
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentInterviews;
