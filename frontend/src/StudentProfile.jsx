
import { useState } from 'react'

const API_BASE_URL = 'http://localhost:8080/api'

function StudentProfile({ student, onBack, onProfileUpdated }) {
  const [formData, setFormData] = useState({
    name: student.name || '',
    email: student.email || '',
    cgpa: student.cgpa ?? '',
    branchId: student.branchId ?? '',
    resumePath: student.resumePath || ''
  })

  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setSaving(true)
    setMessage('')
    setError('')

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      cgpa: formData.cgpa === '' ? null : Number(formData.cgpa),
      branchId: formData.branchId === '' ? null : Number(formData.branchId),
      resumePath: formData.resumePath.trim()
    }

    if (
      payload.cgpa !== null &&
      (payload.cgpa < 0 || payload.cgpa > 10)
    ) {
      setError('CGPA must be between 0 and 10.')
      setSaving(false)
      return
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/students/${student.studentId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          'Unable to update student profile.'
        )
      }

      const updatedStudent = {
        ...student,
        ...data
      }

      onProfileUpdated(updatedStudent)

      setMessage('Profile updated successfully!')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700'

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        {/* Page Header */}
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
            View and update your personal and academic details.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Profile Information */}
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-3xl font-bold text-blue-700">
              {student.name?.charAt(0).toUpperCase() || 'S'}
            </div>

            <h2 className="text-xl font-bold text-slate-900">
              {student.name}
            </h2>

            <p className="mt-2 break-all text-sm text-slate-500">
              {student.email}
            </p>

            <div className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm">
              <span className="font-semibold text-slate-700">
                Student ID:
              </span>{' '}
              <span className="text-slate-600">{student.studentId}</span>
            </div>
          </div>

          {/* Edit Profile Form */}
          <form
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2"
            onSubmit={handleSubmit}
          >
            <h2 className="mb-6 text-xl font-bold text-slate-900">
              Edit Profile Details
            </h2>

            <div className="space-y-5">
              <div>
                <label htmlFor="name" className={labelClass}>
                  Full Name
                </label>

                <input
                  id="name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  maxLength="100"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="email" className={labelClass}>
                  Email Address
                </label>

                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  maxLength="100"
                  className={inputClass}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="cgpa" className={labelClass}>
                    CGPA
                  </label>

                  <input
                    id="cgpa"
                    type="number"
                    name="cgpa"
                    min="0"
                    max="10"
                    step="0.01"
                    value={formData.cgpa}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="branchId" className={labelClass}>
                    Branch ID
                  </label>

                  <input
                    id="branchId"
                    type="number"
                    name="branchId"
                    min="1"
                    value={formData.branchId}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="resumePath" className={labelClass}>
                  Resume Path
                </label>

                <input
                  id="resumePath"
                  type="text"
                  name="resumePath"
                  placeholder="Example: resumes/student.pdf"
                  value={formData.resumePath}
                  onChange={handleChange}
                  className={inputClass}
                />

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Enter the resume file path stored by your application.
                  This field does not upload a file.
                </p>
              </div>
            </div>

            <button
              type="submit"
              className="mt-7 w-full rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto"
              disabled={saving}
            >
              {saving ? 'Saving Changes...' : 'Save Profile'}
            </button>

            {message && (
              <p
                className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                role="status"
              >
                {message}
              </p>
            )}

            {error && (
              <p
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
              >
                {error}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}

export default StudentProfile
