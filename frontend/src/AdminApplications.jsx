
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function AdminApplications({ onBack }) {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const fetchApplications = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_BASE_URL}/admin/applications`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to fetch applications')
      }

      setApplications(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchApplications()
  }, [])

  const updateStatus = async (applicationId, newStatus) => {
    try {
      setUpdatingId(applicationId)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_BASE_URL}/admin/applications/${applicationId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'text/plain'
          },
          body: newStatus
        }
      )

      const text = await response.text()

      if (!response.ok) {
        throw new Error(text || 'Unable to update application status')
      }

      setMessage(text || `Application ${applicationId} updated successfully.`)

      await fetchApplications()
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdatingId(null)
    }
  }

  const statusOptions = [
    'Applied',
    'Shortlisted',
    'Rejected',
    'Selected'
  ]

  const appliedCount = applications.filter(
    a => a.status === 'Applied'
  ).length

  const shortlistedCount = applications.filter(
    a => a.status === 'Shortlisted'
  ).length

  const selectedCount = applications.filter(
    a => a.status === 'Selected'
  ).length

  const rejectedCount = applications.filter(
    a => a.status === 'Rejected'
  ).length

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Applied':
        return 'bg-blue-100 text-blue-700'
      case 'Shortlisted':
        return 'bg-amber-100 text-amber-700'
      case 'Selected':
        return 'bg-green-100 text-green-700'
      case 'Rejected':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-slate-100 text-slate-700'
    }
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800">

      {/* NAVIGATION */}
      <nav className="flex w-full items-center justify-between gap-4 bg-white px-6 py-5 shadow-sm lg:px-10">
        <h2 className="text-2xl font-bold text-indigo-700">
          CareerBridge
        </h2>

        <button
          onClick={onBack}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          ← Back to Dashboard
        </button>
      </nav>

      {/* MAIN CONTENT */}
      <main className="mx-auto w-full max-w-7xl px-5 py-10 lg:px-8">

        {/* PAGE HEADING */}
        <div className="mb-8">
          <p className="text-sm font-bold tracking-widest text-indigo-600">
            ADMINISTRATION
          </p>

          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 md:text-4xl">
            Application Management
          </h1>

          <p className="mt-3 text-slate-600">
            Monitor student applications and manage their placement status.
          </p>
        </div>

        {/* APPLICATION SUMMARY */}
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Applications
              </p>

              <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
                {applications.length}
              </h2>
            </div>

            <button
              onClick={fetchApplications}
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">

            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-sm font-medium text-blue-700">
                Applied
              </p>
              <p className="mt-1 text-2xl font-bold text-blue-800">
                {appliedCount}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-700">
                Shortlisted
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-800">
                {shortlistedCount}
              </p>
            </div>

            <div className="rounded-xl bg-green-50 p-4">
              <p className="text-sm font-medium text-green-700">
                Selected
              </p>
              <p className="mt-1 text-2xl font-bold text-green-800">
                {selectedCount}
              </p>
            </div>

            <div className="rounded-xl bg-red-50 p-4">
              <p className="text-sm font-medium text-red-700">
                Rejected
              </p>
              <p className="mt-1 text-2xl font-bold text-red-800">
                {rejectedCount}
              </p>
            </div>

          </div>
        </div>

        {/* SUCCESS MESSAGE */}
        {message && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
          >
            {message}
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading ? (

          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <p className="font-medium text-slate-600">
              Loading applications...
            </p>
          </div>

        ) : applications.length === 0 ? (

          /* EMPTY STATE */
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">📋</div>

            <h3 className="mt-4 text-xl font-bold text-slate-900">
              No Applications Found
            </h3>

            <p className="mt-2 text-slate-500">
              There are currently no student applications.
            </p>
          </div>

        ) : (

          /* APPLICATION TABLE */
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">
              <h2 className="text-lg font-bold text-slate-900">
                Student Applications
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View applications and update their placement status.
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">

                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-bold">Application ID</th>
                    <th className="px-6 py-4 font-bold">Student ID</th>
                    <th className="px-6 py-4 font-bold">Job ID</th>
                    <th className="px-6 py-4 font-bold">Applied Date</th>
                    <th className="px-6 py-4 font-bold">Current Status</th>
                    <th className="px-6 py-4 font-bold">Update Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {applications.map(application => (
                    <tr
                      key={application.applicationId}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-700">
                        {application.applicationId}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {application.studentId}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {application.jobId}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {application.appliedDate || 'N/A'}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(application.status)}`}
                        >
                          {application.status}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-2">
                          <select
                            className="w-40 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                            value={application.status}
                            disabled={updatingId === application.applicationId}
                            onChange={(event) =>
                              updateStatus(
                                application.applicationId,
                                event.target.value
                              )
                            }
                          >
                            {statusOptions.map(status => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>

                          {updatingId === application.applicationId && (
                            <span className="text-xs font-medium text-indigo-600">
                              Updating...
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}

export default AdminApplications
