import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { studentLogin, companyLogin, adminLogin, companyRegister } from './services/api'

import StudentDashboard from './StudentDashboard'
import InterviewDetails from './InterviewDetails'
import StudentInterviews from './StudentInterviews'
import StudentAptitudeResults from './StudentAptitudeResults'
import RecruiterDashboard from './RecruiterDashboard'
import AdminDashboard from './AdminDashboard'
import AdminCompanies from './AdminCompanies'
import AdminApplications from './AdminApplications'

import BrowseJobs from './BrowseJobs'
import MyApplications from './MyApplications'
import Education from './Education'
import MySkills from './MySkills'
import StudentProfile from './StudentProfile'
import MyProjects from './MyProjects'
import MyCareerInterests from './MyCareerInterests'
import AdminStudents from './AdminStudents'

import PostJob from './PostJob'
import ManageJobs from './ManageJobs'
import RecruiterApplications from './RecruiterApplications'
import RecruiterAptitudeTests from './RecruiterAptitudeTests'
import RecruiterAssessmentResults from './RecruiterAssessmentResults'
import RecruiterInterviewDetails from './RecruiterInterviewDetails'

/* ---------- Static content ---------- */

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'contact', label: 'Contact' }
]

const FEATURES = [
  {
    icon: '🎓',
    title: 'Students',
    description: 'Build a standout profile and land your first opportunity.',
    points: ['Showcase skills & projects', 'Browse and apply to jobs', 'Track every application']
  },
  {
    icon: '🏢',
    title: 'Recruiters',
    description: 'Find the right talent without the back-and-forth.',
    points: ['Post internships & jobs', 'Review applicants in one place', 'Manage openings easily']
  },
  {
    icon: '⚙️',
    title: 'Administrators',
    description: 'Keep placement activity organised and trustworthy.',
    points: ['Manage student records', 'Verify companies', 'Monitor all applications']
  }
]

const STEPS = [
  { number: '1', title: 'Choose your role', description: 'Sign in as a student, recruiter or admin.' },
  { number: '2', title: 'Set up your space', description: 'Complete your profile or post your openings.' },
  { number: '3', title: 'Connect & grow', description: 'Apply, review and track progress in real time.' }
]

const STATS = [
  { value: '3', label: 'Dedicated portals' },
  { value: '1', label: 'Connected platform' },
  { value: '24/7', label: 'Access anywhere' }
]

const ROLES = [
  {
    key: 'Student',
    icon: '🎓',
    title: 'Student',
    description: 'Access your profile, discover jobs, and manage your applications.',
    button: 'Continue as Student',
    iconBg: 'bg-violet-100',
    ring: 'hover:border-violet-400 focus-visible:ring-violet-300',
    btn: 'bg-violet-600 hover:bg-violet-700'
  },
  {
    key: 'Recruiter',
    icon: '🏢',
    title: 'Recruiter',
    description: 'Post openings, review applicants and manage your company.',
    button: 'Continue as Recruiter',
    iconBg: 'bg-emerald-100',
    ring: 'hover:border-emerald-400 focus-visible:ring-emerald-300',
    btn: 'bg-emerald-600 hover:bg-emerald-700'
  },
  {
    key: 'Admin',
    icon: '⚙️',
    title: 'Admin',
    description: 'Manage students, verify companies, and oversee applications.',
    button: 'Continue as Admin',
    iconBg: 'bg-amber-100',
    ring: 'hover:border-amber-400 focus-visible:ring-amber-300',
    btn: 'bg-slate-800 hover:bg-slate-900'
  }
]

function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const goToPage = (path, state = {}) => {
    navigate(path, { state })
  }

  const [studentData, setStudentData] = useState(() => {
    try {
      const savedStudent = localStorage.getItem('careerbridgeStudent')
      return savedStudent ? JSON.parse(savedStudent) : null
    } catch {
      localStorage.removeItem('careerbridgeStudent')
      return null
    }
  })

  const [recruiterData, setRecruiterData] = useState(() => {
    try {
      const savedRecruiter = localStorage.getItem('careerbridgeCompany')
      return savedRecruiter ? JSON.parse(savedRecruiter) : null
    } catch {
      localStorage.removeItem('careerbridgeCompany')
      return null
    }
  })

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
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loginMessage, setLoginMessage] = useState('')
  const [loginError, setLoginError] = useState(false)
  const [registrationData, setRegistrationData] = useState({
    companyId: '',
    companyName: '',
    email: '',
    password: '',
    contactNo: '',
    location: ''
  })
  const [registrationMessage, setRegistrationMessage] = useState('')
  const [registrationError, setRegistrationError] = useState(false)
  const [registrationLoading, setRegistrationLoading] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const [showBrowseJobs, setShowBrowseJobs] = useState(false)
  const [showMyApplications, setShowMyApplications] = useState(false)
  const [showEducation, setShowEducation] = useState(false)
  const [showMySkills, setShowMySkills] = useState(false)
  const [showStudentProfile, setShowStudentProfile] = useState(false)
  const [showMyProjects, setShowMyProjects] = useState(false)
  const [showMyCareerInterests, setShowMyCareerInterests] = useState(false)
  const [selectedInterviewApplicationId, setSelectedInterviewApplicationId] = useState(null)
  const [showStudentInterviews, setShowStudentInterviews] = useState(false)
  const [showStudentAptitudeResults, setShowStudentAptitudeResults] = useState(false)

  const [recruiterPage, setRecruiterPage] = useState('dashboard')
  const [selectedRecruiterApplicationId, setSelectedRecruiterApplicationId] = useState(null)
  const [adminPage, setAdminPage] = useState('dashboard')

  // Restore the correct screen for browser Back and Forward.
  useEffect(() => {
    const path = location.pathname

    setShowBrowseJobs(false)
    setShowMyApplications(false)
    setShowEducation(false)
    setShowMySkills(false)
    setShowStudentProfile(false)
    setShowMyProjects(false)
    setShowMyCareerInterests(false)
    setSelectedInterviewApplicationId(null)
    setShowStudentInterviews(false)
    setShowStudentAptitudeResults(false)
    setRecruiterPage('dashboard')
    setSelectedRecruiterApplicationId(null)
    setAdminPage('dashboard')
    setMenuOpen(false)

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
      const selectedRole = location.state?.role
      // A refresh loses the chosen role, so send people back to pick one.
      if (!selectedRole) {
        navigate('/roles', { replace: true })
        return
      }
      setPage('login')
      setRole(selectedRole)
      return
    }

    if (path === '/register') {
      setPage('register')
      setRole('Recruiter')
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

      if (path === '/student/aptitude-results') {
        setShowStudentAptitudeResults(true)
        return
      }

      if (path === '/student/interviews') {
        setShowStudentInterviews(true)
        return
      }

      if (path.startsWith('/student/interviews/')) {
        const applicationId = path.split('/')[3]
        if (!applicationId || !/^\d+$/.test(applicationId)) {
          navigate('/student', { replace: true })
          return
        }
        setSelectedInterviewApplicationId(applicationId)
        return
      }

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
      } else if (path === '/student/projects') {
        setShowMyProjects(true)
      } else if (path === '/student/career-interests') {
        setShowMyCareerInterests(true)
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
      } else if (path === '/recruiter/aptitude-tests') {
        setRecruiterPage('aptitudeTests')
      } else if (path === '/recruiter/assessment-results') {
        setRecruiterPage('assessmentResults')
      } else if (path.startsWith('/recruiter/interviews/')) {
        const applicationId = path.split('/')[3]
        if (!applicationId || !/^\d+$/.test(applicationId)) {
          navigate('/recruiter', { replace: true })
          return
        }
        setSelectedRecruiterApplicationId(applicationId)
        setRecruiterPage('interviewDetails')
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

  // Login
  const handleLogin = async (event) => {
    event.preventDefault()
    setLoginMessage('')
    setLoginError(false)
    setLoading(true)

    try {
      const cleanEmail = email.trim()
      if (!/^[A-Za-z]/.test(cleanEmail)) {
        throw new Error('Email address must start with a letter, not a number.')
      }

      if (role === 'Student') {
        const data = await studentLogin(cleanEmail, password)

        setStudentData(data)
        localStorage.setItem('careerbridgeStudent', JSON.stringify(data))

        goToPage('/student')

      } else if (role === 'Recruiter') {
        const data = await companyLogin(cleanEmail, password)

        setRecruiterData(data)
        localStorage.setItem('careerbridgeCompany', JSON.stringify(data))

        setRecruiterPage('dashboard')
        goToPage('/recruiter')

      } else if (role === 'Admin') {
        const data = await adminLogin(cleanEmail, password)

        setAdminData(data)
        localStorage.setItem('careerbridgeAdmin', JSON.stringify(data))

        setAdminPage('dashboard')
        goToPage('/admin')

      } else {
        throw new Error('Please select a valid login role.')
      }

    } catch (error) {
      setLoginError(true)
      setLoginMessage(error.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Company registration
  const handleCompanyRegister = async (event) => {
    event.preventDefault()
    setRegistrationMessage('')
    setRegistrationError(false)
    setRegistrationLoading(true)

    try {
      const cleanCompanyEmail = registrationData.email.trim()
      if (!/^[A-Za-z]/.test(cleanCompanyEmail)) {
        throw new Error('Email address must start with a letter, not a number.')
      }

      const payload = {
        ...registrationData,
        companyId: Number(registrationData.companyId),
        companyName: registrationData.companyName.trim(),
        email: cleanCompanyEmail
      }

      await companyRegister(payload)
      setRegistrationMessage(
        'Registration submitted successfully. Your account is pending admin verification. You can sign in after it is approved.'
      )
      setRegistrationData({
        companyId: '',
        companyName: '',
        email: '',
        password: '',
        contactNo: '',
        location: ''
      })
    } catch (error) {
      setRegistrationError(true)
      setRegistrationMessage(error.message || 'Company registration failed. Please try again.')
    } finally {
      setRegistrationLoading(false)
    }
  }

  // Logout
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
    setShowPassword(false)
    setLoginMessage('')
    setLoginError(false)

    setShowBrowseJobs(false)
    setShowMyApplications(false)
    setShowEducation(false)
    setShowMySkills(false)
    setShowStudentProfile(false)
    setShowMyProjects(false)
    setShowMyCareerInterests(false)

    setRecruiterPage('dashboard')
    setSelectedRecruiterApplicationId(null)
    setAdminPage('dashboard')

    goToPage('/', { loggedOut: true })
  }

  const openLogin = (selectedRole) => {
    setRole(selectedRole)
    setEmail('')
    setPassword('')
    setShowPassword(false)
    setLoginMessage('')
    setLoginError(false)
    goToPage('/login', { role: selectedRole })
  }

  const backToDashboard = () => {
    goToPage('/student')
  }

  const handleProfileUpdated = (updatedStudent) => {
    setStudentData(updatedStudent)
    localStorage.setItem(
      'careerbridgeStudent',
      JSON.stringify(updatedStudent)
    )
  }

  const scrollToSection = (id) => {
    setMenuOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Recruiter modules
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

    if (recruiterPage === 'aptitudeTests') {
      return (
        <RecruiterAptitudeTests
          company={recruiterData}
          onBack={() => goToPage('/recruiter')}
        />
      )
    }

    if (recruiterPage === 'assessmentResults') {
      return (
        <RecruiterAssessmentResults
          company={recruiterData}
          onBack={() => goToPage('/recruiter')}
        />
      )
    }

    if (recruiterPage === 'interviewDetails' && selectedRecruiterApplicationId) {
      return (
        <RecruiterInterviewDetails
          applicationId={selectedRecruiterApplicationId}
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
        onAptitudeTests={() => goToPage('/recruiter/aptitude-tests')}
        onAssessmentResults={() => goToPage('/recruiter/assessment-results')}
        onManageInterview={(applicationId) =>
          goToPage(`/recruiter/interviews/${applicationId}`)
        }
      />
    )
  }

  // Admin modules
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

  // Student modules
  if (page === 'studentDashboard' && studentData) {
    if (showStudentAptitudeResults) {
      return (
        <StudentAptitudeResults
          results={location.state?.results || []}
          onBack={() => goToPage('/student')}
        />
      )
    }

    if (showStudentInterviews) {
      return (
        <StudentInterviews
          student={studentData}
          onBack={() => goToPage('/student')}
          onViewRounds={(applicationId) => goToPage(`/student/interviews/${applicationId}`)}
        />
      )
    }

    if (selectedInterviewApplicationId) {
      return (
        <InterviewDetails
          applicationId={selectedInterviewApplicationId}
          student={studentData}
          onBack={() => goToPage('/student')}
        />
      )
    }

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

    if (showMyProjects) {
      return (
        <MyProjects
          student={studentData}
          onBack={backToDashboard}
        />
      )
    }

    if (showMyCareerInterests) {
      return (
        <MyCareerInterests
          student={studentData}
          onBack={backToDashboard}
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
        onMyProjects={() => goToPage('/student/projects')}
        onMyCareerInterests={() => goToPage('/student/career-interests')}
        onViewAllInterviews={() => goToPage('/student/interviews')}
        onViewAllAptitudeResults={(results) => goToPage('/student/aptitude-results', { results })}
        onViewInterviewDetails={(applicationId) => {
          if (applicationId) goToPage(`/student/interviews/${applicationId}`)
        }}
      />
    )
  }

  const activeRole = ROLES.find((item) => item.key === role)

  // Main application pages
  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800 antialiased">

      {/* Home page */}
      {page === 'home' && (
        <>
          <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur">
            <nav
              aria-label="Main navigation"
              className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4"
            >
              <button
                type="button"
                onClick={() => scrollToSection('home')}
                className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-200"
              >
                <span className="text-xl font-bold text-slate-900">CareerBridge</span>
              </button>

              <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
                {NAV_LINKS.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className="rounded transition hover:text-violet-600 focus:outline-none focus-visible:text-violet-600 focus-visible:underline"
                  >
                    {link.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => goToPage('/roles')}
                  className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300"
                >
                  Get Started
                </button>

                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-label="Toggle menu"
                  aria-expanded={menuOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-lg text-slate-700 md:hidden"
                >
                  {menuOpen ? '✕' : '☰'}
                </button>
              </div>
            </nav>

            {menuOpen && (
              <div className="border-t border-slate-200 bg-white px-6 py-3 md:hidden">
                {NAV_LINKS.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className="block w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            )}
          </header>

          <main>
            {/* Hero */}
            <section
              id="home"
              className="relative flex min-h-[600px] items-center overflow-hidden bg-gradient-to-br from-violet-950 via-violet-800 to-fuchsia-700 px-6 py-24 text-white"
            >
              <div aria-hidden="true" className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-fuchsia-400/20 blur-3xl" />
              <div aria-hidden="true" className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />

              <div className="relative mx-auto w-full max-w-7xl">
                <p className="mb-5 inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold tracking-[0.2em] text-violet-100">
                  YOUR CAREER JOURNEY STARTS HERE
                </p>

                <h1 className="max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
                  Connect Your Skills.
                  <br />
                  <span className="text-violet-200">Discover Your Future.</span>
                </h1>

                <p className="mt-6 max-w-2xl text-lg leading-8 text-violet-100">
                  CareerBridge connects students, recruiters, and administrators
                  through one platform for internships and placement opportunities.
                </p>

                <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => goToPage('/roles')}
                    className="rounded-lg bg-white px-7 py-3.5 font-bold text-violet-700 shadow-lg transition hover:bg-violet-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
                  >
                    Explore CareerBridge →
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('how-it-works')}
                    className="rounded-lg border border-white/40 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
                  >
                    See how it works
                  </button>
                </div>

                <dl className="mt-14 grid max-w-xl grid-cols-3 gap-6 border-t border-white/20 pt-8">
                  {STATS.map((stat) => (
                    <div key={stat.label}>
                      <dt className="text-xs text-violet-200">{stat.label}</dt>
                      <dd className="mt-1 text-2xl font-extrabold">{stat.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            {/* About */}
            <section id="about" className="scroll-mt-20 px-6 py-20 text-center">
              <p className="text-sm font-bold tracking-widest text-violet-600">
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
                className="mx-auto mt-12 grid max-w-7xl scroll-mt-24 gap-7 md:grid-cols-3"
              >
                {FEATURES.map((feature) => (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 bg-white p-8 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-50 text-3xl">
                      {feature.icon}
                    </div>
                    <h3 className="mt-5 text-xl font-bold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-2 leading-7 text-slate-600">
                      {feature.description}
                    </p>
                    <ul className="mt-5 space-y-2 text-sm text-slate-600">
                      {feature.points.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <span className="font-bold text-violet-600">✓</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* How it works */}
            <section id="how-it-works" className="scroll-mt-20 bg-white px-6 py-20">
              <div className="mx-auto max-w-5xl text-center">
                <p className="text-sm font-bold tracking-widest text-violet-600">
                  HOW IT WORKS
                </p>
                <h2 className="mt-3 text-3xl font-bold text-slate-900 md:text-4xl">
                  Get started in three steps
                </h2>

                <ol className="mt-12 grid gap-8 md:grid-cols-3">
                  {STEPS.map((step) => (
                    <li key={step.number} className="flex flex-col items-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-lg font-bold text-white">
                        {step.number}
                      </span>
                      <h3 className="mt-4 text-lg font-bold text-slate-900">{step.title}</h3>
                      <p className="mt-2 text-slate-600">{step.description}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {/* CTA band */}
            <section className="px-6 py-20">
              <div className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-r from-violet-700 to-fuchsia-600 px-8 py-14 text-center text-white shadow-xl">
                <h2 className="text-3xl font-extrabold">Ready to build your career bridge?</h2>
                <p className="mx-auto mt-3 max-w-xl text-violet-100">
                  Pick your role and jump straight into your dashboard.
                </p>
                <button
                  type="button"
                  onClick={() => goToPage('/roles')}
                  className="mt-8 rounded-lg bg-white px-7 py-3.5 font-bold text-violet-700 transition hover:bg-violet-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
                >
                  Get Started
                </button>
              </div>
            </section>
          </main>

          <footer
            id="contact"
            className="bg-slate-950 px-6 py-12 text-center text-white"
          >
            <h2 className="text-2xl font-bold">CareerBridge</h2>
            <p className="mt-2 text-slate-300">
              Connecting students with career opportunities.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-6 text-sm text-slate-400">
              {NAV_LINKS.slice(0, 4).map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className="hover:text-white"
                >
                  {link.label}
                </button>
              ))}
            </div>
            <p className="mt-6 text-sm text-slate-500">
              © 2026 CareerBridge. All rights reserved.
            </p>
          </footer>
        </>
      )}

      {/* Role selection */}
      {page === 'roles' && (
        <section className="min-h-screen px-6 py-10">
          <button
            type="button"
            onClick={() => goToPage('/')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-200"
          >
            ← Back to Home
          </button>

          <div className="mx-auto mt-14 max-w-6xl text-center">
            <p className="text-sm font-bold tracking-widest text-violet-600">
              WELCOME TO CAREERBRIDGE
            </p>

            <h1 className="mt-3 text-4xl font-extrabold text-slate-900">
              Who are you signing in as?
            </h1>

            <p className="mt-3 text-slate-600">
              Select your account type to continue.
            </p>

            <div className="mt-12 grid gap-7 md:grid-cols-3">
              {ROLES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => openLogin(item.key)}
                  className={`group flex flex-col items-center rounded-2xl border-2 border-slate-200 bg-white p-8 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus:outline-none focus-visible:ring-4 ${item.ring}`}
                >
                  <span className={`flex h-20 w-20 items-center justify-center rounded-2xl text-4xl ${item.iconBg}`}>
                    {item.icon}
                  </span>
                  <h2 className="mt-5 text-2xl font-bold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="mt-3 min-h-14 text-slate-600">
                    {item.description}
                  </p>
                  <span className={`mt-7 w-full rounded-lg px-5 py-3 font-semibold text-white transition ${item.btn}`}>
                    {item.button} →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recruiter company registration */}
      {page === 'register' && (
        <section className="flex min-h-screen w-full flex-col lg:flex-row">
          <div className="relative hidden w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-950 via-violet-800 to-fuchsia-700 p-8 text-white sm:flex lg:min-h-screen lg:w-1/2 lg:p-14">
            <button
              onClick={() => goToPage('/')}
              type="button"
              className="relative w-fit text-xl font-bold"
            >
              CareerBridge
            </button>
            <div className="relative my-12">
              <span className="text-xs font-bold tracking-[0.2em] text-violet-200">
                GROW WITH CAREERBRIDGE
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-tight md:text-5xl">
                Connect your company with future talent.
              </h1>
              <p className="mt-6 max-w-lg leading-8 text-violet-100">
                Register your company to post opportunities and connect with students.
                Your registration will be reviewed by the placement administrator.
              </p>
            </div>
            <p className="relative text-xs text-violet-200">
              © 2026 CareerBridge. All rights reserved.
            </p>
          </div>

          <div className="flex w-full flex-1 items-center justify-center bg-slate-50 px-6 py-10 lg:min-h-screen lg:w-1/2">
            <div className="w-full max-w-lg">
              <button
                type="button"
                onClick={() => openLogin('Recruiter')}
                className="mb-6 text-sm font-semibold text-slate-500 hover:text-violet-700"
              >
                ← Back to recruiter sign in
              </button>

              <div className="mb-6">
                <span className="inline-flex rounded-full bg-violet-50 px-3 py-1 text-xs font-bold tracking-widest text-violet-700">
                  RECRUITER PORTAL
                </span>
                <h2 className="mt-4 text-3xl font-extrabold text-slate-900">
                  Register your company
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Submit your company details for admin verification.
                </p>
              </div>

              <form onSubmit={handleCompanyRegister} className="space-y-4">
                {[
                  ['companyId', 'Company ID', 'number', 'Enter your company ID'],
                  ['companyName', 'Company name', 'text', 'Enter company name'],
                  ['email', 'Email address', 'email', 'you@company.com'],
                  ['password', 'Password', 'password', 'At least 8 characters'],
                  ['contactNo', 'Contact number', 'tel', 'Enter contact number'],
                  ['location', 'Company location', 'text', 'City, state']
                ].map(([field, label, type, placeholder]) => (
                  <div key={field}>
                    <label htmlFor={`company-${field}`} className="mb-1.5 block text-sm font-semibold text-slate-700">
                      {label}
                    </label>
                    <input
                      id={`company-${field}`}
                      type={type}
                      placeholder={placeholder}
                      value={registrationData[field]}
                      onChange={(event) =>
                        setRegistrationData((current) => ({
                          ...current,
                          [field]: event.target.value
                        }))
                      }
                      required={['companyId', 'companyName', 'email', 'password'].includes(field)}
                      min={field === 'companyId' ? '1' : undefined}
                      minLength={field === 'password' ? 8 : undefined}
                      maxLength={field === 'companyName' || field === 'email' ? 100 : undefined}
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                    />
                  </div>
                ))}

                {registrationMessage && (
                  <p
                    role={registrationError ? 'alert' : 'status'}
                    className={`rounded-lg border p-3 text-sm font-medium ${
                      registrationError
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {registrationMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={registrationLoading}
                  className="flex w-full items-center justify-center rounded-lg bg-violet-600 px-5 py-3.5 font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {registrationLoading ? 'Submitting...' : 'Submit company registration'}
                </button>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* Login */}
      {page === 'login' && (
        <section className="flex min-h-screen w-full flex-col lg:flex-row">

          <div className="relative hidden w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-950 via-violet-800 to-fuchsia-700 p-8 text-white sm:flex lg:min-h-screen lg:w-1/2 lg:p-14">
            <div aria-hidden="true" className="absolute -right-20 top-1/3 h-80 w-80 rounded-full bg-fuchsia-400/20 blur-3xl" />

            <button
              onClick={() => goToPage('/')}
              type="button"
              className="relative flex w-fit items-center gap-3 text-xl font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              CareerBridge
            </button>

            <div className="relative my-12">
              <span className="text-xs font-bold tracking-[0.2em] text-violet-200">
                YOUR NEXT CHAPTER STARTS HERE
              </span>

              <h2 className="mt-5 text-4xl font-extrabold leading-tight md:text-5xl">
                Build your future.
                <br />
                Make your move.
              </h2>

              <p className="mt-6 max-w-lg leading-8 text-violet-100">
                One platform connecting students, recruiters and placement
                teams with meaningful career opportunities.
              </p>

              <div className="mt-9 space-y-4 text-sm font-medium text-violet-100">
                <div>✓ Discover opportunities</div>
                <div>✓ Track your progress</div>
                <div>✓ Connect with employers</div>
              </div>
            </div>

            <p className="relative text-xs text-violet-200">
              © 2026 CareerBridge. All rights reserved.
            </p>
          </div>

          <div className="flex w-full flex-1 items-center justify-center bg-slate-50 px-6 py-12 lg:min-h-screen lg:w-1/2">
            <div className="w-full max-w-md">

              <button
                onClick={() => goToPage('/roles')}
                type="button"
                className="mb-10 text-sm font-semibold text-slate-500 transition hover:text-violet-700 focus:outline-none focus-visible:underline"
              >
                ← Back to role selection
              </button>

              <div className="mb-8">
                <span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold tracking-widest text-violet-700">
                  <span aria-hidden="true">{activeRole?.icon}</span>
                  {role.toUpperCase()} PORTAL
                </span>

                <h1 className="mt-4 text-3xl font-extrabold text-slate-900">
                  Welcome back
                </h1>

                <p className="mt-2 text-slate-500">
                  Sign in to your {role.toLowerCase()} account to continue.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5" noValidate={false}>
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
                    pattern="^[A-Za-z].*"
                    title="Email address must start with a letter."
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="username"
                    autoFocus
                    required
                    disabled={loading}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                      disabled={loading}
                      className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-4 pr-16 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:bg-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-slate-500 hover:text-violet-700"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {loginMessage && (
                  <p
                    role={loginError ? 'alert' : 'status'}
                    className={`rounded-lg border p-3 text-sm font-medium ${
                      loginError
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-violet-200 bg-violet-50 text-violet-700'
                    }`}
                  >
                    {loginMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 rounded-lg bg-violet-600 px-5 py-3.5 font-bold text-white transition hover:bg-violet-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading && (
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    />
                  )}
                  {loading ? 'Signing in...' : 'Sign in to your account'}
                  {!loading && <span aria-hidden="true">→</span>}
                </button>
              </form>

              {role === 'Recruiter' && (
                <p className="mt-6 text-center text-sm text-slate-600">
                  Don&apos;t have a recruiter account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setRegistrationMessage('')
                      setRegistrationError(false)
                      goToPage('/register')
                    }}
                    className="font-bold text-violet-700 hover:text-violet-900"
                  >
                    Register your company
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
