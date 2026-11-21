
function RecruiterDashboard({
  company,
  onLogout,
  onPostJob,
  onManageJobs,
  onViewApplications
}) {
  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800">

      {/* NAVIGATION BAR */}
      <nav className="flex w-full flex-col gap-4 bg-white px-6 py-5 shadow-sm md:flex-row md:items-center md:justify-between lg:px-10">

        <h2 className="text-2xl font-bold text-indigo-700">
          CareerBridge
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onPostJob}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            Post Jobs
          </button>

          <button
            onClick={onManageJobs}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            Manage Jobs
          </button>

          <button
            onClick={onViewApplications}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            Applications
          </button>
        </div>

        <button
          onClick={onLogout}
          className="rounded-lg bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
        >
          Logout
        </button>
      </nav>

      {/* DASHBOARD CONTENT */}
      <main className="mx-auto w-full max-w-7xl px-5 py-10 lg:px-8">

        {/* WELCOME SECTION */}
        <section className="mb-10">
          <p className="text-sm font-bold tracking-widest text-indigo-600">
            RECRUITER PORTAL
          </p>

          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 md:text-4xl">
            Welcome, {company.companyName}!
          </h1>

          <p className="mt-3 text-slate-600">
            Manage your company and placement opportunities.
          </p>
        </section>

        {/* COMPANY PROFILE */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">

          <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Company Profile
            </h2>

            <span className="w-fit rounded-full bg-green-50 px-4 py-1.5 text-sm font-semibold text-green-700">
              {company.verificationStatus}
            </span>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            <div>
              <p className="text-sm text-slate-500">Company ID</p>
              <p className="mt-1 font-semibold text-slate-800">
                {company.companyId}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Company Name</p>
              <p className="mt-1 font-semibold text-slate-800">
                {company.companyName}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Email</p>
              <p className="mt-1 break-words font-semibold text-slate-800">
                {company.email}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Contact</p>
              <p className="mt-1 font-semibold text-slate-800">
                {company.contactNo}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Location</p>
              <p className="mt-1 font-semibold text-slate-800">
                {company.location}
              </p>
            </div>

          </div>
        </section>

        {/* RECRUITER ACTIVITIES */}
        <section className="mt-12">

          <h2 className="text-2xl font-bold text-slate-900">
            Recruiter Activities
          </h2>

          <p className="mt-2 text-slate-600">
            Manage your job opportunities and student applications.
          </p>

          <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

            {/* POST JOB CARD */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-50 text-3xl">
                📢
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                Post Jobs
              </h3>

              <p className="mt-3 min-h-12 leading-7 text-slate-600">
                Create new internship and placement opportunities.
              </p>

              <button
                onClick={onPostJob}
                className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Post a Job
              </button>
            </div>

            {/* MANAGE JOBS CARD */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl">
                💼
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                Manage Jobs
              </h3>

              <p className="mt-3 min-h-12 leading-7 text-slate-600">
                View, edit, and delete your posted jobs.
              </p>

              <button
                onClick={onManageJobs}
                className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Manage Jobs
              </button>
            </div>

            {/* APPLICATIONS CARD */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-purple-50 text-3xl">
                📄
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                Applications
              </h3>

              <p className="mt-3 min-h-12 leading-7 text-slate-600">
                View applications submitted by students.
              </p>

              <button
                onClick={onViewApplications}
                className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                View Applications
              </button>
            </div>

          </div>
        </section>

      </main>
    </div>
  )
}

export default RecruiterDashboard
