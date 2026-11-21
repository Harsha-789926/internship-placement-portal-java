
function AdminDashboard({
  admin,
  onLogout,
  onManageStudents,
  onVerifyCompanies,
  onManageApplications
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
            onClick={onManageStudents}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            Students
          </button>

          <button
            onClick={onVerifyCompanies}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            Companies
          </button>

          <button
            onClick={onManageApplications}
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
            ADMINISTRATOR PORTAL
          </p>

          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 md:text-4xl">
            Welcome, {admin?.name || 'Administrator'}!
          </h1>

          <p className="mt-3 text-slate-600">
            Manage students, verify companies, and monitor placement applications.
          </p>
        </section>

        {/* ADMIN PROFILE */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">

          <h2 className="border-b border-slate-100 pb-5 text-xl font-bold text-slate-900">
            Admin Profile
          </h2>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <div>
              <p className="text-sm text-slate-500">Admin ID</p>
              <p className="mt-1 font-semibold text-slate-800">
                {admin?.adminId || 'Administrator'}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Name</p>
              <p className="mt-1 font-semibold text-slate-800">
                {admin?.name || 'Administrator'}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Email</p>
              <p className="mt-1 break-words font-semibold text-slate-800">
                {admin?.email || 'Not available'}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Department</p>
              <p className="mt-1 font-semibold text-slate-800">
                {admin?.department || 'Not specified'}
              </p>
            </div>

          </div>
        </section>

        {/* ADMIN ACTIVITIES */}
        <section className="mt-12">

          <h2 className="text-2xl font-bold text-slate-900">
            Administration Activities
          </h2>

          <p className="mt-2 text-slate-600">
            Select a section to manage CareerBridge activities.
          </p>

          <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

            {/* MANAGE STUDENTS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-50 text-3xl">
                🎓
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                Manage Students
              </h3>

              <p className="mt-3 min-h-12 leading-7 text-slate-600">
                View student profiles and manage student records.
              </p>

              <button
                onClick={onManageStudents}
                className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Manage Students
              </button>
            </div>

            {/* VERIFY COMPANIES */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl">
                🏢
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                Verify Companies
              </h3>

              <p className="mt-3 min-h-12 leading-7 text-slate-600">
                Review company registrations and approve or reject verification requests.
              </p>

              <button
                onClick={onVerifyCompanies}
                className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Verify Companies
              </button>
            </div>

            {/* MANAGE APPLICATIONS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-purple-50 text-3xl">
                📄
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                Manage Applications
              </h3>

              <p className="mt-3 min-h-12 leading-7 text-slate-600">
                View student applications and update their status.
              </p>

              <button
                onClick={onManageApplications}
                className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Manage Applications
              </button>
            </div>

          </div>
        </section>

      </main>
    </div>
  )
}

export default AdminDashboard
