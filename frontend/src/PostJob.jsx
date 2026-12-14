
import { useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function PostJob({ company, onBack }) {
  const [formData, setFormData] = useState({
    jobId: '',
    title: '',
    description: '',
    packageAmount: '',
    location: '',
    minimumCgpa: '',
    deadline: '',
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [messageType, setMessageType] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setFormData({ ...formData, [name]: value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setMessageType('')

    const payload = {
      jobId: Number(formData.jobId),
      companyId: company.companyId,
      title: formData.title.trim(),
      description: formData.description.trim(),
      packageAmount: formData.packageAmount.trim(),
      location: formData.location.trim(),
      minimumCgpa: Number(formData.minimumCgpa),
      deadline: formData.deadline,
    }

    try {
      setLoading(true)

      const response = await fetch(`${API_BASE_URL}/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to post job')
      }

      setMessage('Job posted successfully!')
      setMessageType('success')

      setFormData({
        jobId: '',
        title: '',
        description: '',
        packageAmount: '',
        location: '',
        minimumCgpa: '',
        deadline: '',
      })
    } catch (error) {
      setMessage(error.message)
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle =
    'mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'

  const labelStyle =
    'block text-sm font-semibold text-slate-700'

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800">

      {/* HEADER */}
      <nav className="flex items-center justify-between bg-white px-6 py-5 shadow-sm lg:px-10">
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
      <main className="mx-auto w-full max-w-3xl px-5 py-10 lg:py-14">

        {/* PAGE HEADING */}
        <div className="mb-8 text-center">
          <p className="text-sm font-bold tracking-widest text-indigo-600">
            RECRUITER PORTAL
          </p>

          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 md:text-4xl">
            Post a New Job
          </h1>

          <p className="mt-3 text-slate-600">
            Share an opportunity with talented students.
          </p>
        </div>

        {/* COMPANY INFORMATION */}
        <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50 p-5">
          <p className="text-sm font-medium text-indigo-600">
            Posting on behalf of
          </p>

          <h2 className="mt-1 text-lg font-bold text-indigo-900">
            {company.companyName}
          </h2>
        </div>

        {/* JOB FORM */}
        <form
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          onSubmit={handleSubmit}
        >

          <div className="mb-7 border-b border-slate-100 pb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Job Details
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Enter the details of the opportunity you want to publish.
            </p>
          </div>

          <div className="space-y-6">

            {/* JOB ID */}
            <div>
              <label className={labelStyle} htmlFor="jobId">
                Job ID <span className="text-red-500">*</span>
              </label>

              <input
                id="jobId"
                type="number"
                name="jobId"
                value={formData.jobId}
                onChange={handleChange}
                min="1"
                required
                className={inputStyle}
                placeholder="Enter unique job ID"
              />
            </div>

            {/* JOB TITLE */}
            <div>
              <label className={labelStyle} htmlFor="title">
                Job Title <span className="text-red-500">*</span>
              </label>

              <input
                id="title"
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                maxLength="100"
                required
                className={inputStyle}
                placeholder="Example: Java Developer"
              />
            </div>

            {/* DESCRIPTION */}
            <div>
              <label className={labelStyle} htmlFor="description">
                Job Description
              </label>

              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                maxLength="200"
                rows="4"
                className={`${inputStyle} resize-y`}
                placeholder="Describe the job role and responsibilities..."
              />

              <p className="mt-1 text-right text-xs text-slate-400">
                {formData.description.length}/200 characters
              </p>
            </div>

            {/* PACKAGE */}
            <div>
              <label className={labelStyle} htmlFor="packageAmount">
                Package
              </label>

              <input
                id="packageAmount"
                type="text"
                name="packageAmount"
                value={formData.packageAmount}
                onChange={handleChange}
                placeholder="Example: 5 LPA"
                maxLength="100"
                className={inputStyle}
              />
            </div>

            {/* LOCATION */}
            <div>
              <label className={labelStyle} htmlFor="location">
                Job Location
              </label>

              <input
                id="location"
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                maxLength="200"
                placeholder="Example: Bengaluru"
                className={inputStyle}
              />
            </div>

            {/* CGPA */}
            <div>
              <label className={labelStyle} htmlFor="minimumCgpa">
                Minimum CGPA <span className="text-red-500">*</span>
              </label>

              <input
                id="minimumCgpa"
                type="number"
                name="minimumCgpa"
                value={formData.minimumCgpa}
                onChange={handleChange}
                min="0"
                max="10"
                step="0.01"
                required
                className={inputStyle}
                placeholder="Example: 7.50"
              />

              <p className="mt-1 text-xs text-slate-400">
                Enter a value between 0 and 10.
              </p>
            </div>

            {/* DEADLINE */}
            <div>
              <label className={labelStyle} htmlFor="deadline">
                Application Deadline <span className="text-red-500">*</span>
              </label>

              <input
                id="deadline"
                type="date"
                name="deadline"
                value={formData.deadline}
                onChange={handleChange}
                min={new Date().toLocaleDateString('en-CA')}
                required
                className={inputStyle}
              />
            </div>

          </div>

          {/* SUCCESS / ERROR MESSAGE */}
          {message && (
            <div
              role={messageType === 'error' ? 'alert' : 'status'}
              className={`mt-6 rounded-lg border p-4 text-sm font-medium ${
                messageType === 'success'
                  ? 'border-green-200 bg-green-50 text-green-700'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {message}
            </div>
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="mt-8 w-full rounded-lg bg-indigo-600 px-6 py-3.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Posting Job...' : 'Publish Job'}
          </button>

          <p className="mt-4 text-center text-xs text-slate-400">
            Please review the job details before publishing.
          </p>

        </form>
      </main>
    </div>
  )
}

export default PostJob
