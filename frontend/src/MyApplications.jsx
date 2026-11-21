
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://localhost:8080/api'

function MyApplications({ student, onBack }) {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchApplications() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/applications/student/${student.studentId}`
        )

        if (!response.ok) {
          throw new Error('Unable to load applications')
        }

        const data = await response.json()
        setApplications(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchApplications()
  }, [student.studentId])

  function getStatusStyle(status) {
    switch (status) {
      case 'Selected':
        return 'bg-green-100 text-green-700'
      case 'Rejected':
        return 'bg-red-100 text-red-700'
      case 'Shortlisted':
        return 'bg-blue-100 text-blue-700'
      default:
        return 'bg-amber-100 text-amber-700'
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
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
            Track the progress of your job applications.
          </p>
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              Loading your applications...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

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

        {!loading && !error && applications.length > 0 && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Your Submitted Applications
              </h2>

              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                {applications.length}{' '}
                {applications.length === 1 ? 'Application' : 'Applications'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {applications.map((application) => (
                <div
                  key={application.applicationId}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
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
                      {application.appliedDate}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">
                        Current Status:
                      </span>{' '}
                      {application.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default MyApplications
