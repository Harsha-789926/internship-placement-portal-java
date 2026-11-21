
import { useEffect, useState } from 'react'
import { getAllJobs, applyForJob } from './services/api'

function BrowseJobs({ student, onBack }) {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [applicationMessages, setApplicationMessages] = useState({})
  const [applyingJobId, setApplyingJobId] = useState(null)

  useEffect(() => {
    async function fetchJobs() {
      try {
        const data = await getAllJobs()
        setJobs(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchJobs()
  }, [])

  const handleApply = async (jobId) => {
    setApplyingJobId(jobId)

    try {
      await applyForJob(student.studentId, jobId)

      setApplicationMessages((previous) => ({
        ...previous,
        [jobId]: 'Application submitted successfully!',
      }))
    } catch (err) {
      setApplicationMessages((previous) => ({
        ...previous,
        [jobId]: err.message,
      }))
    } finally {
      setApplyingJobId(null)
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
            CAREER OPPORTUNITIES
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Explore Jobs & Internships
          </h1>

          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Discover opportunities and take the next step in your career.
          </p>
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              Loading available jobs...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && jobs.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-slate-800">
              No opportunities available
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              No job opportunities are currently available. Please check again later.
            </p>
          </div>
        )}

        {!loading && !error && jobs.length > 0 && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Available Opportunities
              </h2>

              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                {jobs.length} {jobs.length === 1 ? 'Job' : 'Jobs'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {jobs.map((job) => (
                <div
                  key={job.jobId}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="mb-4">
                    <h2 className="text-xl font-bold text-slate-900">
                      {job.title}
                    </h2>

                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Job ID: {job.jobId}
                    </p>
                  </div>

                  <p className="mb-5 text-sm leading-6 text-slate-600">
                    {job.description || 'No description available.'}
                  </p>

                  <div className="mb-6 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Company ID:
                      </span>{' '}
                      {job.companyId}
                    </p>

                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Package:
                      </span>{' '}
                      {job.packageAmount || 'Not specified'}
                    </p>

                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Location:
                      </span>{' '}
                      {job.location || 'Not specified'}
                    </p>

                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Minimum CGPA:
                      </span>{' '}
                      {job.minimumCgpa ?? 'Not specified'}
                    </p>

                    <p className="text-slate-600 sm:col-span-2">
                      <span className="font-semibold text-slate-800">
                        Deadline:
                      </span>{' '}
                      {job.deadline || 'Not specified'}
                    </p>
                  </div>

                  <div className="mt-auto">
                    <button
                      className="w-full rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                      onClick={() => handleApply(job.jobId)}
                      disabled={applyingJobId === job.jobId}
                    >
                      {applyingJobId === job.jobId
                        ? 'Applying...'
                        : 'Apply Now'}
                    </button>

                    {applicationMessages[job.jobId] && (
                      <p
                        className={`mt-3 rounded-lg px-3 py-2 text-sm ${
                          applicationMessages[job.jobId].includes('successfully')
                            ? 'bg-green-50 text-green-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {applicationMessages[job.jobId]}
                      </p>
                    )}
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

export default BrowseJobs
