
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function MyProjects({ student, onBack }) {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const emptyForm = {
    projectTitle: '',
    description: '',
    technologiesUsed: '',
    projectLink: ''
  }

  const [form, setForm] = useState(emptyForm)

  const loadProjects = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        `${API_BASE_URL}/projects/student/${student.studentId}`
      )

      if (!response.ok) {
        throw new Error('Unable to load projects.')
      }

      const data = await response.json()
      setProjects(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [student.studentId])

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.projectTitle.trim()) {
      setError('Project title is required.')
      return
    }

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const isEditing = editingId !== null

      const url = isEditing
        ? `${API_BASE_URL}/projects/${editingId}/student/${student.studentId}`
        : `${API_BASE_URL}/projects/student/${student.studentId}`

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      })

      if (!response.ok) {
        throw new Error('Unable to save project.')
      }

      setMessage(isEditing
        ? 'Project updated successfully!'
        : 'Project added successfully!'
      )

      setForm(emptyForm)
      setEditingId(null)

      await loadProjects()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (project) => {
    setEditingId(project.projectId)

    setForm({
      projectTitle: project.projectTitle || '',
      description: project.description || '',
      technologiesUsed: project.technologiesUsed || '',
      projectLink: project.projectLink || ''
    })

    setError('')
    setMessage('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  const handleDelete = async (projectId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this project?'
    )

    if (!confirmed) return

    try {
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_BASE_URL}/projects/${projectId}/student/${student.studentId}`,
        { method: 'DELETE' }
      )

      if (!response.ok) {
        throw new Error('Unable to delete project.')
      }

      setMessage('Project deleted successfully!')
      await loadProjects()
    } catch (err) {
      setError(err.message)
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setMessage('')
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">

        <button
          onClick={onBack}
          className="mb-8 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <p className="mb-2 text-xs font-bold tracking-[0.2em] text-blue-600">
            STUDENT PORTAL
          </p>

          <h1 className="text-3xl font-bold text-slate-900">
            My Projects
          </h1>

          <p className="mt-3 text-slate-600">
            Showcase your academic, personal, and technical projects.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div role="status" className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {/* ADD / EDIT PROJECT FORM */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-6 text-xl font-bold text-slate-900">
            {editingId ? 'Update Project' : 'Add New Project'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Project Title *
              </label>

              <input
                type="text"
                name="projectTitle"
                value={form.projectTitle}
                onChange={handleChange}
                maxLength={150}
                required
                placeholder="Example: CareerBridge Placement Portal"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Project Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder="Describe your project and its purpose..."
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Technologies Used
              </label>

              <input
                type="text"
                name="technologiesUsed"
                value={form.technologiesUsed}
                onChange={handleChange}
                maxLength={500}
                placeholder="Java, Spring Boot, React, MySQL"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Project Link
              </label>

              <input
                type="url"
                name="projectLink"
                value={form.projectLink}
                onChange={handleChange}
                maxLength={500}
                placeholder="https://github.com/username/project"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Project'
                    : 'Add Project'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* PROJECT LIST */}
        <section>
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            My Added Projects ({projects.length})
          </h2>

          {loading ? (
            <p className="py-8 text-center text-slate-500">
              Loading projects...
            </p>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-lg font-semibold text-slate-700">
                No projects added yet.
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Add your first project using the form above.
              </p>
            </div>
          ) : (
            <div className="grid gap-5">
              {projects.map((project) => (
                <article
                  key={project.projectId}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">

                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-bold text-slate-900">
                        {project.projectTitle}
                      </h3>

                      {project.description && (
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                          {project.description}
                        </p>
                      )}

                      {project.technologiesUsed && (
                        <p className="mt-4 text-sm">
                          <span className="font-semibold text-slate-700">
                            Technologies:
                          </span>{' '}
                          <span className="text-slate-600">
                            {project.technologiesUsed}
                          </span>
                        </p>
                      )}

                      {project.projectLink && (
                        <a
                          href={project.projectLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-block break-all text-sm font-semibold text-blue-600 hover:underline"
                        >
                          View Project →
                        </a>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(project)}
                        className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(project.projectId)}
                        className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  )
}

export default MyProjects
