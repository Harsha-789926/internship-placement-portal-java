
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function AdminCompanies({ onBack }) {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const fetchCompanies = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_BASE_URL}/admin/companies`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to fetch companies')
      }

      setCompanies(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCompanies()
  }, [])

  const updateCompanyStatus = async (companyId, action) => {
    const actionText = action === 'verify' ? 'verify' : 'reject'

    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} company ID ${companyId}?`
    )

    if (!confirmed) return

    try {
      setMessage('')
      setError('')

      const response = await fetch(
        `${API_BASE_URL}/admin/companies/${companyId}/${action}`,
        { method: 'PUT' }
      )

      const text = await response.text()

      if (!response.ok) {
        throw new Error(text || `Unable to ${actionText} company`)
      }

      setMessage(text || `Company ${actionText} action successful.`)

      await fetchCompanies()
    } catch (err) {
      setError(err.message)
    }
  }

  const pendingCount = companies.filter(
    c => c.verificationStatus === 'Pending'
  ).length

  const verifiedCount = companies.filter(
    c => c.verificationStatus === 'Verified'
  ).length

  const rejectedCount = companies.filter(
    c => c.verificationStatus === 'Rejected'
  ).length

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Verified':
        return 'bg-green-100 text-green-700'
      case 'Rejected':
        return 'bg-red-100 text-red-700'
      case 'Pending':
        return 'bg-amber-100 text-amber-700'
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
            Company Verification
          </h1>

          <p className="mt-3 text-slate-600">
            Review registered companies and manage their verification status.
          </p>
        </div>

        {/* COMPANY SUMMARY */}
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Registered Companies
              </p>

              <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
                {companies.length}
              </h2>
            </div>

            <button
              onClick={fetchCompanies}
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

            <div className="rounded-xl bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-700">
                Pending
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-800">
                {pendingCount}
              </p>
            </div>

            <div className="rounded-xl bg-green-50 p-4">
              <p className="text-sm font-medium text-green-700">
                Verified
              </p>
              <p className="mt-1 text-2xl font-bold text-green-800">
                {verifiedCount}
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
              Loading companies...
            </p>
          </div>

        ) : companies.length === 0 ? (

          /* EMPTY STATE */
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">🏢</div>

            <h3 className="mt-4 text-xl font-bold text-slate-900">
              No Companies Found
            </h3>

            <p className="mt-2 text-slate-500">
              There are currently no registered companies.
            </p>
          </div>

        ) : (

          /* COMPANY TABLE */
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">
              <h2 className="text-lg font-bold text-slate-900">
                Registered Companies
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Review company details and take verification actions.
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">

                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-bold">Company ID</th>
                    <th className="px-6 py-4 font-bold">Company Name</th>
                    <th className="px-6 py-4 font-bold">Email</th>
                    <th className="px-6 py-4 font-bold">Contact</th>
                    <th className="px-6 py-4 font-bold">Location</th>
                    <th className="px-6 py-4 font-bold">Status</th>
                    <th className="px-6 py-4 text-center font-bold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {companies.map(company => (
                    <tr
                      key={company.companyId}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-700">
                        {company.companyId}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                        {company.companyName}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {company.email}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {company.contactNo || 'N/A'}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {company.location || 'N/A'}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(company.verificationStatus)}`}
                        >
                          {company.verificationStatus}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        {company.verificationStatus === 'Pending' ? (

                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() =>
                                updateCompanyStatus(company.companyId, 'verify')
                              }
                              className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-700"
                            >
                              Verify
                            </button>

                            <button
                              onClick={() =>
                                updateCompanyStatus(company.companyId, 'reject')
                              }
                              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
                            >
                              Reject
                            </button>
                          </div>

                        ) : (

                          <span className="block text-center text-xs text-slate-400">
                            No action required
                          </span>

                        )}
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

export default AdminCompanies
