
import { useEffect, useState } from 'react'
import StudentAptitudeTest from './StudentAptitudeTest'

const API = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

async function readResponse(response) {
  const text = await response.text()

  let data = null

  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!response.ok) {
    throw new Error(
      typeof data === 'string'
        ? data
        : data?.message || data?.error || 'Unable to load data'
    )
  }

  return data
}

function formatDate(value) {
  if (!value) return 'Not specified'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString()
}

function MyApplications({ student, onBack }) {
  const [applications, setApplications] = useState([])
  const [assignments, setAssignments] = useState([])
  const [testSchedules, setTestSchedules] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedAssignment, setSelectedAssignment] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      setError('')

      try {
        const [applicationsResponse, assignmentsResponse] =
          await Promise.all([
            fetch(
              `${API}/applications/student/${student.studentId}`
            ),
            fetch(
              `${API}/aptitude-assignments/student/${student.studentId}`
            )
          ])

        const applicationData =
          await readResponse(applicationsResponse)

        const assignmentData =
          await readResponse(assignmentsResponse)

        const applicationList = Array.isArray(applicationData)
          ? applicationData
          : []

        const assignmentList = Array.isArray(assignmentData)
          ? assignmentData
          : []

        // Fetch the recruiter-configured schedule for every assigned test.
        const scheduleEntries = await Promise.all(
          assignmentList.map(async assignment => {
            try {
              const response = await fetch(
                `${API}/aptitude-tests/${assignment.testId}`
              )

              if (!response.ok) {
                return [assignment.assignmentId, null]
              }

              const testData = await readResponse(response)

              return [assignment.assignmentId, testData]
            } catch {
              return [assignment.assignmentId, null]
            }
          })
        )

        if (cancelled) return

        setApplications(applicationList)
        setAssignments(assignmentList)
        setTestSchedules(
          Object.fromEntries(scheduleEntries)
        )
      } catch (err) {
        if (!cancelled) {
          setError(err.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      cancelled = true
    }
  }, [student.studentId])

  function getStatusStyle(status) {
    switch ((status || '').toLowerCase()) {
      case 'selected':
        return 'bg-green-100 text-green-700'

      case 'rejected':
        return 'bg-red-100 text-red-700'

      case 'shortlisted':
        return 'bg-blue-100 text-blue-700'

      default:
        return 'bg-amber-100 text-amber-700'
    }
  }

  function getAssignment(applicationId) {
    return assignments.find(
      assignment =>
        Number(assignment.applicationId) ===
        Number(applicationId)
    )
  }

  function getAssignmentStatusStyle(status) {
    switch ((status || '').toLowerCase()) {
      case 'submitted':
        return 'bg-green-100 text-green-700'

      case 'in progress':
        return 'bg-blue-100 text-blue-700'

      case 'expired':
        return 'bg-red-100 text-red-700'

      default:
        return 'bg-amber-100 text-amber-700'
    }
  }

  function canStartTest(assignment, test) {
    if (!assignment || !test) return false

    const status = (assignment.assignmentStatus || '').toLowerCase()

    if (!['assigned', 'in progress'].includes(status)) {
      return false
    }

    const now = new Date()

    if (test.scheduledStart) {
      const start = new Date(test.scheduledStart)

      if (!Number.isNaN(start.getTime()) && now < start) {
        return false
      }
    }

    if (test.scheduledEnd) {
      const end = new Date(test.scheduledEnd)

      if (!Number.isNaN(end.getTime()) && now > end) {
        return false
      }
    }

    if (status === 'in progress' && assignment.expiresAt) {
      const expiry = new Date(assignment.expiresAt)

      if (!Number.isNaN(expiry.getTime()) && now > expiry) {
        return false
      }
    }

    return true
  }

  function getScheduleMessage(assignment, test) {
    if (!test) {
      return 'Unable to load the test schedule.'
    }

    const now = new Date()

    if (test.scheduledStart) {
      const start = new Date(test.scheduledStart)

      if (!Number.isNaN(start.getTime()) && now < start) {
        return 'The test has not started yet.'
      }
    }

    if (test.scheduledEnd) {
      const end = new Date(test.scheduledEnd)

      if (!Number.isNaN(end.getTime()) && now > end) {
        return 'The scheduled test window has ended.'
      }
    }

    if (
      assignment.assignmentStatus === 'In Progress' &&
      assignment.expiresAt
    ) {
      const expiry = new Date(assignment.expiresAt)

      if (!Number.isNaN(expiry.getTime()) && now > expiry) {
        return 'Your individual test time has expired.'
      }
    }

    return 'Your aptitude test is ready.'
  }

  if (selectedAssignment) {
    return (
      <StudentAptitudeTest
        student={student}
        assignment={selectedAssignment}
        onBack={() => {
          setSelectedAssignment(null)
          window.location.reload()
        }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">

        {/* Page heading */}
        <div className="mb-10">
          <button
            onClick={onBack}
            className="mb-8 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            ← Back to Dashboard
          </button>

          <p className="mb-2 text-xs font-bold tracking-[0.2em] text-blue-600">
            STUDENT PORTAL
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            My Applications
          </h1>

          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Track your job applications and aptitude test assignments.
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              Loading your applications and aptitude tests...
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && applications.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-slate-800">
              No applications yet
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              You haven't applied for any jobs yet.
            </p>
          </div>
        )}

        {/* Applications */}
        {!loading && !error && applications.length > 0 && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Your Submitted Applications
              </h2>

              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                {applications.length}{' '}
                {applications.length === 1
                  ? 'Application'
                  : 'Applications'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {applications.map(application => {
                const assignment = getAssignment(
                  application.applicationId
                )

                const test = assignment
                  ? testSchedules[assignment.assignmentId]
                  : null

                const status = assignment?.assignmentStatus || ''

                const startAllowed = canStartTest(
                  assignment,
                  test
                )

                return (
                  <div
                    key={application.applicationId}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                  >
                    {/* Application heading */}
                    <div className="mb-5 flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          Job ID: {application.jobId}
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                          Application #{application.applicationId}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(application.status)}`}
                      >
                        {application.status}
                      </span>
                    </div>

                    {/* Application details */}
                    <div className="space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-800">
                          Application ID:
                        </span>{' '}
                        {application.applicationId}
                      </p>

                      <p>
                        <span className="font-semibold text-slate-800">
                          Applied Date:
                        </span>{' '}
                        {formatDate(application.appliedDate)}
                      </p>

                      <p>
                        <span className="font-semibold text-slate-800">
                          Current Status:
                        </span>{' '}
                        {application.status}
                      </p>
                    </div>

                    {/* Aptitude test */}
                    <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                      <h3 className="text-lg font-bold text-slate-900">
                        Aptitude Test
                      </h3>

                      {!assignment ? (
                        <p className="mt-3 text-sm text-slate-600">
                          No aptitude test has been assigned to this application yet.
                        </p>
                      ) : (
                        <>
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <span className="text-sm font-medium text-slate-700">
                              Assignment #{assignment.assignmentId}
                            </span>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${getAssignmentStatusStyle(status)}`}
                            >
                              {status}
                            </span>
                          </div>

                          {/* Schedule details */}
                          <div className="mt-4 space-y-3 text-sm text-slate-600">

                            <p>
                              <span className="font-semibold text-slate-800">
                                Assigned:
                              </span>{' '}
                              {formatDate(assignment.assignedAt)}
                            </p>

                            <p>
                              <span className="font-semibold text-slate-800">
                                Test Starts:
                              </span>{' '}
                              {formatDate(test?.scheduledStart)}
                            </p>

                            <p>
                              <span className="font-semibold text-slate-800">
                                Recruiter Deadline:
                              </span>{' '}
                              {formatDate(test?.scheduledEnd)}
                            </p>

                            {assignment.startedAt && (
                              <p>
                                <span className="font-semibold text-slate-800">
                                  Test Started:
                                </span>{' '}
                                {formatDate(assignment.startedAt)}
                              </p>
                            )}

                            {assignment.expiresAt && (
                              <p>
                                <span className="font-semibold text-slate-800">
                                  Your Individual Deadline:
                                </span>{' '}
                                {formatDate(assignment.expiresAt)}
                              </p>
                            )}

                            {assignment.submittedAt && (
                              <p>
                                <span className="font-semibold text-slate-800">
                                  Submitted:
                                </span>{' '}
                                {formatDate(assignment.submittedAt)}
                              </p>
                            )}
                          </div>

                          {/* Start/resume */}
                          {['assigned', 'in progress'].includes(
                            status.toLowerCase()
                          ) && (
                            <>
                              <p className={`mt-4 text-sm font-semibold ${
                                startAllowed
                                  ? 'text-green-700'
                                  : 'text-red-600'
                              }`}>
                                {getScheduleMessage(assignment, test)}
                              </p>

                              <button
                                onClick={() =>
                                  setSelectedAssignment(assignment)
                                }
                                disabled={!startAllowed}
                                className="mt-5 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                              >
                                {status.toLowerCase() === 'in progress'
                                  ? 'Resume Test'
                                  : 'Start Test'}
                              </button>
                            </>
                          )}

                          {status.toLowerCase() === 'submitted' && (
                            <p className="mt-4 rounded-lg bg-green-100 p-3 text-sm font-semibold text-green-700">
                              Your aptitude test has been submitted.
                            </p>
                          )}

                          {status.toLowerCase() === 'expired' && (
                            <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm font-semibold text-red-700">
                              This aptitude test has expired.
                            </p>
                          )}

                          {!test && (
                            <p className="mt-3 text-xs text-amber-700">
                              Test schedule details could not be loaded. Please refresh the page.
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default MyApplications
