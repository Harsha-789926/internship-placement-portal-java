
import { useEffect, useMemo, useState } from "react";
import NotificationBell from "./NotificationBell";

const API_BASE = "http://https://careerbridge-backend-f2ea.onrender.com/api";

function AdminDashboard({
  admin,
  onLogout,
  onManageStudents,
  onVerifyCompanies,
  onManageApplications,
}) {
  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [pendingCompanies, setPendingCompanies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvalMessage, setApprovalMessage] = useState("");
  const [processingCompanyId, setProcessingCompanyId] = useState(null);

  const loadDashboardData = async () => {
    setLoading(true);
    setError("");

    try {
      const endpoints = [
        "/admin/students",
        "/admin/companies",
        "/admin/applications",
        "/jobs",
        "/admin/companies/pending",
      ];

      const responses = await Promise.all(
        endpoints.map((path) => fetch(`${API_BASE}${path}`))
      );

      const labels = [
        "students",
        "companies",
        "applications",
        "jobs",
        "pending companies",
      ];

      const values = await Promise.all(
        responses.map(async (response, index) => {
          if (!response.ok) {
            throw new Error(`Unable to load ${labels[index]}.`);
          }

          const data = await response.json();
          return Array.isArray(data) ? data : [];
        })
      );

      setStudents(values[0]);
      setCompanies(values[1]);
      setApplications(values[2]);
      setJobs(values[3]);
      setPendingCompanies(values[4]);
    } catch (err) {
      setError(err.message || "Unable to load dashboard information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleCompanyDecision = async (companyId, decision) => {
    const action = decision === "verify" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this company?`
    );

    if (!confirmed) return;

    setProcessingCompanyId(companyId);
    setApprovalMessage("");
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/admin/companies/${companyId}/${decision}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Unable to ${action} company.`);
      }

      setApprovalMessage(
        `Company ${action === "approve" ? "approved" : "rejected"} successfully.`
      );

      await loadDashboardData();
    } catch (err) {
      setError(err.message || `Unable to ${action} company.`);
    } finally {
      setProcessingCompanyId(null);
    }
  };

  const placementStats = useMemo(() => {
    const statusCount = (term) =>
      applications.filter((item) =>
        String(item.status || "").toLowerCase().includes(term)
      ).length;

    return {
      selected: statusCount("selected"),
      shortlisted: statusCount("shortlist"),
      pending: statusCount("pending"),
    };
  }, [applications]);

  const statCards = [
    {
      label: "Registered Students",
      value: students.length,
      icon: "🎓",
      color: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Registered Companies",
      value: companies.length,
      icon: "🏢",
      color: "bg-sky-50 text-sky-700",
    },
    {
      label: "Jobs Posted",
      value: jobs.length,
      icon: "💼",
      color: "bg-violet-50 text-violet-700",
    },
    {
      label: "Total Applications",
      value: applications.length,
      icon: "📄",
      color: "bg-emerald-50 text-emerald-700",
    },
  ];

  const actions = [
    {
      title: "Manage Students",
      description: "View student profiles and manage student records.",
      icon: "🎓",
      action: onManageStudents,
      button: "Open Students",
    },
    {
      title: "Verify Companies",
      description: "Review company registrations and verification requests.",
      icon: "🏢",
      action: onVerifyCompanies,
      button: "Review Companies",
    },
    {
      title: "Manage Applications",
      description: "Review applications and update their status.",
      icon: "📄",
      action: onManageApplications,
      button: "Open Applications",
    },
  ];

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-indigo-700">
              CareerBridge
            </h1>
            <p className="text-xs text-slate-500">
              Administration workspace
            </p>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell
              role="ADMIN"
              recipientId={admin?.adminId}
            />
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-bold">
                {admin?.name || "Administrator"}
              </span>
              <span className="text-xs text-slate-500">Admin</span>
            </span>

            <button
              onClick={onLogout}
              className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-900 to-indigo-700 p-7 text-white shadow-lg sm:p-10">
          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-bold tracking-[0.2em] text-indigo-200">
              ADMINISTRATOR PORTAL
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Welcome back, {admin?.name || "Administrator"}.
            </h2>

            <p className="mt-3 text-sm leading-6 text-indigo-100 sm:text-base">
              Monitor placement activity and manage the CareerBridge platform
              from one place.
            </p>

            <button
              onClick={loadDashboardData}
              disabled={loading}
              className="mt-6 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-800 hover:bg-indigo-50 disabled:opacity-60"
            >
              {loading ? "Refreshing..." : "↻ Refresh Dashboard"}
            </button>
          </div>

          <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-white/10" />
        </section>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {approvalMessage && (
          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {approvalMessage}
          </div>
        )}

        {/* Platform Overview */}
        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Platform Overview
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Live counts retrieved from your backend.
              </p>
            </div>

            {!loading && (
              <span className="text-xs text-slate-400">
                Dashboard data loaded
              </span>
            )}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => (
              <article
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-500">
                    {card.label}
                  </span>

                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${card.color}`}
                  >
                    {card.icon}
                  </span>
                </div>

                <p className="mt-5 text-3xl font-extrabold text-slate-900">
                  {loading ? "—" : card.value}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {loading ? "Loading data" : "Current records"}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Placement Statistics */}
        <section className="mt-8 grid gap-5 lg:grid-cols-3">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">
              Selected Students
            </p>
            <p className="mt-3 text-3xl font-extrabold text-emerald-600">
              {loading ? "—" : placementStats.selected}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Applications marked selected
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">
              Shortlisted Applications
            </p>
            <p className="mt-3 text-3xl font-extrabold text-indigo-600">
              {loading ? "—" : placementStats.shortlisted}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Applications shortlisted
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">
              Pending Applications
            </p>
            <p className="mt-3 text-3xl font-extrabold text-amber-600">
              {loading ? "—" : placementStats.pending}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Applications with pending status
            </p>
          </article>
        </section>

        {/* Pending Recruiter Approvals */}
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Pending Recruiter Approvals
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Review and approve companies before they can log in.
              </p>
            </div>

            <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-800">
              {loading ? "Loading..." : `${pendingCompanies.length} Pending`}
            </span>
          </div>

          {loading ? (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading pending companies...
            </div>
          ) : pendingCompanies.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <div className="text-4xl">✅</div>
              <h4 className="mt-3 font-bold text-slate-800">
                No pending approvals
              </h4>
              <p className="mt-1 text-sm text-slate-500">
                All recruiter registration requests have been reviewed.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {pendingCompanies.map((company) => (
                <article
                  key={company.companyId}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900">
                        {company.companyName || "Company"}
                      </h4>
                      <p className="mt-1 text-xs text-slate-400">
                        Company ID: {company.companyId}
                      </p>
                    </div>

                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                      Pending
                    </span>
                  </div>

                  <div className="mt-5 space-y-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Email</p>
                      <p className="mt-1 break-all font-medium">
                        {company.email || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Contact Number</p>
                      <p className="mt-1 font-medium">
                        {company.contactNo || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Location</p>
                      <p className="mt-1 font-medium">
                        {company.location || "Not available"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex gap-3">
                    <button
                      onClick={() =>
                        handleCompanyDecision(company.companyId, "verify")
                      }
                      disabled={processingCompanyId === company.companyId}
                      className="flex-1 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {processingCompanyId === company.companyId
                        ? "Processing..."
                        : "✓ Approve"}
                    </button>

                    <button
                      onClick={() =>
                        handleCompanyDecision(company.companyId, "reject")
                      }
                      disabled={processingCompanyId === company.companyId}
                      className="flex-1 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {processingCompanyId === company.companyId
                        ? "Processing..."
                        : "✕ Reject"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Administration Activities */}
        <section className="mt-10">
          <h3 className="text-xl font-bold text-slate-900">
            Administration Activities
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Choose an area to manage.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {actions.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                  {item.icon}
                </div>

                <h4 className="mt-5 text-lg font-bold text-slate-900">
                  {item.title}
                </h4>

                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                  {item.description}
                </p>

                <button
                  onClick={item.action}
                  className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
                >
                  {item.button} →
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* Administrator Profile */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-bold text-slate-900">
            Administrator Profile
          </h3>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Admin ID</p>
              <p className="mt-1 font-semibold">
                {admin?.adminId ?? "Not available"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Name</p>
              <p className="mt-1 font-semibold">
                {admin?.name || "Administrator"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Email</p>
              <p className="mt-1 break-all font-semibold">
                {admin?.email || "Not available"}
              </p>
            </div>
          </div>
        </section>

        <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} CareerBridge. Internship & Placement
          Portal.
        </footer>
      </main>
    </div>
  );
}

export default AdminDashboard;
