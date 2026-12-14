
import { useEffect, useState } from "react";

const API_BASE = "http://https://careerbridge-backend-f2ea.onrender.com/api";

function formatDateTime(value) {
  if (!value) return "Not available";

  let date;

  // Supports Spring LocalDateTime array format.
  if (Array.isArray(value)) {
    date = new Date(
      value[0],
      value[1] - 1,
      value[2],
      value[3] || 0,
      value[4] || 0,
      value[5] || 0
    );
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function InterviewDetails({ applicationId, student, onBack }) {
  const [interviews, setInterviews] = useState([]);
  const [studentProfile, setStudentProfile] = useState(student || null);
  const [job, setJob] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDetails();
  }, [applicationId]);

  const loadDetails = async () => {
    try {
      setLoading(true);
      setError("");

      if (student?.studentId) {
        try {
          const studentResponse = await fetch(`${API_BASE}/students/${student.studentId}`);
          if (studentResponse.ok) {
            setStudentProfile(await studentResponse.json());
          }
        } catch (studentError) {
          console.warn("Unable to refresh student profile:", studentError);
        }
      }

      const interviewResponse = await fetch(
        `${API_BASE}/interviews/application/${applicationId}`
      );

      if (!interviewResponse.ok) {
        throw new Error("Unable to load interview details.");
      }

      const interviewData = await interviewResponse.json();

      const sortedInterviews = (Array.isArray(interviewData)
        ? interviewData
        : []
      ).sort((a, b) => {
        const roundA = Number(a.roundNumber || 0);
        const roundB = Number(b.roundNumber || 0);
        return roundA - roundB;
      });

      setInterviews(sortedInterviews);

      if (sortedInterviews.length > 0) {
        const jobId = sortedInterviews[0].jobId;

        const jobResponse = await fetch(`${API_BASE}/jobs/${jobId}`);

        if (jobResponse.ok) {
          const jobData = await jobResponse.json();
          setJob(jobData);

          if (jobData.companyId) {
            const companyResponse = await fetch(
              `${API_BASE}/companies/${jobData.companyId}`
            );

            if (companyResponse.ok) {
              setCompany(await companyResponse.json());
            }
          }
        }
      }
    } catch (err) {
      console.error("Interview details error:", err);
      setError(err.message || "Unable to load interview details.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyle = (status) => {
    const value = String(status || "").toLowerCase();

    if (value === "scheduled") return "bg-blue-100 text-blue-700";
    if (value === "completed") return "bg-emerald-100 text-emerald-700";
    if (value === "cancelled") return "bg-red-100 text-red-700";

    return "bg-slate-100 text-slate-700";
  };

  const getResultStyle = (result) => {
    const value = String(result || "").toLowerCase();

    if (value === "passed") return "bg-emerald-100 text-emerald-700";
    if (value === "failed") return "bg-red-100 text-red-700";

    return "bg-amber-100 text-amber-700";
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          ← Back to Dashboard
        </button>

        <section className="rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-600 p-7 text-white shadow-lg">
          <p className="text-sm font-semibold text-indigo-100">
            CAREERBRIDGE · INTERVIEW DETAILS
          </p>

          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Your Interview Journey
          </h1>

          <p className="mt-2 text-sm text-indigo-100">
            View all interview rounds for this job application.
          </p>
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">Student Information</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Student Name</p>
              <p className="mt-1 font-semibold">{studentProfile?.name || "Not available"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Student ID</p>
              <p className="mt-1 font-semibold">{studentProfile?.studentId || "Not available"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Email</p>
              <p className="mt-1 break-all font-semibold">{studentProfile?.email || "Not available"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">CGPA</p>
              <p className="mt-1 font-semibold">{studentProfile?.cgpa ?? "Not available"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Branch ID</p>
              <p className="mt-1 font-semibold">{studentProfile?.branchId ?? "Not assigned"}</p>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="mt-6 rounded-2xl bg-white p-10 text-center text-slate-500 shadow-sm">
            Loading interview details...
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
            {error}
          </div>
        ) : interviews.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-white p-10 text-center shadow-sm">
            No interview rounds found for this application.
          </div>
        ) : (
          <>
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">Application Information</h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Company
                  </p>
                  <p className="mt-1 font-bold">
                    {company?.companyName ||
                      company?.name ||
                      "Company information unavailable"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Job Role
                  </p>
                  <p className="mt-1 font-bold">
                    {job?.title || "Job information unavailable"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Application ID
                  </p>
                  <p className="mt-1 font-semibold">{applicationId}</p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Total Interview Rounds
                  </p>
                  <p className="mt-1 font-semibold">{interviews.length}</p>
                </div>
              </div>
            </section>

            <section className="mt-7">
              <h2 className="text-xl font-extrabold">Interview Rounds</h2>
              <p className="mt-1 text-sm text-slate-500">
                Your interview history, arranged by round number.
              </p>

              <div className="mt-5 space-y-5">
                {interviews.map((interview) => {
                  const online =
                    String(interview.interviewMode || "").toLowerCase() ===
                    "online";

                  return (
                    <article
                      key={interview.interviewId}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                            Round {interview.roundNumber || ""}
                          </p>

                          <h3 className="mt-1 text-xl font-extrabold">
                            {interview.roundName || "Interview"}
                          </h3>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`h-fit rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                              interview.status
                            )}`}
                          >
                            {interview.status || "Not available"}
                          </span>

                          <span
                            className={`h-fit rounded-full px-3 py-1.5 text-xs font-bold ${getResultStyle(
                              interview.result
                            )}`}
                          >
                            {interview.result || "Pending"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-6 grid gap-5 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-400">
                            Start Date & Time
                          </p>
                          <p className="mt-1 font-semibold">
                            {formatDateTime(interview.interviewDateTime)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-400">
                            End Date & Time
                          </p>
                          <p className="mt-1 font-semibold">
                            {formatDateTime(interview.interviewEndDateTime)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-400">
                            Interview Mode
                          </p>
                          <p className="mt-1 font-semibold">
                            {interview.interviewMode || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-400">
                            {online ? "Meeting Link" : "Venue"}
                          </p>

                          {online && interview.meetingLink ? (
                            <a
                              href={interview.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 block break-all font-semibold text-indigo-700 underline"
                            >
                              Join Interview
                            </a>
                          ) : (
                            <p className="mt-1 break-words font-semibold">
                              {interview.location || "Not provided"}
                            </p>
                          )}
                        </div>
                      </div>

                      {interview.instructions && (
                        <div className="mt-5 rounded-xl bg-slate-50 p-4">
                          <p className="text-xs font-bold uppercase text-slate-400">
                            Instructions
                          </p>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                            {interview.instructions}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default InterviewDetails;
