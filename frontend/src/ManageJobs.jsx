
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function ManageJobs({ company, onBack }) {
  const [jobs, setJobs] = useState([])
  const [editingJob, setEditingJob] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadJobs() {
    try {
      setLoading(true)

      const response = await fetch(
        `${API_BASE_URL}/jobs/company/${company.companyId}`
      )

      const data = await response.json().catch(() => [])

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to load jobs')
      }

      setJobs(Array.isArray(data) ? data : [])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadJobs()
  }, [company.companyId])

  function startEditing(job) {
    setEditingJob({
      ...job,
      minimumCgpa: job.minimumCgpa ?? '',
    })
    setMessage('')
  }

  function handleEditChange(event) {
    const { name, value } = event.target
    setEditingJob({ ...editingJob, [name]: value })
  }

  async function updateJob(event) {
    event.preventDefault()

    try {
      const payload = {
        jobId: editingJob.jobId,
        companyId: company.companyId,
        title: editingJob.title,
        description: editingJob.description,
        packageAmount: editingJob.packageAmount,
        location: editingJob.location,
        minimumCgpa: Number(editingJob.minimumCgpa),
        deadline: editingJob.deadline,
      }

      const response = await fetch(
        `${API_BASE_URL}/jobs/${editingJob.jobId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to update job')
      }

      setMessage('Job updated successfully!')
      setEditingJob(null)
      await loadJobs()
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deleteJob(jobId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this job?'
    )

    if (!confirmed) return

    try {
      const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || data.error || 'Unable to delete job')
      }

      setMessage('Job deleted successfully!')
      await loadJobs()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700'

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-600">Loading jobs...</p>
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
            Manage Jobs
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Company: <span className="font-semibold text-slate-800">{company.companyName}</span>
          </p>
        </div>

        {message && (
          <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            {message}
          </div>
        )}

        {editingJob && (
          <form
            onSubmit={updateJob}
            className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="mb-6">
              <h3 className="text-xl font-bold text-slate-900">
                Edit Job #{editingJob.jobId}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Update the job details below.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Job Title</label>
                <input
                  name="title"
                  value={editingJob.title || ''}
                  onChange={handleEditChange}
                  maxLength="100"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Package</label>
                <input
                  name="packageAmount"
                  value={editingJob.packageAmount || ''}
                  onChange={handleEditChange}
                  maxLength="100"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Location</label>
                <input
                  name="location"
                  value={editingJob.location || ''}
                  onChange={handleEditChange}
                  maxLength="200"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Minimum CGPA</label>
                <input
                  type="number"
                  name="minimumCgpa"
                  value={editingJob.minimumCgpa}
                  onChange={handleEditChange}
                  min="0"
                  max="10"
                  step="0.01"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Application Deadline</label>
                <input
                  type="date"
                  name="deadline"
                  value={editingJob.deadline || ''}
                  onChange={handleEditChange}
                  min={new Date().toLocaleDateString('en-CA')}
                  className={inputClass}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Description</label>
                <textarea
                  name="description"
                  value={editingJob.description || ''}
                  onChange={handleEditChange}
                  maxLength="200"
                  rows="4"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Save Changes
              </button>

              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900">Your Posted Jobs</h3>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
            {jobs.length} {jobs.length === 1 ? 'Job' : 'Jobs'}
          </span>
        </div>

        {jobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-semibold text-slate-800">
              No jobs posted yet
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              You have not posted any jobs yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {jobs.map((job) => (
              <div
                key={job.jobId}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {job.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Job ID: {job.jobId}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    Posted Job
                  </span>
                </div>

                <div className="space-y-3 text-sm text-slate-600">
                  <p>
                    <span className="font-semibold text-slate-800">Description:</span>{' '}
                    {job.description || 'Not provided'}
                  </p>

                  <p>
                    <span className="font-semibold text-slate-800">Package:</span>{' '}
                    {job.packageAmount || 'Not specified'}
                  </p>

                  <p>
                    <span className="font-semibold text-slate-800">Location:</span>{' '}
                    {job.location || 'Not specified'}
                  </p>

                  <p>
                    <span className="font-semibold text-slate-800">Minimum CGPA:</span>{' '}
                    {job.minimumCgpa ?? 'Not specified'}
                  </p>

                  <p>
                    <span className="font-semibold text-slate-800">Deadline:</span>{' '}
                    {job.deadline || 'Not specified'}
                  </p>
                </div>

                <div className="mt-6 flex gap-3 border-t border-slate-100 pt-4">
                  <button
                    onClick={() => startEditing(job)}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => deleteJob(job.jobId)}
                    className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default ManageJobs
