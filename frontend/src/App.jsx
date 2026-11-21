
import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { studentLogin, companyLogin, adminLogin } from './services/api'

import StudentDashboard from './StudentDashboard'
import RecruiterDashboard from './RecruiterDashboard'
import AdminDashboard from './AdminDashboard'
import AdminCompanies from './AdminCompanies'
import AdminApplications from './AdminApplications'

import BrowseJobs from './BrowseJobs'
import MyApplications from './MyApplications'
import Education from './Education'
import MySkills from './MySkills'
import StudentProfile from './StudentProfile'
import StudentRegistration from './StudentRegistration'
import AdminStudents from './AdminStudents'

import PostJob from './PostJob'
import ManageJobs from './ManageJobs'
import RecruiterApplications from './RecruiterApplications'

function App() {
  const navigate = useNavigate()
  const location = useLocation()

  // Navigate to a new page and add it to browser history.
  const goToPage = (path, state = {}) => {
    navigate(path, { state })
  }

  // Restore student session.
  const [studentData, setStudentData] = useState(() => {
    try {
      const savedStudent = localStorage.getItem('careerbridgeStudent')
      return savedStudent ? JSON.parse(savedStudent) : null
    } catch {
      localStorage.removeItem('careerbridgeStudent')
      return null
    }
  })

  // Restore recruiter session.
  const [recruiterData, setRecruiterData] = useState(() => {
    try {
      const savedRecruiter = localStorage.getItem('careerbridgeCompany')
      return savedRecruiter ? JSON.parse(savedRecruiter) : null
    } catch {
      localStorage.removeItem('careerbridgeCompany')
      return null
    }
  })

  // Restore admin session.
  const [adminData, setAdminData] = useState(() => {
    try {
      const savedAdmin = localStorage.getItem('careerbridgeAdmin')
      return savedAdmin ? JSON.parse(savedAdmin) : null
    } catch {
      localStorage.removeItem('careerbridgeAdmin')
      return null
    }
  })

  const [page, setPage] = useState(() => {
    if (studentData) return 'studentDashboard'
    if (recruiterData) return 'recruiterDashboard'
    if (adminData) return 'adminDashboard'
    return 'home'
  })

  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [loginMessage, setLoginMessage] = useState('')

  const [showBrowseJobs, setShowBrowseJobs] = useState(false)
  const [showMyApplications, setShowMyApplications] = useState(false)
  const [showEducation, setShowEducation] = useState(false)
  const [showMySkills, setShowMySkills] = useState(false)
  const [showStudentProfile, setShowStudentProfile] = useState(false)

  const [recruiterPage, setRecruiterPage] = useState('dashboard')
  const [adminPage, setAdminPage] = useState('dashboard')

  // Restore the correct screen when browser Back/Forward is used.
  useEffect(() => {
    const path = location.pathname

    // Reset nested page selections.
    setShowBrowseJobs(false)
    setShowMyApplications(false)
    setShowEducation(false)
    setShowMySkills(false)
    setShowStudentProfile(false)
    setRecruiterPage('dashboard')
    setAdminPage('dashboard')

    if (path === '/') {
      if (location.state?.loggedOut) {
        setPage('home')
        setRole('')
      } else if (studentData) {
        setPage('studentDashboard')
      } else if (recruiterData) {
        setPage('recruiterDashboard')
      } else if (adminData) {
        setPage('adminDashboard')
      } else {
        setPage('home')
      }
      return
    }

    if (path === '/roles') {
      setPage('roles')
      return
    }

    if (path === '/login') {
      setPage('login')
      setRole(location.state?.role || '')
      return
    }

    if (path === '/register') {
      setPage('register')
      setRole('Student')
      return
    }

    if (path.startsWith('/student')) {
      if (!studentData) {
        navigate('/', {
          replace: true,
          state: { loggedOut: true }
        })
        return
      }

      setPage('studentDashboard')

      if (path === '/student/browse-jobs') {
        setShowBrowseJobs(true)
      } else if (path === '/student/applications') {
        setShowMyApplications(true)
      } else if (path === '/student/education') {
        setShowEducation(true)
      } else if (path === '/student/skills') {
        setShowMySkills(true)
      } else if (path === '/student/profile') {
        setShowStudentProfile(true)
      }
      return
    }

    if (path.startsWith('/recruiter')) {
      if (!recruiterData) {
        navigate('/', {
          replace: true,
          state: { loggedOut: true }
        })
        return
      }

      setPage('recruiterDashboard')

      if (path === '/recruiter/post-job') {
        setRecruiterPage('postJob')
      } else if (path === '/recruiter/manage-jobs') {
        setRecruiterPage('manageJobs')
      } else if (path === '/recruiter/applications') {
        setRecruiterPage('applications')
      }
      return
    }

    if (path.startsWith('/admin')) {
      if (!adminData) {
        navigate('/', {
          replace: true,
          state: { loggedOut: true }
        })
        return
      }

      setPage('adminDashboard')

      if (path === '/admin/students') {
        setAdminPage('students')
      } else if (path === '/admin/companies') {
        setAdminPage('companies')
      } else if (path === '/admin/applications') {
        setAdminPage('applications')
      }
      return
    }

    // Unknown paths return to Home.
    setPage('home')
    navigate('/', { replace: true })
  }, [
    location.key,
    location.pathname,
    studentData,
    recruiterData,
    adminData,
    navigate
  ])

  // LOGIN
  const handleLogin = async (event) => {
    event.preventDefault()
    setLoginMessage('')
    setLoading(true)

    try {
      const cleanEmail = email.trim()

      if (role === 'Student') {
        const data = await studentLogin(cleanEmail, password)

        setStudentData(data)
        localStorage.setItem('careerbridgeStudent', JSON.stringify(data))

        setLoginMessage('Student login successful!')
        goToPage('/student')

      } else if (role === 'Recruiter') {
        const data = await companyLogin(cleanEmail, password)

        setRecruiterData(data)
        localStorage.setItem('careerbridgeCompany', JSON.stringify(data))

        setRecruiterPage('dashboard')
        setLoginMessage('Recruiter login successful!')
        goToPage('/recruiter')

      } else if (role === 'Admin') {
        const data = await adminLogin(cleanEmail, password)

        setAdminData(data)
        localStorage.setItem('careerbridgeAdmin', JSON.stringify(data))

        setAdminPage('dashboard')
        setLoginMessage('Admin login successful!')
        goToPage('/admin')

      } else {
        throw new Error('Please select a valid login role.')
      }

    } catch (error) {
      setLoginMessage(error.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // LOGOUT
  const handleLogout = () => {
    setStudentData(null)
    setRecruiterData(null)
    setAdminData(null)

    localStorage.removeItem('careerbridgeStudent')
    localStorage.removeItem('careerbridgeCompany')
    localStorage.removeItem('careerbridgeAdmin')

    setRole('')
    setEmail('')
    setPassword('')
    setLoginMessage('')

    setShowBrowseJobs(false)
    setShowMyApplications(false)
    setShowEducation(false)
    setShowMySkills(false)
    setShowStudentProfile(false)

    setRecruiterPage('dashboard')
    setAdminPage('dashboard')

    goToPage('/', { loggedOut: true })
  }

  // OPEN LOGIN
  const openLogin = (selectedRole) => {
    setRole(selectedRole)
    setEmail('')
    setPassword('')
    setLoginMessage('')

    goToPage('/login', { role: selectedRole })
  }

  // OPEN STUDENT REGISTRATION
  const openRegistration = () => {
    setRole('Student')
    setLoginMessage('')

    goToPage('/register')
  }

  // REGISTRATION SUCCESS
  const handleRegistrationSuccess = () => {
    setRole('Student')
    setEmail('')
    setPassword('')
    setLoginMessage('')

    goToPage('/login', { role: 'Student' })
  }

  // RETURN TO STUDENT DASHBOARD
  const backToDashboard = () => {
    goToPage('/student')
  }

  // UPDATE STUDENT PROFILE
  const handleProfileUpdated = (updatedStudent) => {
    setStudentData(updatedStudent)
    localStorage.setItem(
      'careerbridgeStudent',
      JSON.stringify(updatedStudent)
    )
  }

  // RECRUITER MODULES
  if (page === 'recruiterDashboard' && recruiterData) {

    if (recruiterPage === 'postJob') {
      return (
        <PostJob
          company={recruiterData}
          onBack={() => goToPage('/recruiter')}
        />
      )
    }

    if (recruiterPage === 'manageJobs') {
      return (
        <ManageJobs
          company={recruiterData}
          onBack={() => goToPage('/recruiter')}
        />
      )
    }

    if (recruiterPage === 'applications') {
      return (
        <RecruiterApplications
          company={recruiterData}
          onBack={() => goToPage('/recruiter')}
        />
      )
    }

    return (
      <RecruiterDashboard
        company={recruiterData}
        onLogout={handleLogout}
        onPostJob={() => goToPage('/recruiter/post-job')}
        onManageJobs={() => goToPage('/recruiter/manage-jobs')}
        onViewApplications={() => goToPage('/recruiter/applications')}
      />
    )
  }

  // ADMIN MODULES
  if (page === 'adminDashboard' && adminData) {

    if (adminPage === 'students') {
      return <AdminStudents onBack={() => goToPage('/admin')} />
    }

    if (adminPage === 'companies') {
      return <AdminCompanies onBack={() => goToPage('/admin')} />
    }

    if (adminPage === 'applications') {
      return <AdminApplications onBack={() => goToPage('/admin')} />
    }

    return (
      <AdminDashboard
        admin={adminData}
        onLogout={handleLogout}
        onManageStudents={() => goToPage('/admin/students')}
        onVerifyCompanies={() => goToPage('/admin/companies')}
        onManageApplications={() => goToPage('/admin/applications')}
      />
    )
  }

  // STUDENT MODULES
  if (page === 'studentDashboard' && studentData) {

    if (showBrowseJobs) {
      return (
        <BrowseJobs
          student={studentData}
          onBack={backToDashboard}
        />
      )
    }

    if (showMyApplications) {
      return (
        <MyApplications
          student={studentData}
          onBack={backToDashboard}
        />
      )
    }

    if (showEducation) {
      return (
        <Education
          student={studentData}
          onBack={backToDashboard}
        />
      )
    }

    if (showMySkills) {
      return (
        <MySkills
          student={studentData}
          onBack={backToDashboard}
        />
      )
    }

    if (showStudentProfile) {
      return (
        <StudentProfile
          student={studentData}
          onBack={backToDashboard}
          onProfileUpdated={handleProfileUpdated}
        />
      )
    }

    return (
      <StudentDashboard
        student={studentData}
        onLogout={handleLogout}
        onBrowseJobs={() => goToPage('/student/browse-jobs')}
        onMyApplications={() => goToPage('/student/applications')}
        onEducation={() => goToPage('/student/education')}
        onMySkills={() => goToPage('/student/skills')}
        onEditProfile={() => goToPage('/student/profile')}
      />
    )
  }

  // MAIN APPLICATION PAGES
  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800">

      {/* HOME PAGE */}
      {page === 'home' && (
        <>
          <nav className="flex w-full items-center justify-between bg-white px-6 py-5 shadow-sm">
            <h2 className="text-2xl font-bold text-indigo-700">
              CareerBridge
            </h2>

            <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
              <a href="#home" className="hover:text-indigo-600">Home</a>
              <a href="#about" className="hover:text-indigo-600">About</a>
              <a href="#features" className="hover:text-indigo-600">Features</a>
              <a href="#contact" className="hover:text-indigo-600">Contact</a>
            </div>

            <button
              onClick={() => goToPage('/roles')}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
            >
              Get Started
            </button>
          </nav>

          <section
            id="home"
            className="flex min-h-[560px] items-center bg-gradient-to-br from-indigo-950 via-indigo-800 to-blue-700 px-6 py-20 text-white"
          >
            <div className="mx-auto w-full max-w-7xl">
              <p className="mb-5 text-sm font-bold tracking-[0.2em] text-indigo-200">
                YOUR CAREER JOURNEY STARTS HERE
              </p>

              <h1 className="max-w-3xl text-4xl font-extrabold leading-tight md:text-6xl">
                Connect Your Skills.
                <br />
                Discover Your Future.
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-8 text-indigo-100">
                CareerBridge connects students, recruiters, and administrators
                through one platform for internships and placement opportunities.
              </p>

              <button
                onClick={() => goToPage('/roles')}
                className="mt-9 rounded-lg bg-white px-7 py-3.5 font-bold text-indigo-700 shadow-lg hover:bg-indigo-50"
              >
                Explore CareerBridge
              </button>
            </div>
          </section>

          <section id="about" className="px-6 py-20 text-center">
            <p className="text-sm font-bold tracking-widest text-indigo-600">
              ABOUT CAREERBRIDGE
            </p>

            <h2 className="mt-3 text-3xl font-bold text-slate-900 md:text-4xl">
              One Platform. Multiple Opportunities.
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-slate-600">
              Manage placements, discover opportunities, and connect talented
              students with recruiters.
            </p>

            <div
              id="features"
              className="mx-auto mt-12 grid max-w-7xl gap-7 md:grid-cols-3"
            >
              {[
                {
                  icon: '🎓',
                  title: 'Students',
                  description:
                    'Create your profile, manage skills, explore jobs, and track applications.',
                },
                {
                  icon: '🏢',
                  title: 'Recruiters',
                  description:
                    'Connect with talented students and manage internship and placement opportunities.',
                },
                {
                  icon: '⚙️',
                  title: 'Administrators',
                  description:
                    'Manage students, verify companies, and monitor placement activities.',
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="text-4xl">{feature.icon}</div>
                  <h3 className="mt-5 text-xl font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-3 leading-7 text-slate-600">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <footer
            id="contact"
            className="bg-slate-950 px-6 py-10 text-center text-white"
          >
            <h2 className="text-2xl font-bold">CareerBridge</h2>
            <p className="mt-2 text-slate-300">
              Connecting students with career opportunities.
            </p>
            <p className="mt-5 text-sm text-slate-400">
              © 2026 CareerBridge. All rights reserved.
            </p>
          </footer>
        </>
      )}

      {/* ROLE SELECTION PAGE */}
      {page === 'roles' && (
        <section className="min-h-screen px-6 py-10">
          <button
            onClick={() => goToPage('/')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            ← Back to Home
          </button>

          <div className="mx-auto mt-16 max-w-6xl text-center">
            <p className="text-sm font-bold tracking-widest text-indigo-600">
              WELCOME TO CAREERBRIDGE
            </p>

            <h1 className="mt-3 text-4xl font-extrabold text-slate-900">
              Choose Your Role
            </h1>

            <p className="mt-3 text-slate-600">
              Select your account type to continue.
            </p>

            <div className="mt-12 grid gap-7 md:grid-cols-3">
              {[
                {
                  icon: '🎓',
                  title: 'Student',
                  description:
                    'Access your profile, discover jobs, and manage your applications.',
                  action: () => openLogin('Student'),
                  button: 'Student Login',
                },
                {
                  icon: '🏢',
                  title: 'Recruiter',
                  description:
                    'Manage your company profile and placement opportunities.',
                  action: () => openLogin('Recruiter'),
                  button: 'Recruiter Login',
                },
                {
                  icon: '⚙️',
                  title: 'Admin',
                  description:
                    'Manage students, companies, and placement applications.',
                  action: () => openLogin('Admin'),
                  button: 'Admin Login',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
                >
                  <div className="text-5xl">{item.icon}</div>

                  <h2 className="mt-5 text-2xl font-bold text-slate-900">
                    {item.title}
                  </h2>

                  <p className="mt-3 min-h-14 text-slate-600">
                    {item.description}
                  </p>

                  <button
                    onClick={item.action}
                    className="mt-7 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                  >
                    {item.button}
                  </button>

                  {item.title === 'Student' && (
                    <button
                      onClick={openRegistration}
                      className="mt-3 w-full rounded-lg border border-indigo-200 px-5 py-3 font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      Create Student Account
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* STUDENT REGISTRATION PAGE */}
      {page === 'register' && (
        <StudentRegistration
          onBack={() => goToPage('/roles')}
          onRegistrationSuccess={handleRegistrationSuccess}
        />
      )}

      {/* LOGIN PAGE */}
      {page === 'login' && (
        <section className="flex min-h-screen w-full flex-col lg:flex-row">

          <div className="flex w-full flex-col justify-between bg-gradient-to-br from-indigo-950 via-indigo-800 to-blue-700 p-8 text-white lg:min-h-screen lg:w-1/2 lg:p-14">

            <button
              onClick={() => goToPage('/')}
              type="button"
              className="flex w-fit items-center gap-3 text-xl font-bold"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg font-extrabold text-indigo-700">
                CB
              </span>
              CareerBridge
            </button>

            <div className="my-12">
              <span className="text-xs font-bold tracking-[0.2em] text-indigo-200">
                YOUR NEXT CHAPTER STARTS HERE
              </span>

              <h2 className="mt-5 text-4xl font-extrabold leading-tight md:text-5xl">
                Build your future.
                <br />
                Make your move.
              </h2>

              <p className="mt-6 max-w-lg leading-8 text-indigo-100">
                One platform connecting students, recruiters and placement
                teams with meaningful career opportunities.
              </p>

              <div className="mt-9 space-y-4 text-sm font-medium text-indigo-100">
                <div>✓ Discover opportunities</div>
                <div>✓ Track your progress</div>
                <div>✓ Connect with employers</div>
              </div>
            </div>

            <p className="text-xs text-indigo-200">
              © 2026 CareerBridge. All rights reserved.
            </p>
          </div>

          <div className="flex w-full items-center justify-center bg-slate-50 px-6 py-12 lg:min-h-screen lg:w-1/2">
            <div className="w-full max-w-md">

              <button
                onClick={() => goToPage('/roles')}
                type="button"
                className="mb-12 text-sm font-semibold text-slate-500 hover:text-indigo-700"
              >
                ← Back to role selection
              </button>

              <div className="mb-8">
                <span className="text-xs font-bold tracking-widest text-indigo-600">
                  {role} PORTAL
                </span>

                <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
                  Welcome back
                </h1>

                <p className="mt-2 text-slate-500">
                  Enter your account details to continue.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email address
                  </label>

                  <input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="username"
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>

                  <input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 rounded-lg bg-indigo-600 px-5 py-3.5 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Signing in...' : 'Sign in to your account'}
                  {!loading && <span>→</span>}
                </button>
              </form>

              {loginMessage && (
                <p
                  role="status"
                  className="mt-5 rounded-lg bg-indigo-50 p-3 text-sm font-medium text-indigo-700"
                >
                  {loginMessage}
                </p>
              )}

              {role === 'Student' && (
                <p className="mt-7 text-center text-sm text-slate-600">
                  Don't have a student account?{' '}

                  <button
                    type="button"
                    onClick={openRegistration}
                    className="font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    Register here
                  </button>
                </p>
              )}

              <p className="mt-10 text-center text-xs text-slate-400">
                Your career journey, connected in one place.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default App
