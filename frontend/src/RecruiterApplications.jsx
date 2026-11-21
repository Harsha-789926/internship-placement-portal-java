
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://localhost:8080/api'

function RecruiterApplications({ company, onBack }) {
  const [applications, setApplications] = useState([])
  const [jobs, setJobs] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadApplications() {
    try {
      setLoading(true)
      setMessage('')

      const jobsResponse = await fetch(
        `${API_BASE_URL}/jobs/company/${company.companyId}`
      )

      const jobsData = await jobsResponse.json().catch(() => [])

      if (!jobsResponse.ok) {
        throw new Error('Unable to load company jobs')
      }

      const companyJobs = Array.isArray(jobsData) ? jobsData : []
      setJobs(companyJobs)

      const applicationResults = await Promise.all(
        companyJobs.map(async (job) => {
          const response = await fetch(
            `${API_BASE_URL}/applications/job/${job.jobId}`
          )

          const data = await response.json().catch(() => [])

          if (!response.ok) {
            throw new Error(`Unable to load applications for job ${job.jobId}`)
          }

          return Array.isArray(data) ? data : []
        })
      )

      const allApplications = applicationResults.flat()
      setApplications(allApplications)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApplications()
  }, [company.companyId])

  async function updateStatus(applicationId, status) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/applications/${applicationId}/status`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'text/plain' },
          body: status,
        }
      )

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || data.error || 'Unable to update status')
      }

      setMessage(`Application ${applicationId} updated to ${status}.`)
      await loadApplications()
    } catch (error) {
      setMessage(error.message)
    }
  }

  function getJobTitle(jobId) {
    const job = jobs.find((item) => item.jobId === jobId)
    return job ? job.title : 'Unknown Job'
  }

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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-600">
          Loading applications...
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <button
            onClick={onBack}
            className="mb-5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            ← Back to Dashboard
          </button>

          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Applications Received
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Company:{' '}
            <span className="font-semibold text-slate-800">
              {company.companyName}
            </span>
          </p>
        </div>

        {message && (
          <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            {message}
          </div>
        )}

        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900">
            Student Applications
          </h3>

          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
            {applications.length}{' '}
            {applications.length === 1 ? 'Application' : 'Applications'}
          </span>
        </div>

        {applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-semibold text-slate-800">
              No applications received
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              No students have applied for your jobs yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {applications.map((application) => (
              <div
                key={application.applicationId}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Application #{application.applicationId}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {getJobTitle(application.jobId)}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(application.status)}`}
                  >
                    {application.status}
                  </span>
                </div>

                <div className="space-y-3 text-sm text-slate-600">
                  <p>
                    <span className="font-semibold text-slate-800">Job ID:</span>{' '}
                    {application.jobId}
                  </p>

                  <p>
                    <span className="font-semibold text-slate-800">
                      Student ID:
                    </span>{' '}
                    {application.studentId}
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

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <label
                    htmlFor={`status-${application.applicationId}`}
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Update Application Status
                  </label>

                  <select
                    id={`status-${application.applicationId}`}
                    value={application.status}
                    onChange={(event) =>
                      updateStatus(application.applicationId, event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="Applied">Applied</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Selected">Selected</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default RecruiterApplications
