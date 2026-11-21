
function StudentDashboard({
  student,
  onLogout,
  onBrowseJobs,
  onMyApplications,
  onEducation,
  onMySkills,
  onEditProfile
}) {
  const activities = [
    {
      icon: '💼',
      title: 'Browse Jobs',
      description: 'Explore internships and job opportunities matching your profile.',
      button: 'Explore Jobs',
      action: onBrowseJobs,
      color: 'blue'
    },
    {
      icon: '📄',
      title: 'My Applications',
      description: 'Track your applications and monitor your selection status.',
      button: 'View Applications',
      action: onMyApplications,
      color: 'violet'
    },
    {
      icon: '🎓',
      title: 'Education',
      description: 'View and manage your academic qualifications.',
      button: 'View Education',
      action: onEducation,
      color: 'emerald'
    },
    {
      icon: '⚡',
      title: 'My Skills',
      description: 'Manage your technical skills and improve your profile.',
      button: 'Manage Skills',
      action: onMySkills,
      color: 'amber'
    }
  ]

  const profileDetails = [
    { label: 'Student ID', value: student.studentId },
    { label: 'Full Name', value: student.name },
    { label: 'Email Address', value: student.email },
    { label: 'CGPA', value: student.cgpa },
    { label: 'Branch ID', value: student.branchId ?? 'Not specified' },
    { label: 'Resume', value: student.resumePath || 'Not uploaded' }
  ]

  const colorStyles = {
    blue: 'bg-blue-50 text-blue-600',
    violet: 'bg-violet-50 text-violet-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600'
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-sm">
              CB
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                CareerBridge
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Student Portal
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onBrowseJobs}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Browse Jobs
            </button>

            <button
              onClick={onMyApplications}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Applications
            </button>

            <button
              onClick={onEducation}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Education
            </button>

            <button
              onClick={onMySkills}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Skills
            </button>

            <button
              onClick={onLogout}
              className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8">

        {/* WELCOME SECTION */}
        <section className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 px-7 py-9 text-white shadow-lg sm:px-10">

          <div className="relative z-10 max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
              STUDENT DASHBOARD
            </p>

            <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back, {student.name}!
            </h1>

            <p className="text-sm leading-6 text-blue-100 sm:text-base">
              Your career journey continues here. Discover opportunities,
              build your skills, and take the next step towards your future.
            </p>

            <button
              onClick={onBrowseJobs}
              className="mt-6 rounded-lg bg-white px-5 py-3 text-sm font-bold text-blue-700 shadow-sm transition hover:bg-blue-50"
            >
              Explore Opportunities →
            </button>
          </div>

          <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[35px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-32 right-32 h-72 w-72 rounded-full border-[35px] border-white/10" />
        </section>

        {/* PROFILE SECTION */}
        <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-blue-600">
                PERSONAL INFORMATION
              </p>

              <h2 className="text-2xl font-bold text-slate-900">
                My Profile
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your registered academic and contact information.
              </p>
            </div>

            <button
              onClick={onEditProfile}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              ✏️ Edit Profile
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {profileDetails.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {item.label}
                </p>

                <p className="break-words text-sm font-semibold text-slate-800">
                  {item.value || 'Not specified'}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CAREER ACTIVITIES */}
        <section>
          <div className="mb-6">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-blue-600">
              YOUR CAREER
            </p>

            <h2 className="text-2xl font-bold text-slate-900">
              My Career Activities
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Everything you need to manage your placement journey.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {activities.map((activity) => (
              <div
                key={activity.title}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
              >
                <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-xl text-2xl ${colorStyles[activity.color]}`}>
                  {activity.icon}
                </div>

                <h3 className="mb-2 text-lg font-bold text-slate-900">
                  {activity.title}
                </h3>

                <p className="mb-6 flex-grow text-sm leading-6 text-slate-500">
                  {activity.description}
                </p>

                <button
                  onClick={activity.action}
                  className="w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  {activity.button} →
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-12 border-t border-slate-200 py-6 text-center">
          <p className="text-sm text-slate-500">
            © 2026 CareerBridge. Connecting students with opportunities.
          </p>
        </footer>

      </main>
    </div>
  )
}

export default StudentDashboard
