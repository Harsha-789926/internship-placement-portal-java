
import { useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function StudentRegistration({ onBack, onRegistrationSuccess }) {
  const [formData, setFormData] = useState({
    studentId: '',
    name: '',
    email: '',
    password: '',
    cgpa: '',
    branchId: ''
  })

  const [loading, setLoading] = useState(false)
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
    setMessage('')
    setError('')

    const cgpa = Number(formData.cgpa)

    if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
      setError('CGPA must be between 0 and 10.')
      return
    }

    const payload = {
      studentId: Number(formData.studentId),
      name: formData.name.trim(),
      email: cleanEmail,
      password: formData.password,
      cgpa,
      branchId: formData.branchId === '' ? null : Number(formData.branchId)
    }

    if (!Number.isInteger(payload.studentId) || payload.studentId <= 0) {
      setError('Enter a valid Student ID.')
      return
    }

    if (
      payload.branchId !== null &&
      (!Number.isInteger(payload.branchId) || payload.branchId <= 0)
    ) {
      setError('Enter a valid Branch ID.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/students/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          'Registration failed. Please try again.'
        )
      }

      setMessage('Registration successful! You can now log in.')

      setFormData({
        studentId: '',
        name: '',
        email: '',
        password: '',
        cgpa: '',
        branchId: ''
      })

      if (onRegistrationSuccess) {
        onRegistrationSuccess()
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  const labelClass =
    'mb-1.5 block text-sm font-medium text-slate-700'

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          {/* Back Button */}
          <button
            className="mb-8 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            onClick={onBack}
          >
            ← Back
          </button>

          {/* Heading */}
          <div className="mb-8">
            <p className="mb-2 text-xs font-bold tracking-[0.2em] text-blue-600">
              CAREERBRIDGE STUDENT PORTAL
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Create Your Student Account
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Register to explore internships and placement opportunities.
            </p>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleSubmit}>
            <div className="space-y-5">
              <div>
                <label htmlFor="studentId" className={labelClass}>
                  Student ID
                </label>

                <input
                  id="studentId"
                  name="studentId"
                  type="number"
                  min="1"
                  value={formData.studentId}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="name" className={labelClass}>
                  Full Name
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  maxLength="100"
                  value={formData.name}
                  onChange={handleChange}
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
                  name="email"
                  type="email"
                  maxLength="100"
                  value={formData.email}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  minLength="6"
                  maxLength="100"
                  value={formData.password}
                  onChange={handleChange}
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
                    name="cgpa"
                    type="number"
                    min="0"
                    max="10"
                    step="0.01"
                    value={formData.cgpa}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="branchId" className={labelClass}>
                    Branch ID
                  </label>

                  <input
                    id="branchId"
                    name="branchId"
                    type="number"
                    min="1"
                    value={formData.branchId}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <p className="mt-5 rounded-lg bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-700">
              Student ID must be unique. Enter an existing Branch ID from your database.
            </p>

            <button
              type="submit"
              className="mt-6 w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              disabled={loading}
            >
              {loading ? 'Registering...' : 'Create Account'}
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

export default StudentRegistration
