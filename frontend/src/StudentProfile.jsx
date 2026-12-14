
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function StudentProfile({ student, onBack }) {
  const [profile, setProfile] = useState(student)
  const [loading, setLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      setLoading(true)
      setError('')

      try {
        const response = await fetch(
          `${API_BASE_URL}/students/${student.studentId}`
        )

        if (!response.ok) {
          throw new Error('Unable to load student profile.')
        }

        const data = await response.json()

        if (active) {
          setProfile(data)
        }
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [student.studentId])

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]

    setMessage('')
    setError('')

    if (!file) {
      setSelectedFile(null)
      return
    }

    const extension = file.name.split('.').pop().toLowerCase()
    const allowedExtensions = ['pdf', 'doc', 'docx']

    if (!allowedExtensions.includes(extension)) {
      setError('Only PDF, DOC, and DOCX files are allowed.')
      setSelectedFile(null)
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Resume file must not exceed 5 MB.')
      setSelectedFile(null)
      event.target.value = ''
      return
    }

    setSelectedFile(file)
  }

  const handleUpload = async (event) => {
    event.preventDefault()

    if (!selectedFile) {
      setError('Please select a resume file first.')
      return
    }

    setUploading(true)
    setError('')
    setMessage('')

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await fetch(
        `${API_BASE_URL}/students/${student.studentId}/resume`,
        {
          method: 'POST',
          body: formData
        }
      )

      const result = await response.text()

      if (!response.ok) {
        throw new Error(result || 'Resume upload failed.')
      }

      setMessage('Resume uploaded successfully!')
      setSelectedFile(null)

      setProfile((previous) => ({
        ...previous,
        resumePath: 'uploaded'
      }))

      const fileInput = document.getElementById('resumeFile')
      if (fileInput) fileInput.value = ''

    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const details = [
    { label: 'Student ID', value: profile.studentId },
    { label: 'Full Name', value: profile.name },
    { label: 'Email Address', value: profile.email },
    { label: 'CGPA', value: profile.cgpa ?? 'Not available' },
    { label: 'Branch ID', value: profile.branchId ?? 'Not assigned' }
  ]

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">

        <div className="mb-10">
          <button
            className="mb-8 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            onClick={onBack}
          >
            ← Back to Dashboard
          </button>

          <p className="mb-2 text-xs font-bold tracking-[0.2em] text-blue-600">
            STUDENT PORTAL
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            My Profile
          </h1>

          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            View your personal and academic information.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div role="status" className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

          <div className="mb-8 flex flex-col items-center border-b border-slate-100 pb-8 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-3xl font-bold text-blue-700">
              {profile.name?.charAt(0).toUpperCase() || 'S'}
            </div>

            <h2 className="text-xl font-bold text-slate-900">
              {profile.name}
            </h2>

            <p className="mt-2 break-all text-sm text-slate-500">
              {profile.email}
            </p>

            <span className="mt-4 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
              Student ID: {profile.studentId}
            </span>
          </div>

          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Personal & Academic Details
            </h2>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Read only
            </span>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Loading profile...
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {details.map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {item.label}
                  </p>

                  <p className="break-words text-sm font-semibold text-slate-900">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50 p-5">
            <h3 className="font-semibold text-blue-900">
              Need to correct your details?
            </h3>

            <p className="mt-2 text-sm leading-6 text-blue-800">
              Your personal and academic information is maintained by your College Admin.
              Please contact your placement office if any information is incorrect.
            </p>
          </div>

          {/* Editable Resume Section */}
          <div className="mt-6 rounded-xl border border-slate-200 p-5">
            <h3 className="text-lg font-bold text-slate-900">
              My Resume
            </h3>

            <p className="mt-2 text-sm text-slate-600">
              Upload or replace your resume. Accepted formats: PDF, DOC, DOCX.
              Maximum size: 5 MB.
            </p>

            {profile.resumePath && (
              <div className="mt-4 rounded-lg bg-green-50 p-4">
                <p className="text-sm font-semibold text-green-800">
                  ✓ Resume uploaded
                </p>

                <a
                  href={`${API_BASE_URL}/students/${student.studentId}/resume`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-sm font-semibold text-blue-700 underline"
                >
                  Download current resume
                </a>
              </div>
            )}

            <form onSubmit={handleUpload} className="mt-5 space-y-4">
              <input
                id="resumeFile"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="block w-full rounded-lg border border-slate-300 p-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
              />

              {selectedFile && (
                <p className="text-sm text-slate-600">
                  Selected file: {selectedFile.name}
                </p>
              )}

              <button
                type="submit"
                disabled={!selectedFile || uploading}
                className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading
                  ? 'Uploading...'
                  : profile.resumePath
                    ? 'Replace Resume'
                    : 'Upload Resume'}
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  )
}

export default StudentProfile
