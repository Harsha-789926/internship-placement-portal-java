
import { useEffect, useState } from "react";
import BulkInterviewTools from "./components/BulkInterviewTools";
import NotificationBell from "./NotificationBell";
import {
  getCompanyJobs,
  getApplicationsByJob,
  getRecruiterAssessmentResults
} from "./services/api";

function RecruiterDashboard({
  company,
  onLogout,
  onPostJob,
  onManageJobs,
  onViewApplications,
  onAssessmentResults,
  onAptitudeTests,
  onManageInterview
}) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [interviewStudentNames, setInterviewStudentNames] = useState({});
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewError, setInterviewError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Assessment results state
  const [selectedAssessmentJobId, setSelectedAssessmentJobId] = useState("");
  const [assessmentResults, setAssessmentResults] = useState([]);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [assessmentError, setAssessmentError] = useState("");
  const [assessmentFetched, setAssessmentFetched] = useState(false);

  const verificationStatus = String(
    company?.verificationStatus || "Pending"
  ).toLowerCase();

  const isVerified = verificationStatus === "verified";

  const statusStyles = {
    verified: "bg-green-50 text-green-700",
    pending: "bg-amber-50 text-amber-700",
    rejected: "bg-red-50 text-red-700",
    suspended: "bg-slate-100 text-slate-700"
  };

  const statusLabels = {
    verified: "Verified",
    pending: "Pending Verification",
    rejected: "Rejected",
    suspended: "Suspended"
  };

  const badgeStyle =
    statusStyles[verificationStatus] ||
    "bg-slate-100 text-slate-700";

  const badgeLabel =
    statusLabels[verificationStatus] ||
    company?.verificationStatus ||
    "Pending Verification";

  // =====================================
  // HELPER FUNCTIONS
  // =====================================

  const getList = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.applications)) return data.applications;
    if (Array.isArray(data?.jobs)) return data.jobs;
    return [];
  };

  const getJobId = (job) => job.jobId ?? job.id;

  const getApplicationStatus = (application) =>
    String(application.status || "Applied").toLowerCase();

  const getStudentName = (application) =>
    application.studentName ||
    application.name ||
    application.student?.name ||
    "Student";

  const getStudentCgpa = (application) =>
    application.cgpa ??
    application.studentCgpa ??
    application.student?.cgpa ??
    null;

  const formatDate = (date) => {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const isJobOpen = (job) => {
    if (!job.deadline) return true;

    const deadline = new Date(job.deadline);
    deadline.setHours(23, 59, 59, 999);

    return deadline >= new Date();
  };

  const handlePostJob = () => {
    if (!isVerified) return;
    onPostJob?.();
  };

  // =====================================
  // RECRUITER ASSESSMENT RESULTS
  // =====================================

  const handleLoadAssessmentResults = async () => {
    if (!company?.companyId || !selectedAssessmentJobId) {
      setAssessmentError("Please select a job first.");
      return;
    }

    try {
      setAssessmentLoading(true);
      setAssessmentError("");
      setAssessmentFetched(false);

      const response = await getRecruiterAssessmentResults(
        company.companyId,
        selectedAssessmentJobId
      );

      setAssessmentResults(getList(response));
      setAssessmentFetched(true);
    } catch (err) {
      setAssessmentResults([]);
      setAssessmentError(
        err.message || "Unable to load assessment results."
      );
    } finally {
      setAssessmentLoading(false);
    }
  };

  const formatDateTime = (dateTime) => {
    if (!dateTime) return "—";

    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) return dateTime;

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // =====================================
  // RECRUITER INTERVIEW MANAGEMENT
  // =====================================

  const fetchCompanyInterviews = async () => {
    if (!jobs.length) {
      setInterviews([]);
      setInterviewError("");
      return;
    }

    try {
      setInterviewLoading(true);
      setInterviewError("");

      const responses = await Promise.all(
        jobs.map(async (job) => {
          const jobId = getJobId(job);
          const response = await fetch(
            `http://https://careerbridge-backend-f2ea.onrender.com/api/interviews/job/${jobId}`
          );

          if (!response.ok) {
            throw new Error(`Unable to load interviews for job ${jobId}.`);
          }

          return response.json();
        })
      );

      const allInterviews = responses.flatMap((response) => getList(response));
      allInterviews.sort((a, b) => {
        const dateA = new Date(a.interviewDateTime || 0).getTime();
        const dateB = new Date(b.interviewDateTime || 0).getTime();
        return dateA - dateB;
      });

      setInterviews(allInterviews);

      // Interview records contain student IDs; resolve names through the existing student API.
      const studentIds = [...new Set(
        allInterviews.map((item) => item.studentId).filter(Boolean).map(String)
      )];

      const nameEntries = await Promise.all(
        studentIds.map(async (studentId) => {
          try {
            const response = await fetch(`http://https://careerbridge-backend-f2ea.onrender.com/api/students/${studentId}`);
            if (!response.ok) return [studentId, `Student ${studentId}`];
            const student = await response.json();
            return [studentId, student.name || student.fullName || `Student ${studentId}`];
          } catch {
            return [studentId, `Student ${studentId}`];
          }
        })
      );

      setInterviewStudentNames(Object.fromEntries(nameEntries));
    } catch (err) {
      setInterviews([]);
      setInterviewError(err.message || "Unable to load interviews.");
    } finally {
      setInterviewLoading(false);
    }
  };

  const [interviewActionMessage, setInterviewActionMessage] = useState("");
  const [interviewActionError, setInterviewActionError] = useState("");
  const [updatingInterviewId, setUpdatingInterviewId] = useState(null);

  const updateInterviewResult = async (interviewId, result) => {
    if (!company?.companyId) {
      setInterviewActionError("Company information is unavailable.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to mark this interview as ${result}?`
    );
    if (!confirmed) return;

    try {
      setUpdatingInterviewId(interviewId);
      setInterviewActionMessage("");
      setInterviewActionError("");

      const response = await fetch(
        `http://https://careerbridge-backend-f2ea.onrender.com/api/interviews/${interviewId}/result`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recruiterCompanyId: company.companyId,
            result
          })
        }
      );

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.message || data?.error || "Unable to update interview result."
        );
      }

      setInterviewActionMessage(
        `Interview #${interviewId} marked ${result}.`
      );
      await fetchCompanyInterviews();
    } catch (err) {
      setInterviewActionError(err.message || "Unable to update interview result.");
    } finally {
      setUpdatingInterviewId(null);
    }
  };

  const cancelInterview = async (interviewId) => {
    if (!company?.companyId) {
      setInterviewActionError("Company information is unavailable.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this scheduled interview?"
    );
    if (!confirmed) return;

    try {
      setUpdatingInterviewId(interviewId);
      setInterviewActionMessage("");
      setInterviewActionError("");

      const response = await fetch(
        `http://https://careerbridge-backend-f2ea.onrender.com/api/interviews/${interviewId}/cancel`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recruiterCompanyId: company.companyId
          })
        }
      );

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.message || data?.error || "Unable to cancel interview."
        );
      }

      setInterviewActionMessage(`Interview #${interviewId} was cancelled.`);
      await fetchCompanyInterviews();
    } catch (err) {
      setInterviewActionError(err.message || "Unable to cancel interview.");
    } finally {
      setUpdatingInterviewId(null);
    }
  };

  const submittedAssessmentCount = assessmentResults.filter((result) =>
    String(result.assignmentStatus || "").toLowerCase() === "submitted"
  ).length;

  const assessmentAverage = assessmentResults.length > 0
    ? (
        assessmentResults.reduce(
          (total, result) => total + Number(result.percentage || 0),
          0
        ) / assessmentResults.length
      ).toFixed(2)
    : "0.00";

  // =====================================
  // FETCH COMPANY JOBS AND APPLICATIONS
  // =====================================

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      if (!company?.companyId) {
        setError("Company information is unavailable.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const jobsResponse = await getCompanyJobs(company.companyId);
        const companyJobs = getList(jobsResponse);

        if (!isMounted) return;

        setJobs(companyJobs);

        if (companyJobs.length === 0) {
          setApplications([]);
          return;
        }

        const applicationResponses = await Promise.allSettled(
          companyJobs.map((job) =>
            getApplicationsByJob(getJobId(job))
          )
        );

        if (!isMounted) return;

        const allApplications = applicationResponses.flatMap(
          (result) => {
            if (result.status !== "fulfilled") return [];
            return getList(result.value);
          }
        );

        setApplications(allApplications);

        const failedRequests = applicationResponses.filter(
          (result) => result.status === "rejected"
        ).length;

        if (failedRequests > 0) {
          setError(
            "Some application details could not be loaded. Job information is still available."
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Unable to load recruiter dashboard."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, [company?.companyId]);

  useEffect(() => {
    fetchCompanyInterviews();
    // The jobs array changes after company job data has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs]);

  // One row per application/student, even when the student has multiple interview rounds.
  const interviewCandidates = Object.values(
    interviews.reduce((grouped, interview) => {
      const applicationId = interview.applicationId;
      if (!applicationId) return grouped;

      if (!grouped[applicationId]) {
        const matchingJob = jobs.find(
          (job) => String(getJobId(job)) === String(interview.jobId)
        );
        grouped[applicationId] = {
          applicationId,
          studentId: interview.studentId,
          studentName:
            interviewStudentNames[String(interview.studentId)] ||
            `Student ${interview.studentId}`,
          role: matchingJob?.title || matchingJob?.jobTitle || `Job ${interview.jobId}`,
          jobId: interview.jobId,
          rounds: 0,
          latestInterview: interview
        };
      }

      grouped[applicationId].rounds += 1;
      const currentDate = new Date(interview.interviewDateTime || 0).getTime();
      const previousDate = new Date(
        grouped[applicationId].latestInterview.interviewDateTime || 0
      ).getTime();
      if (currentDate >= previousDate) {
        grouped[applicationId].latestInterview = interview;
      }
      return grouped;
    }, {})
  ).sort((a, b) => a.studentName.localeCompare(b.studentName));

  // =====================================
  // DASHBOARD STATISTICS
  // =====================================

  const activeJobs = jobs.filter(isJobOpen);
  const totalApplicants = applications.length;

  const shortlistedApplicants = applications.filter((application) =>
    getApplicationStatus(application).includes("shortlist")
  ).length;

  const selectedApplicants = applications.filter((application) =>
    getApplicationStatus(application).includes("selected")
  ).length;

  const interviewApplicants = applications.filter((application) =>
    getApplicationStatus(application).includes("interview")
  ).length;

  // =====================================
  // SEARCH
  // =====================================

  const filteredJobs = jobs.filter((job) =>
    String(job.title || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const filteredApplications = applications.filter((application) => {
    const studentName = getStudentName(application).toLowerCase();

    const jobTitle = String(
      application.jobTitle || application.job?.title || ""
    ).toLowerCase();

    return (
      studentName.includes(searchTerm.toLowerCase()) ||
      jobTitle.includes(searchTerm.toLowerCase())
    );
  });

  // =====================================
  // JOB APPLICATION COUNT
  // =====================================

  const getJobApplicationCount = (job) => {
    const jobId = getJobId(job);

    return applications.filter((application) => {
      const applicationJobId =
        application.jobId ??
        application.job?.jobId ??
        application.job?.id;

      return String(applicationJobId) === String(jobId);
    }).length;
  };

  // =====================================
  // APPLICATION STATUS BADGE
  // =====================================

  const getApplicationBadge = (status) => {
    const normalizedStatus = String(
      status || "Applied"
    ).toLowerCase();

    if (normalizedStatus.includes("selected")) {
      return "bg-green-50 text-green-700";
    }

    if (normalizedStatus.includes("shortlist")) {
      return "bg-indigo-50 text-indigo-700";
    }

    if (normalizedStatus.includes("reject")) {
      return "bg-red-50 text-red-700";
    }

    if (normalizedStatus.includes("interview")) {
      return "bg-purple-50 text-purple-700";
    }

    return "bg-amber-50 text-amber-700";
  };

  // =====================================
  // STATISTIC CARD
  // =====================================

  const StatCard = ({
    title,
    value,
    description,
    icon,
    iconStyle
  }) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "..." : value}
          </h3>

          <p className="mt-2 text-xs text-slate-500">
            {description}
          </p>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${iconStyle}`}>
          {icon}
        </div>
      </div>
    </div>
  );

  const navigationItems = [
    { label: "Overview", icon: "▦", action: null, href: "#overview" },
    { label: "Job Postings", icon: "▣", action: onManageJobs },
    { label: "Applicants", icon: "♙", action: onViewApplications },
    { label: "Aptitude Tests", icon: "▧", action: onAptitudeTests },
    { label: "Assessment Results", icon: "▤", action: onAssessmentResults },
    { label: "Interviews", icon: "▣", action: null, href: "#interviews" },
    { label: "Notifications", icon: "♧", action: null, href: "#notifications" }
  ];

  const handleNavigation = (item) => {
    setSidebarOpen(false);

    if (typeof item.action === "function") {
      item.action();
      return;
    }

    if (item.href) {
      window.location.hash = item.href.replace("#", "");
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800">
      {/* Sidebar backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm"
        />
      )}

      {/* Collapsible sidebar - same interaction as Student Dashboard */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-72 flex-col overflow-y-auto bg-white shadow-2xl transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-6">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-indigo-700">
              CareerBridge
            </h2>
            <p className="mt-1 text-xs text-slate-500">Recruiter workspace</p>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg px-3 py-2 text-xl text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <div className="flex-1 px-5 py-4">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigationItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavigation(item)}
                className={`flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                  item.label === "Overview"
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-lg text-indigo-600">
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto shrink-0 border-t border-slate-100 bg-white p-4">
          <div className="rounded-2xl bg-indigo-50 p-4">
            <p className="text-sm font-bold text-indigo-800">
              Keep hiring moving!
            </p>
            <p className="mt-1 text-xs leading-5 text-indigo-600">
              Manage opportunities, review candidates, and build your team.
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="mt-3 w-full rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            ↪ Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-h-screen w-full">
        {/* Header - same three-line menu interaction as Student Dashboard */}
        <header className="sticky top-0 z-30 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex w-full items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-4">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <span className="h-0.5 w-5 rounded bg-current" />
                <span className="h-0.5 w-5 rounded bg-current" />
                <span className="h-0.5 w-5 rounded bg-current" />
              </button>

              <div className="min-w-0">
                <h1 className="truncate text-xl font-extrabold tracking-tight text-indigo-700 sm:text-2xl">
                  CareerBridge
                </h1>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Internship & Placement Portal
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <NotificationBell
                role="RECRUITER"
                recipientId={company?.companyId}
              />

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-100 sm:px-3"
                title="Company Profile"
                aria-label="Open company profile"
                aria-expanded={profileOpen}
              >
                <div className="hidden text-right sm:block">
                  <p className="max-w-48 truncate text-sm font-bold text-slate-800">
                    {company?.companyName || "Recruiter"}
                  </p>
                  <p className="text-xs text-slate-500">Recruiter</p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                  {(company?.companyName || "R").charAt(0).toUpperCase()}
                </div>

                <span className="hidden text-xs text-slate-500 sm:block">▼</span>
              </button>

              {profileOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close profile menu"
                    onClick={() => setProfileOpen(false)}
                    className="fixed inset-0 z-30 cursor-default"
                  />

                  <div className="absolute right-0 top-14 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-100 bg-white p-5 shadow-xl">
                    <div className="border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
                          {(company?.companyName || "R").charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-slate-900">
                            {company?.companyName || "Recruiter"}
                          </h3>
                          <p className="truncate text-xs text-slate-500">
                            {company?.email || ""}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 py-4 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500">Company ID</span>
                        <span className="font-semibold text-slate-800">
                          {company?.companyId || "-"}
                        </span>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Email Address</p>
                        <p className="mt-1 break-words font-semibold text-slate-800">
                          {company?.email || "-"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Contact Number</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {company?.contactNo || "-"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Location</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {company?.location || "-"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Verification Status</p>
                        <span
                          className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badgeStyle}`}
                        >
                          {badgeLabel}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={onLogout}
                        className="w-full rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
          {/* OVERVIEW HEADER */}
          <section
            id="overview"
            className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-bold tracking-widest text-indigo-600">
                RECRUITER PORTAL
              </p>

              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 md:text-4xl">
                Hiring Overview
              </h2>

              <p className="mt-2 text-slate-500">
                Welcome, {company?.companyName || "Recruiter"}! Manage your hiring activities.
              </p>
            </div>

            <button
              type="button"
              onClick={handlePostJob}
              disabled={!isVerified}
              className={`rounded-xl px-6 py-3 font-semibold shadow-sm transition ${
                isVerified
                  ? "bg-indigo-600 text-white hover:bg-indigo-700"
                  : "cursor-not-allowed bg-slate-200 text-slate-500"
              }`}
            >
              + Post a Job
            </button>
          </section>

          {/* VERIFICATION NOTICE */}
          {!isVerified && (
            <section
              className={`mb-8 rounded-2xl border p-5 ${
                verificationStatus === "rejected"
                  ? "border-red-200 bg-red-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <h2
                className={`font-bold ${
                  verificationStatus === "rejected"
                    ? "text-red-800"
                    : "text-amber-800"
                }`}
              >
                {verificationStatus === "rejected"
                  ? "Company Verification Rejected"
                  : verificationStatus === "suspended"
                  ? "Company Account Suspended"
                  : "Company Verification Pending"}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {verificationStatus === "rejected"
                  ? "Your company verification was rejected. Please contact the administrator."
                  : verificationStatus === "suspended"
                  ? "Your company account is suspended. Please contact the administrator."
                  : "Your company profile is awaiting administrator verification. You can view your dashboard, but job posting is available only after administrator verification."}
              </p>
            </section>
          )}

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
              {error}
            </div>
          )}

          {/* STATISTICS */}
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Active Jobs"
              value={activeJobs.length}
              description="Currently open opportunities"
              icon="▣"
              iconStyle="bg-indigo-50 text-indigo-700"
            />

            <StatCard
              title="Total Applicants"
              value={totalApplicants}
              description="Applications received"
              icon="♙"
              iconStyle="bg-blue-50 text-blue-700"
            />

            <StatCard
              title="Shortlisted"
              value={shortlistedApplicants}
              description="Candidates shortlisted"
              icon="✓"
              iconStyle="bg-purple-50 text-purple-700"
            />

            <StatCard
              title="Selected"
              value={selectedApplicants}
              description="Candidates selected"
              icon="★"
              iconStyle="bg-green-50 text-green-700"
            />
          </section>

          {/* JOBS AND HIRING FUNNEL */}
          <section className="mt-8 grid items-start gap-6 xl:grid-cols-3">
            {/* ACTIVE JOB POSTINGS */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
              <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Active Job Postings
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your company's job opportunities
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onManageJobs}
                  className="self-start text-sm font-semibold text-indigo-600 hover:text-indigo-800 sm:self-auto"
                >
                  Manage Jobs →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Job Title</th>
                      <th className="px-4 py-4">Applicants</th>
                      <th className="px-4 py-4">Deadline</th>
                      <th className="px-4 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan="4" className="px-6 py-10 text-center text-slate-500">
                          Loading job postings...
                        </td>
                      </tr>
                    ) : filteredJobs.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="px-6 py-10 text-center text-slate-500">
                          No job postings found.
                        </td>
                      </tr>
                    ) : (
                      filteredJobs.slice(0, 6).map((job) => (
                        <tr key={getJobId(job)} className="transition hover:bg-slate-50">
                          <td className="px-6 py-5">
                            <p className="font-semibold text-slate-800">
                              {job.title || "Untitled Job"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Job ID: {getJobId(job)}
                            </p>
                          </td>

                          <td className="px-4 py-5 font-medium text-slate-700">
                            {getJobApplicationCount(job)}
                          </td>

                          <td className="px-4 py-5 text-sm text-slate-600">
                            {formatDate(job.deadline)}
                          </td>

                          <td className="px-4 py-5">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                isJobOpen(job)
                                  ? "bg-green-50 text-green-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isJobOpen(job) ? "Open" : "Expired"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {!loading && jobs.length > 6 && (
                <div className="border-t border-slate-100 px-6 py-4 text-center">
                  <button
                    type="button"
                    onClick={onManageJobs}
                    className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    View all {jobs.length} jobs
                  </button>
                </div>
              )}
            </div>

            {/* HIRING FUNNEL */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-6 py-5">
                <h2 className="text-xl font-bold text-slate-900">
                  Hiring Funnel
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Application status overview
                </p>
              </div>

              <div className="space-y-6 p-6">
                {[
                  { label: "Applied", value: totalApplicants, color: "bg-indigo-600" },
                  { label: "Shortlisted", value: shortlistedApplicants, color: "bg-blue-600" },
                  { label: "Interview", value: interviewApplicants, color: "bg-purple-600" },
                  { label: "Selected", value: selectedApplicants, color: "bg-green-600" }
                ].map((item) => {
                  const percentage =
                    totalApplicants > 0
                      ? Math.round((item.value / totalApplicants) * 100)
                      : 0;

                  return (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">
                          {item.label}
                        </span>
                        <span className="text-sm font-semibold text-slate-600">
                          {item.value} · {percentage}%
                        </span>
                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${item.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}

                <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
                  Statistics are calculated from application statuses returned by the backend.
                </p>
              </div>
            </div>
          </section>

          {/* INTERVIEW MANAGEMENT */}
          <section
            id="interviews"
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Interview Management
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  View all interviews scheduled for your company's jobs.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchCompanyInterviews}
                disabled={interviewLoading}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {interviewLoading ? "Refreshing..." : "Refresh Interviews"}
              </button>
            </div>

            <BulkInterviewTools company={company} jobs={jobs} onChanged={async () => { await fetchCompanyInterviews(); }} />

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-indigo-50 p-4">
                <p className="text-sm text-indigo-600">Total Interviews</p>
                <h3 className="mt-1 text-2xl font-bold text-indigo-800">
                  {interviews.length}
                </h3>
              </div>

              <div className="rounded-xl bg-amber-50 p-4">
                <p className="text-sm text-amber-600">Scheduled</p>
                <h3 className="mt-1 text-2xl font-bold text-amber-800">
                  {interviews.filter((interview) =>
                    String(interview.status || "").toLowerCase() === "scheduled"
                  ).length}
                </h3>
              </div>

              <div className="rounded-xl bg-green-50 p-4">
                <p className="text-sm text-green-600">Completed</p>
                <h3 className="mt-1 text-2xl font-bold text-green-800">
                  {interviews.filter((interview) =>
                    String(interview.status || "").toLowerCase() === "completed"
                  ).length}
                </h3>
              </div>
            </div>

            {interviewActionMessage && (
              <p className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                {interviewActionMessage}
              </p>
            )}

            {interviewActionError && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {interviewActionError}
              </p>
            )}

            {interviewError && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {interviewError}
              </p>
            )}

            {interviewLoading ? (
              <p className="py-8 text-center text-slate-500">
                Loading interviews...
              </p>
            ) : interviews.length === 0 ? (
              <p className="py-8 text-center text-slate-500">
                No interviews have been scheduled yet.
              </p>
            ) : interviewCandidates.length === 0 ? (
              <p className="py-8 text-center text-slate-500">
                No students have scheduled interviews yet.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Job Role</th>
                      <th className="px-4 py-3">Rounds</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {interviewCandidates.map((candidate) => (
                      <tr key={candidate.applicationId} className="transition hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-slate-900">{candidate.studentName}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            ID: {candidate.studentId} · App: {candidate.applicationId}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-slate-700">{candidate.role}</p>
                          <p className="mt-0.5 text-xs text-slate-500">Job ID: {candidate.jobId}</p>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {candidate.rounds} {candidate.rounds === 1 ? "round" : "rounds"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                            {candidate.latestInterview?.status || "Unknown"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onManageInterview?.(candidate.applicationId)}
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* NOTIFICATIONS */}
          <section
            id="notifications"
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-bold text-slate-900">Notifications</h2>
            <p className="mt-2 text-sm text-slate-500">
              Notifications will appear here when the notification functionality is connected.
            </p>
          </section>

          <footer className="py-8 text-center text-sm text-slate-400">
            CareerBridge Recruiter Portal
          </footer>
        </main>
      </div>
    </div>
  );
}

export default RecruiterDashboard;
