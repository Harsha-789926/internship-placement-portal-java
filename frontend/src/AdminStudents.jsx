
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://localhost:8080/api'

function AdminStudents({ onBack }) {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Fetch all students
  const fetchStudents = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_BASE_URL}/admin/students`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to fetch students')
      }

      setStudents(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  // Delete student
  const handleDelete = async (studentId) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete student ID ${studentId}?`
    )

    if (!confirmed) return

    try {
      setMessage('')
      setError('')

      const response = await fetch(
        `${API_BASE_URL}/admin/students/${studentId}`,
        {
          method: 'DELETE'
        }
      )

      const text = await response.text()

      if (!response.ok) {
        throw new Error(text || 'Unable to delete student')
      }

      setMessage(text || 'Student deleted successfully.')

      await fetchStudents()
    } catch (err) {
      setError(err.message)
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
            Student Management
          </h1>

          <p className="mt-3 text-slate-600">
            View and manage registered student accounts.
          </p>
        </div>

        {/* STUDENT SUMMARY */}
        <div className="mb-7 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">

          <div>
            <p className="text-sm font-medium text-slate-500">
              Total Registered Students
            </p>

            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              {students.length}
            </h2>
          </div>

          <button
            onClick={fetchStudents}
            disabled={loading}
            className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Loading...' : '↻ Refresh'}
          </button>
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
              Loading students...
            </p>
          </div>

        ) : students.length === 0 ? (

          /* EMPTY STATE */
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">🎓</div>

            <h3 className="mt-4 text-xl font-bold text-slate-900">
              No Students Found
            </h3>

            <p className="mt-2 text-slate-500">
              There are currently no registered students.
            </p>
          </div>

        ) : (

          /* STUDENT TABLE */
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">
              <h2 className="text-lg font-bold text-slate-900">
                Registered Students
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View student details and manage accounts.
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">

                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-bold">Student ID</th>
                    <th className="px-6 py-4 font-bold">Name</th>
                    <th className="px-6 py-4 font-bold">Email</th>
                    <th className="px-6 py-4 font-bold">CGPA</th>
                    <th className="px-6 py-4 font-bold">Branch ID</th>
                    <th className="px-6 py-4 font-bold">Resume</th>
                    <th className="px-6 py-4 text-center font-bold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {students.map((student) => (
                    <tr
                      key={student.studentId}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-700">
                        {student.studentId}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                        {student.name}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {student.email}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {student.cgpa ?? 'N/A'}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {student.branchId ?? 'N/A'}
                      </td>

                      <td className="max-w-xs truncate px-6 py-4 text-slate-600">
                        {student.resumePath || 'Not uploaded'}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleDelete(student.studentId)}
                          className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                        >
                          Delete
                        </button>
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

export default AdminStudents
