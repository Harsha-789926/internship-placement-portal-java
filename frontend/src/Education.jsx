
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function Education({ student, onBack }) {
  const [educationList, setEducationList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const emptyForm = {
    educationLevel: '',
    institution: '',
    percentage: '',
    cgpa: '',
    passingYear: '',
  }

  const [formData, setFormData] = useState(emptyForm)

  const fetchEducation = async () => {
    try {
      setError('')

      const response = await fetch(
        `${API_BASE_URL}/education/student/${student.studentId}`
      )

      if (!response.ok) {
        throw new Error('Unable to load education records')
      }

      const data = await response.json()
      setEducationList(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEducation()
  }, [student.studentId])

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    })
  }

  const handleAdd = () => {
    setFormData(emptyForm)
    setEditingId(null)
    setMessage('')
    setShowForm(true)
  }

  const handleEdit = (education) => {
    setFormData({
      educationLevel: education.educationLevel || '',
      institution: education.institution || '',
      percentage: education.percentage ?? '',
      cgpa: education.cgpa ?? '',
      passingYear: education.passingYear ?? '',
    })

    setEditingId(education.educationId)
    setMessage('')
    setShowForm(true)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setSaving(true)

    const payload = {
      studentId: student.studentId,
      educationLevel: formData.educationLevel,
      institution: formData.institution,
      percentage: Number(formData.percentage),
      cgpa: Number(formData.cgpa),
      passingYear: Number(formData.passingYear),
    }

    try {
      const url = editingId
        ? `${API_BASE_URL}/education/${editingId}`
        : `${API_BASE_URL}/education`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to save education record'
        )
      }

      setMessage(
        editingId
          ? 'Education record updated successfully!'
          : 'Education record added successfully!'
      )

      setShowForm(false)
      setEditingId(null)
      setFormData(emptyForm)

      await fetchEducation()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (educationId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this education record?'
    )

    if (!confirmed) return

    setDeletingId(educationId)
    setMessage('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/education/${educationId}`,
        {
          method: 'DELETE',
        }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          errorData.message ||
          errorData.error ||
          'Unable to delete education record'
        )
      }

      setMessage('Education record deleted successfully!')
      await fetchEducation()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData(emptyForm)
    setMessage('')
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
            My Education
          </h1>

          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            View and manage your academic qualifications.
          </p>
        </div>

        {/* Add Education Button */}
        <div className="mb-6 flex justify-end">
          <button
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            onClick={handleAdd}
          >
            + Add Education
          </button>
        </div>

        {/* Success Message */}
        {message && (
          <div
            role="status"
            className={`mb-5 rounded-lg border px-4 py-3 text-sm ${
              message.toLowerCase().includes('successfully')
                ? 'border-green-200 bg-green-50 text-green-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            {message}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Add/Edit Education Form */}
        {showForm && (
          <form
            className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            onSubmit={handleSubmit}
          >
            <h2 className="mb-6 text-xl font-bold text-slate-900">
              {editingId ? 'Edit Education Details' : 'Add Education Details'}
            </h2>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Education Level</label>
                <input
                  type="text"
                  name="educationLevel"
                  placeholder="Example: Undergraduate"
                  value={formData.educationLevel}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Institution</label>
                <input
                  type="text"
                  name="institution"
                  placeholder="Enter institution name"
                  value={formData.institution}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Percentage</label>
                <input
                  type="number"
                  name="percentage"
                  placeholder="Enter percentage"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.percentage}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>CGPA</label>
                <input
                  type="number"
                  name="cgpa"
                  placeholder="Enter CGPA"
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
                <label className={labelClass}>Passing Year</label>
                <input
                  type="number"
                  name="passingYear"
                  placeholder="Example: 2026"
                  min="1950"
                  max="2100"
                  value={formData.passingYear}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Education'
                    : 'Save Education'}
              </button>

              <button
                type="button"
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Loading */}
        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              Loading education records...
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && educationList.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-slate-800">
              No education records found
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Add your academic details to complete your profile.
            </p>
          </div>
        )}

        {/* Education Records */}
        {!loading && !error && educationList.length > 0 && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Academic Qualifications
              </h2>

              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                {educationList.length}{' '}
                {educationList.length === 1 ? 'Record' : 'Records'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {educationList.map((education) => (
                <div
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                  key={education.educationId}
                >
                  <h2 className="mb-4 text-xl font-bold text-slate-900">
                    {education.educationLevel}
                  </h2>

                  <div className="space-y-3 text-sm text-slate-600">
                    <p>
                      <strong className="text-slate-800">Institution:</strong>{' '}
                      {education.institution}
                    </p>

                    <p>
                      <strong className="text-slate-800">Percentage:</strong>{' '}
                      {education.percentage}%
                    </p>

                    <p>
                      <strong className="text-slate-800">CGPA:</strong>{' '}
                      {education.cgpa}
                    </p>

                    <p>
                      <strong className="text-slate-800">Passing Year:</strong>{' '}
                      {education.passingYear}
                    </p>
                  </div>

                  <div className="mt-6 flex gap-3 border-t border-slate-100 pt-4">
                    <button
                      className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                      onClick={() => handleEdit(education)}
                    >
                      Edit
                    </button>

                    <button
                      className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      onClick={() => handleDelete(education.educationId)}
                      disabled={deletingId === education.educationId}
                    >
                      {deletingId === education.educationId
                        ? 'Deleting...'
                        : 'Delete'}
                    </button>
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

export default Education
