
import { useEffect, useState } from "react";
import NotificationBell from "./NotificationBell";
import CareerBridgeChatbot from "./CareerBridgeChatbot";
import CareerHub from "./CareerHub";

const API_BASE = "http://https://careerbridge-backend-f2ea.onrender.com/api";

const formatInterviewDateTime = (value) => {
  if (!value) return "Not available";

  // Spring may serialize LocalDateTime as either an ISO string
  // or [year, month, day, hour, minute, second, nanosecond].
  let date;

  if (Array.isArray(value)) {
    const [year, month, day, hour = 0, minute = 0, second = 0] = value;
    date = new Date(year, month - 1, day, hour, minute, second);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function StudentDashboard({
  student,
  onLogout,
  onBrowseJobs,
  onMyApplications,
  onEducation,
  onMySkills,
  onMyProjects,
  onMyCareerInterests,
  onEditProfile,
  onViewInterviewDetails,
  onViewAllAptitudeResults,
}) {
  const [profile, setProfile] = useState(student || {});
  const [branchName, setBranchName] = useState("Loading...");
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [interviewsLoading, setInterviewsLoading] = useState(true);
  const [interviewsError, setInterviewsError] = useState("");
  const [aptitudeResults, setAptitudeResults] = useState([]);
  const [aptitudeResultsLoading, setAptitudeResultsLoading] = useState(true);
  const [educationRecords, setEducationRecords] = useState([]);
  const [studentSkills, setStudentSkills] = useState([]);
  const [studentProjects, setStudentProjects] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState("");
  const [applyingJobId, setApplyingJobId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileCompletionOpen, setProfileCompletionOpen] = useState(false);
  const [careerHubOpen, setCareerHubOpen] = useState(false);

  const studentId = student?.studentId;

  useEffect(() => {
    if (!studentId) return;

    fetchProfile();
    fetchBranchName();
    fetchApplications();
    fetchInterviews();
    fetchAptitudeResults();
    fetchProfileCompletionData();
    loadRecommendations();
  }, [studentId]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API_BASE}/students/${studentId}`);
      if (response.ok) {
        setProfile(await response.json());
      }
    } catch (error) {
      console.error("Unable to load student profile:", error);
    }
  };

  const fetchBranchName = async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/branches`);

      if (!response.ok) {
        setBranchName("Not available");
        return;
      }

      const branches = await response.json();
      const branch = branches.find(
        (item) => Number(item.branchId) === Number(student?.branchId)
      );

      setBranchName(branch?.branchName || "Not available");
    } catch (error) {
      console.error("Unable to load branch name:", error);
      setBranchName("Not available");
    }
  };

  const fetchApplications = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/applications/student/${studentId}`
      );

      if (response.ok) {
        const data = await response.json();
        setApplications(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Unable to load applications:", error);
    }
  };

  const fetchInterviews = async () => {
    try {
      setInterviewsLoading(true);
      setInterviewsError("");

      const response = await fetch(
        `${API_BASE}/interviews/student/${studentId}`
      );

      if (!response.ok) {
        throw new Error("Unable to load interview schedules.");
      }

      const data = await response.json();
      setInterviews(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Unable to load student interviews:", error);
      setInterviewsError(error.message || "Unable to load interview schedules.");
      setInterviews([]);
    } finally {
      setInterviewsLoading(false);
    }
  };

  const fetchAptitudeResults = async () => {
    try {
      setAptitudeResultsLoading(true);
      const assignmentsResponse = await fetch(
        `${API_BASE}/aptitude-assignments/student/${studentId}`
      );

      if (!assignmentsResponse.ok) {
        setAptitudeResults([]);
        return;
      }

      const assignments = await assignmentsResponse.json();
      const completedAssignments = (Array.isArray(assignments) ? assignments : [])
        .filter((item) => String(item.assignmentStatus || "").toLowerCase() === "submitted");

      const results = await Promise.all(completedAssignments.map(async (assignment) => {
        try {
          const [resultResponse, testResponse] = await Promise.all([
            fetch(`${API_BASE}/aptitude-assignments/student/${studentId}/${assignment.assignmentId}/result`),
            fetch(`${API_BASE}/aptitude-tests/${assignment.testId}`),
          ]);

          if (!resultResponse.ok) return null;
          const result = await resultResponse.json();
          let test = null;
          if (testResponse.ok) test = await testResponse.json();

          return {
            ...result,
            assignmentId: assignment.assignmentId,
            testTitle: test?.testTitle || `Aptitude Test #${assignment.testId}`,
            submittedAt: assignment.submittedAt,
          };
        } catch (error) {
          console.error("Unable to load an aptitude result:", error);
          return null;
        }
      }));

      setAptitudeResults(results.filter(Boolean));
    } catch (error) {
      console.error("Unable to load aptitude results:", error);
      setAptitudeResults([]);
    } finally {
      setAptitudeResultsLoading(false);
    }
  };

  const fetchProfileCompletionData = async () => {
    try {
      const [educationResponse, skillsResponse, projectsResponse] =
        await Promise.all([
          fetch(`${API_BASE}/education/student/${studentId}`),
          fetch(`${API_BASE}/student-skills/student/${studentId}`),
          fetch(`${API_BASE}/projects/student/${studentId}`),
        ]);

      if (educationResponse.ok) {
        const data = await educationResponse.json();
        setEducationRecords(Array.isArray(data) ? data : []);
      } else {
        setEducationRecords([]);
      }

      if (skillsResponse.ok) {
        const data = await skillsResponse.json();
        setStudentSkills(Array.isArray(data) ? data : []);
      } else {
        setStudentSkills([]);
      }

      if (projectsResponse.ok) {
        const data = await projectsResponse.json();
        setStudentProjects(Array.isArray(data) ? data : []);
      } else {
        setStudentProjects([]);
      }
    } catch (error) {
      console.error("Unable to load profile completion data:", error);
    }
  };

  const loadRecommendations = async () => {
    try {
      setRecommendationsLoading(true);
      setRecommendationsError("");

      const response = await fetch(
        `${API_BASE}/recommendations/student/${studentId}`
      );

      if (!response.ok) {
        throw new Error("Unable to load job recommendations.");
      }

      const data = await response.json();
      setRecommendations(Array.isArray(data) ? data : []);
    } catch (error) {
      setRecommendationsError(error.message);
    } finally {
      setRecommendationsLoading(false);
    }
  };

  const handleApply = async (job) => {
    if (!window.confirm(`Are you sure you want to apply for ${job.title}?`)) {
      return;
    }

    try {
      setApplyingJobId(job.jobId);

      const response = await fetch(`${API_BASE}/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentId,
          jobId: job.jobId,
        }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to apply for this job.");
      }

      window.alert("Application submitted successfully!");
      await fetchApplications();
      await loadRecommendations();
    } catch (error) {
      window.alert(error.message);
    } finally {
      setApplyingJobId(null);
    }
  };

  const fullName = profile?.name || student?.name || "Student";
  const email = profile?.email || student?.email || "Not available";
  const cgpa = profile?.cgpa ?? student?.cgpa ?? "Not available";

  const usn =
    profile?.usn ||
    profile?.studentId ||
    student?.usn ||
    student?.studentId ||
    "Not available";

  const resumeAvailable = Boolean(profile?.resumePath || profile?.resume);

  // Check whether CGPA is available.
  const hasCgpa =
    (profile?.cgpa !== null &&
      profile?.cgpa !== undefined &&
      profile?.cgpa !== "") ||
    (student?.cgpa !== null &&
      student?.cgpa !== undefined &&
      student?.cgpa !== "");

  // Profile completion is based on nine sections.
  const profileFields = [
    Boolean(profile?.studentId || student?.studentId),
    Boolean(profile?.name || student?.name),
    Boolean(profile?.email || student?.email),
    hasCgpa,
    branchName !== "Loading..." && branchName !== "Not available",
    resumeAvailable,
    educationRecords.length > 0,
    studentSkills.length > 0,
    studentProjects.length > 0,
  ];

  const profileChecklist = [
    { label: "Student ID / USN", completed: profileFields[0] },
    { label: "Full Name", completed: profileFields[1] },
    { label: "Email Address", completed: profileFields[2] },
    { label: "CGPA", completed: profileFields[3] },
    { label: "Branch", completed: profileFields[4] },
    { label: "Resume", completed: profileFields[5] },
    { label: "Education", completed: profileFields[6] },
    { label: "Skills", completed: profileFields[7] },
    { label: "Projects", completed: profileFields[8] },
  ];

  const completedSections = profileFields.filter(Boolean).length;

  const profileStrength = Math.round(
    (completedSections / profileFields.length) * 100
  );

  // Application statistics.
  const shortlistedCount = applications.filter((application) =>
    String(application.status || "").toLowerCase().includes("shortlist")
  ).length;

  const selectedCount = applications.filter(
    (application) =>
      String(application.status || "").toLowerCase() === "selected"
  ).length;

  const upcomingInterviewsCount = interviews.filter((interview) => {
    const interviewTime = new Date(interview.interviewDateTime).getTime();
    return (
      String(interview.status || "").toLowerCase() === "scheduled" &&
      Number.isFinite(interviewTime) &&
      interviewTime >= Date.now()
    );
  }).length;

  const navigationItems = [
    { label: "Browse Jobs", icon: "⌕", action: onBrowseJobs },
    { label: "My Applications", icon: "▤", action: onMyApplications },
    { label: "Education", icon: "▧", action: onEducation },
    { label: "My Skills", icon: "✦", action: onMySkills },
    { label: "Projects", icon: "▣", action: onMyProjects },
    { label: "Career Interests", icon: "◎", action: onMyCareerInterests },
    { label: "Career Hub", icon: "✧", action: () => setCareerHubOpen(true) },
  ];

  const handleNavigation = (action) => {
    setSidebarOpen(false);
    if (typeof action === "function") action();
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

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-72 flex-col overflow-y-auto bg-white shadow-2xl transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-6">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-indigo-700">
              CareerBridge
            </h2>
            <p className="mt-1 text-xs text-slate-500">Student workspace</p>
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

        {/* Navigation area */}
        <div className="flex-1 px-5 py-4">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Main Menu
          </p>

          <nav className="space-y-2">
            {navigationItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavigation(item.action)}
                className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-lg text-indigo-600">
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handleNavigation(onEditProfile)}
              className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-lg text-indigo-600">
                ♙
              </span>
              My Profile & Resume
            </button>
          </nav>
        </div>

        {/* Bottom section */}
        <div className="mt-auto shrink-0 border-t border-slate-100 bg-white p-4">
          <div className="rounded-2xl bg-indigo-50 p-4">
            <p className="text-sm font-bold text-indigo-800">
              Keep moving forward!
            </p>
            <p className="mt-1 text-xs leading-5 text-indigo-600">
              Explore opportunities and take the next step in your career.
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

      {/* Header */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex w-full items-center justify-between px-4 py-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <span className="h-0.5 w-5 rounded bg-current" />
              <span className="h-0.5 w-5 rounded bg-current" />
              <span className="h-0.5 w-5 rounded bg-current" />
            </button>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-indigo-700 sm:text-2xl">
                CareerBridge
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Internship & Placement Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell studentId={studentId} />

          {/* Profile menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-100 sm:px-3"
            >
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold text-slate-800">{fullName}</p>
                <p className="text-xs text-slate-500">Student</p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                {fullName.charAt(0).toUpperCase()}
              </div>

              <span className="text-xs text-slate-500">▼</span>
            </button>

            {profileMenuOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close profile menu"
                  onClick={() => setProfileMenuOpen(false)}
                  className="fixed inset-0 z-30 cursor-default"
                />

                <div className="absolute right-0 top-14 z-40 w-72 rounded-2xl border border-slate-100 bg-white p-5 shadow-xl">
                  <div className="border-b border-slate-100 pb-4">
                    <p className="font-bold text-slate-800">{fullName}</p>
                    <p className="mt-1 break-all text-xs text-slate-500">
                      {email}
                    </p>
                  </div>

                  <div className="space-y-3 py-4 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">USN</span>
                      <span className="text-right font-semibold">{usn}</span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">CGPA</span>
                      <span className="font-semibold">{cgpa}</span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Branch</span>
                      <span className="text-right font-semibold">
                        {branchName}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      if (typeof onEditProfile === "function") {
                        onEditProfile();
                      }
                    }}
                    className="w-full rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    View Profile & Resume
                  </button>

                  <button
                    type="button"
                    onClick={onLogout}
                    className="mt-2 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
          </div>
        </div>
      </header>

      {/* Main dashboard content */}
      <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
        {/* Welcome section */}
        <section className="relative w-full overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 px-6 py-8 text-white shadow-lg sm:px-10 sm:py-10">
          <div className="relative z-10 max-w-2xl">
            <p className="text-sm font-semibold text-indigo-100">
              STUDENT DASHBOARD
            </p>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Welcome back, {fullName}!
            </h2>

            <p className="mt-3 text-sm leading-6 text-indigo-100 sm:text-base">
              Discover opportunities, track your applications, and get ready
              for your next career milestone.
            </p>

            <button
              type="button"
              onClick={onBrowseJobs}
              className="mt-6 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-50"
            >
              Explore Jobs →
            </button>
          </div>

          <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full border-[35px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full border-[30px] border-white/10" />
        </section>

        {/* Student information */}
        <section className="mt-7 w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Student Information
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Your official academic details
              </p>
            </div>

            <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Verified Profile Details
            </span>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <p className="text-xs text-slate-500">USN</p>
              <p className="mt-1 break-words font-semibold">{usn}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="mt-1 break-words font-semibold">{fullName}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Email Address</p>
              <p className="mt-1 break-words font-semibold">{email}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">CGPA</p>
              <p className="mt-1 font-semibold">{cgpa}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Branch</p>
              <p className="mt-1 font-semibold">{branchName}</p>
            </div>
          </div>
        </section>

        {/* Dashboard statistics */}
        <section className="mt-7 w-full">
          <div className="mb-4">
            <h3 className="text-xl font-bold text-slate-800">Your Overview</h3>
            <p className="mt-1 text-sm text-slate-500">
              A quick look at your placement progress
            </p>
          </div>

          <div className="grid w-full items-start gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {/* Total applications */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-400">
                APPLICATIONS
              </p>
              <p className="mt-4 text-3xl font-extrabold">
                {applications.length}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Total applications submitted
              </p>
            </div>

            {/* Shortlisted applications */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-400">
                SHORTLISTED
              </p>
              <p className="mt-4 text-3xl font-extrabold">
                {shortlistedCount}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Applications shortlisted
              </p>
            </div>

            {/* Selected applications */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-400">SELECTED</p>
              <p className="mt-4 text-3xl font-extrabold">{selectedCount}</p>
              <p className="mt-1 text-sm text-slate-500">
                Successfully selected
              </p>
            </div>

            {/* Interviews */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-400">
                INTERVIEWS
              </p>
              <p className="mt-4 text-3xl font-extrabold">{upcomingInterviewsCount}</p>
              <p className="mt-1 text-sm text-slate-500">
                Upcoming interviews
              </p>
            </div>

            {/* Profile completion dropdown */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <button
                type="button"
                onClick={() =>
                  setProfileCompletionOpen(!profileCompletionOpen)
                }
                aria-expanded={profileCompletionOpen}
                className="w-full text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-400">
                    PROFILE COMPLETENESS
                  </p>

                  <span
                    className={`text-sm font-bold text-slate-500 transition-transform duration-200 ${
                      profileCompletionOpen ? "rotate-180" : ""
                    }`}
                  >
                    ▼
                  </span>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <p className="text-3xl font-extrabold">
                    {profileStrength}%
                  </p>
                  <p className="text-xs text-slate-500">
                    {completedSections}/9 completed
                  </p>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                    style={{ width: `${profileStrength}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {profileCompletionOpen
                    ? "Hide completion checklist"
                    : "Click to view checklist"}
                </p>
              </button>

              {/* Expandable checklist */}
              {profileCompletionOpen && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="mb-3 text-sm font-bold text-slate-700">
                    Completion Checklist
                  </p>

                  <div className="space-y-3">
                    {profileChecklist.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-xs text-slate-600">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              item.completed
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {item.completed ? "✓" : "!"}
                          </span>

                          <span>{item.label}</span>
                        </span>

                        <span
                          className={`shrink-0 text-[10px] font-bold ${
                            item.completed
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {item.completed ? "Complete" : "Incomplete"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Aptitude test results */}
        <section className="mt-7 w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Aptitude Test Results</h3>
              <p className="mt-1 text-sm text-slate-500">Review your completed placement assessments.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                {aptitudeResults.length} completed
              </span>
              {aptitudeResults.length > 0 && (
                <button
                  type="button"
                  onClick={() => onViewAllAptitudeResults?.(aptitudeResults)}
                  className="whitespace-nowrap rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
                >
                  View All
                </button>
              )}
            </div>
          </div>

          {aptitudeResultsLoading ? (
            <p className="mt-5 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">Loading your results...</p>
          ) : aptitudeResults.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-7 text-center">
              <p className="font-semibold text-slate-700">No completed aptitude tests yet</p>
              <p className="mt-1 text-sm text-slate-500">Your marks and results will appear here after you submit an assigned test.</p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {aptitudeResults.slice(0, 3).map((result) => {
                const passed = String(result.resultStatus || "").toLowerCase() === "passed";
                const percentage = Number(result.percentage || 0);
                return (
                  <article key={result.assignmentId} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h4 className="font-bold text-slate-800">{result.testTitle}</h4>
                        <p className="mt-1 text-sm text-slate-500">
                          Marks: {result.marksObtained ?? 0} / {result.totalMarks ?? 0}
                          {result.correctAnswers !== undefined ? ` · ${result.correctAnswers} correct answers` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-extrabold text-slate-800">{percentage.toFixed(2)}%</span>
                        <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${passed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                          {result.resultStatus || "Evaluated"}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${passed ? "bg-emerald-500" : "bg-indigo-500"}`} style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Interview schedules */}
        <section className="mt-7 w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Interview Schedule
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                View your upcoming interviews, previous rounds and results.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchInterviews}
              disabled={interviewsLoading}
              className="w-fit rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
            >
              {interviewsLoading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {interviewsLoading ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
              Loading your interview schedules...
            </div>
          ) : interviewsError ? (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              {interviewsError}
            </div>
          ) : interviews.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
              <div className="text-3xl text-slate-400">◷</div>
              <h4 className="mt-3 font-semibold text-slate-700">
                No interviews scheduled yet
              </h4>
              <p className="mt-1 text-sm text-slate-500">
                Interview details will appear here when a recruiter schedules an interview for you.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] border-collapse text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      <th className="px-4 py-3">Interview Round</th>
                      <th className="px-4 py-3">Job / Application</th>
                      <th className="px-4 py-3">Date & Time</th>
                      <th className="px-4 py-3">Mode</th>
                      <th className="px-4 py-3">Venue / Meeting Link</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {interviews.map((interview) => {
                      const status = interview.status || "Not available";
                      const result = interview.result || "Pending";
                      const isOnline =
                        String(interview.interviewMode || "").toLowerCase() === "online";
                      const statusStyle =
                        String(status).toLowerCase() === "scheduled"
                          ? "bg-blue-100 text-blue-700"
                          : String(status).toLowerCase() === "completed"
                          ? "bg-emerald-100 text-emerald-700"
                          : String(status).toLowerCase() === "cancelled"
                          ? "bg-red-100 text-red-700"
                          : "bg-slate-100 text-slate-700";
                      const resultStyle =
                        String(result).toLowerCase() === "passed"
                          ? "bg-emerald-100 text-emerald-700"
                          : String(result).toLowerCase() === "failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-700";

                      return (
                        <tr
                          key={interview.interviewId}
                          onClick={() => onViewInterviewDetails?.(interview.applicationId)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onViewInterviewDetails?.(interview.applicationId);
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          title="Click to view your student and interview details"
                          className="cursor-pointer align-top transition hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none"
                        >
                          <td className="px-4 py-4">
                            <p className="font-semibold text-slate-800">
                              {interview.roundName || "Interview"} {interview.roundNumber ? `Round ${interview.roundNumber}` : ""}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">ID: {interview.interviewId}</p>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700">
                            <p>Job: {interview.jobId ?? "—"}</p>
                            <p className="mt-1 text-xs text-slate-500">Application: {interview.applicationId ?? "—"}</p>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700">
                            <p className="font-medium">{formatInterviewDateTime(interview.interviewDateTime)}</p>
                            {interview.interviewEndDateTime && (
                              <p className="mt-1 text-xs text-slate-500">Ends: {formatInterviewDateTime(interview.interviewEndDateTime)}</p>
                            )}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700">{interview.interviewMode || "Not specified"}</td>
                          <td className="max-w-[220px] px-4 py-4 text-sm text-slate-700">
                            {isOnline && interview.meetingLink ? (
                              <a href={interview.meetingLink} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} className="break-all font-medium text-indigo-700 underline hover:text-indigo-900">
                                Open meeting
                              </a>
                            ) : (
                              <span className="break-words">{interview.location || interview.meetingLink || "Not provided"}</span>
                            )}
                            {interview.instructions && (
                              <p className="mt-1 line-clamp-2 text-xs text-slate-500" title={interview.instructions}>
                                {interview.instructions}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${statusStyle}`}>{status}</span>
                          </td>
                          <td className="px-4 py-4">
                            <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${resultStyle}`}>{result}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Recommended jobs */}
        <section className="mt-8 w-full">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Opportunities for you
              </p>

              <h3 className="mt-1 text-2xl font-extrabold text-slate-800">
                Recommended Jobs
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Jobs matched with your eligibility, skills, and interests.
              </p>
            </div>

            <button
              type="button"
              onClick={loadRecommendations}
              disabled={recommendationsLoading}
              className="w-fit rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
            >
              {recommendationsLoading ? "Refreshing..." : "↻ Refresh Jobs"}
            </button>
          </div>

          {recommendationsLoading && (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading recommended jobs...
            </div>
          )}

          {!recommendationsLoading && recommendationsError && (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              {recommendationsError}
            </div>
          )}

          {!recommendationsLoading &&
            !recommendationsError &&
            recommendations.length === 0 && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <div className="text-3xl">⌕</div>

                <h4 className="mt-3 font-bold text-slate-700">
                  No recommended jobs right now
                </h4>

                <p className="mt-1 text-sm text-slate-500">
                  Check back later for new opportunities matching your profile.
                </p>

                <button
                  type="button"
                  onClick={onBrowseJobs}
                  className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Browse All Jobs
                </button>
              </div>
            )}

          {!recommendationsLoading &&
            !recommendationsError &&
            recommendations.length > 0 && (
              <div className="mt-5 grid w-full gap-5 lg:grid-cols-2">
                {recommendations.map((job) => (
                  <article
                    key={job.jobId}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <h4 className="text-lg font-bold text-slate-800">
                          {job.title}
                        </h4>

                        <p className="mt-1 text-sm text-slate-500">
                          Company ID: {job.companyId ?? "Not available"}
                        </p>
                      </div>

                      <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                        {job.matchPercentage ?? job.matchScore ?? 0}% Match
                      </span>
                    </div>

                    <p className="mt-4 text-sm leading-6 text-slate-600">
                      {job.description || "No job description available."}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                      <div>
                        <p className="text-xs text-slate-500">Package</p>
                        <p className="mt-1 text-sm font-semibold">
                          {job.package || "Not specified"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Location</p>
                        <p className="mt-1 text-sm font-semibold">
                          {job.location || "Not specified"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Minimum CGPA</p>
                        <p className="mt-1 text-sm font-semibold">
                          {job.minimumCgpa ?? "Not specified"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Deadline</p>
                        <p className="mt-1 text-sm font-semibold">
                          {job.deadline || "Not specified"}
                        </p>
                      </div>
                    </div>

                    {Array.isArray(job.matchingSkills) &&
                      job.matchingSkills.length > 0 && (
                        <div className="mt-4">
                          <p className="text-xs font-bold text-slate-600">
                            Matching Skills
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2">
                            {job.matchingSkills.map((skill, index) => (
                              <span
                                key={`${skill}-${index}`}
                                className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    {Array.isArray(job.matchingInterests) &&
                      job.matchingInterests.length > 0 && (
                        <div className="mt-4">
                          <p className="text-xs font-bold text-slate-600">
                            Matching Interests
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2">
                            {job.matchingInterests.map((interest, index) => (
                              <span
                                key={`${interest}-${index}`}
                                className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700"
                              >
                                {interest}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    {job.reason && (
                      <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                        <p className="text-xs font-semibold text-emerald-800">
                          Why this job matches you
                        </p>

                        <p className="mt-1 text-sm leading-5 text-emerald-700">
                          {job.reason}
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleApply(job)}
                      disabled={applyingJobId === job.jobId}
                      className="mt-5 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {applyingJobId === job.jobId
                        ? "Applying..."
                        : "Apply Now →"}
                    </button>
                  </article>
                ))}
              </div>
            )}
        </section>

        {/* Footer */}
        <footer className="mt-12 w-full border-t border-slate-200 py-6 text-center">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} CareerBridge. Internship & Placement
            Portal.
          </p>
        </footer>
      </main>

      {careerHubOpen && (
        <CareerHub student={profile || student} onClose={() => setCareerHubOpen(false)} />
      )}

      <CareerBridgeChatbot student={profile || student} />
    </div>
  );
}

export default StudentDashboard;
