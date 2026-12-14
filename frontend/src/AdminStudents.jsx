
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

// Format validation for student email addresses. Reserved example domains are
// rejected because they are documentation placeholders, not student inboxes.
function validateStudentEmail(value) {
  const email = value.trim().toLowerCase()
  const emailPattern = /^[a-z][a-z0-9.!#$%&'*+/=?^_`{|}~-]*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/
  const reservedDomains = ['example.com', 'example.org', 'example.net', 'example.edu']

  if (!emailPattern.test(email) || email.includes('..')) {
    return 'Enter a valid email address, for example name@gmail.com.'
  }

  const domain = email.split('@')[1]
  if (reservedDomains.includes(domain)) {
    return 'Please enter the student’s real email address. Example domains cannot be used.'
  }

  return ''
}

const initialForm = {
  studentId: '',
  name: '',
  email: '',
  password: '',
  cgpa: '',
  branchId: '',
}

const initialEditForm = {
  name: '',
  email: '',
  cgpa: '',
  branchId: '',
}

export default function AdminStudents() {
  const [students, setStudents] = useState([])
  const [branches, setBranches] = useState([])
  const [loading, setLoading] = useState(true)

  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [minCgpa, setMinCgpa] = useState('')
  const [maxCgpa, setMaxCgpa] = useState('')

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [editingStudent, setEditingStudent] = useState(null)
  const [editForm, setEditForm] = useState(initialEditForm)
  const [updating, setUpdating] = useState(false)

  const [excelFile, setExcelFile] = useState(null)
  const [uploadingExcel, setUploadingExcel] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [uploadError, setUploadError] = useState('')

  useEffect(() => {
    fetchStudents()
    fetchBranches()
  }, [])

  // Fetch students
  async function fetchStudents() {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/students`)

      if (!response.ok) {
        throw new Error('Unable to load students')
      }

      const data = await response.json()
      setStudents(data)
      setError('')
    } catch (err) {
      setError(err.message || 'Failed to load students')
    } finally {
      setLoading(false)
    }
  }

  // Fetch branches
  async function fetchBranches() {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/branches`)

      if (!response.ok) {
        throw new Error('Unable to load branches')
      }

      const data = await response.json()
      setBranches(data)
    } catch (err) {
      setError(err.message || 'Failed to load branches')
    }
  }

  // Create form changes
  function handleFormChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Create student
  async function handleCreateStudent(event) {
    event.preventDefault()

    setMessage('')
    setError('')

    const emailError = validateStudentEmail(form.email)
    if (emailError) {
      setError(emailError)
      return
    }

    setSaving(true)

    try {
      const response = await fetch(`${API_BASE_URL}/admin/students/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: Number(form.studentId),
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          cgpa: Number(form.cgpa),
          branchId: Number(form.branchId),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to create student'
        )
      }

      setMessage('Student account created successfully!')
      setForm(initialForm)
      await fetchStudents()
    } catch (err) {
      setError(err.message || 'Failed to create student')
    } finally {
      setSaving(false)
    }
  }

  // Open edit form
  function openEditForm(student) {
    setEditingStudent(student)

    setEditForm({
      name: student.name || '',
      email: student.email || '',
      cgpa: student.cgpa ?? '',
      branchId: student.branchId ?? '',
    })

    setMessage('')
    setError('')
  }

  // Edit form changes
  function handleEditFormChange(event) {
    const { name, value } = event.target

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Update student
  async function handleUpdateStudent(event) {
    event.preventDefault()

    if (!editingStudent) return

    setMessage('')
    setError('')

    const emailError = validateStudentEmail(editForm.email)
    if (emailError) {
      setError(emailError)
      return
    }

    setUpdating(true)

    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/students/${editingStudent.studentId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: editForm.name.trim(),
            email: editForm.email.trim(),
            cgpa: Number(editForm.cgpa),
            branchId: Number(editForm.branchId),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to update student'
        )
      }

      setMessage('Student details updated successfully!')
      setEditingStudent(null)
      setEditForm(initialEditForm)

      await fetchStudents()
    } catch (err) {
      setError(err.message || 'Failed to update student')
    } finally {
      setUpdating(false)
    }
  }

  // Delete student
  async function handleDeleteStudent(studentId) {
    const confirmed = window.confirm(
      `Are you sure you want to delete student ID ${studentId}?`
    )

    if (!confirmed) return

    setMessage('')
    setError('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/students/${studentId}`,
        {
          method: 'DELETE',
        }
      )

      const data = await response.text()

      if (!response.ok) {
        throw new Error(data || 'Unable to delete student')
      }

      setMessage(data || 'Student deleted successfully!')
      await fetchStudents()
    } catch (err) {
      setError(err.message || 'Failed to delete student')
    }
  }

  // Excel bulk upload
  async function handleExcelUpload(event) {
    event.preventDefault()

    setUploadError('')
    setUploadResult(null)
    setMessage('')

    if (!excelFile) {
      setUploadError('Please select an Excel file.')
      return
    }

    const filename = excelFile.name.toLowerCase()

    if (!filename.endsWith('.xlsx') && !filename.endsWith('.xls')) {
      setUploadError('Please select an .xlsx or .xls file.')
      return
    }

    const formData = new FormData()
    formData.append('file', excelFile)

    setUploadingExcel(true)

    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/students/bulk-upload`,
        {
          method: 'POST',
          body: formData,
        }
      )

      const responseText = await response.text()
      let data = {}

      try {
        data = responseText ? JSON.parse(responseText) : {}
      } catch {
        throw new Error(responseText || 'Unable to process Excel upload')
      }

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Excel upload failed'
        )
      }

      setUploadResult(data)
      setExcelFile(null)

      event.target.reset()
      await fetchStudents()
    } catch (err) {
      setUploadError(err.message || 'Excel upload failed')
    } finally {
      setUploadingExcel(false)
    }
  }

  // Search and filter students
  const filteredStudents = students.filter((student) => {
    const search = searchTerm.trim().toLowerCase()

    const matchesSearch =
      !search ||
      String(student.studentId).toLowerCase().includes(search) ||
      (student.name || '').toLowerCase().includes(search) ||
      (student.email || '').toLowerCase().includes(search)

    const matchesBranch =
      !selectedBranch ||
      String(student.branchId) === selectedBranch

    const cgpa = Number(student.cgpa)

    const matchesMinCgpa =
      minCgpa === '' || cgpa >= Number(minCgpa)

    const matchesMaxCgpa =
      maxCgpa === '' || cgpa <= Number(maxCgpa)

    return (
      matchesSearch &&
      matchesBranch &&
      matchesMinCgpa &&
      matchesMaxCgpa
    )
  })

  // Clear filters
  function clearFilters() {
    setSearchTerm('')
    setSelectedBranch('')
    setMinCgpa('')
    setMaxCgpa('')
  }

  // Get branch name
  function getBranchName(branchId) {
    const branch = branches.find(
      (item) => Number(item.branchId) === Number(branchId)
    )

    return branch ? branch.branchName : `Branch ${branchId}`
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'

  const labelClass =
    'mb-2 block text-sm font-semibold text-slate-700'

  const cardClass =
    'mb-7 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-md sm:p-8'

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <header className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-7 text-white shadow-lg sm:p-9">
          <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-100">
                CareerBridge Administration
              </p>

              <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Student Management
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
                Manage student accounts, update academic information
                and onboard students in bulk using Excel.
              </p>
            </div>

            <div className="min-w-40 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
              <p className="text-sm text-indigo-100">
                Registered Students
              </p>
              <p className="mt-1 text-4xl font-extrabold">
                {students.length}
              </p>
              <p className="mt-1 text-xs text-indigo-100">
                Student accounts
              </p>
            </div>
          </div>

          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-white/10" />
          <div className="absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-white/10" />
        </header>

        {/* Dashboard summary */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Students
                </p>
                <h3 className="mt-2 text-3xl font-bold text-slate-900">
                  {students.length}
                </h3>
              </div>
              <div className="rounded-xl bg-indigo-100 p-3 text-2xl">
                👨‍🎓
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              All student accounts
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Available Branches
                </p>
                <h3 className="mt-2 text-3xl font-bold text-slate-900">
                  {branches.length}
                </h3>
              </div>
              <div className="rounded-xl bg-purple-100 p-3 text-2xl">
                🏫
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Academic departments
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Filtered Students
                </p>
                <h3 className="mt-2 text-3xl font-bold text-slate-900">
                  {filteredStudents.length}
                </h3>
              </div>
              <div className="rounded-xl bg-emerald-100 p-3 text-2xl">
                📊
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Matching current filters
            </p>
          </div>

        </div>

        {/* Global messages */}
        {message && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm font-medium text-green-700">
            <span className="text-lg">✓</span>
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            <span className="text-lg">!</span>
            {error}
          </div>
        )}

        {/* Add student */}
        <section className={cardClass}>
          <div className="mb-7 flex items-center gap-4">
            <div className="rounded-2xl bg-indigo-100 p-3 text-2xl">
              ➕
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Add New Student
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Create an individual student login account.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateStudent}>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

              <div>
                <label className={labelClass}>Student ID</label>
                <input
                  type="number"
                  name="studentId"
                  value={form.studentId}
                  onChange={handleFormChange}
                  required
                  className={inputClass}
                  placeholder="Enter student ID"
                />
              </div>

              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                  className={inputClass}
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleFormChange}
                  required
                  className={inputClass}
                  placeholder="name@gmail.com"
                />
              </div>

              <div>
                <label className={labelClass}>Initial Password</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleFormChange}
                  minLength={8}
                  required
                  className={inputClass}
                  placeholder="Create initial password"
                />
              </div>

              <div>
                <label className={labelClass}>CGPA</label>
                <input
                  type="number"
                  name="cgpa"
                  value={form.cgpa}
                  onChange={handleFormChange}
                  min="0"
                  max="10"
                  step="0.01"
                  required
                  className={inputClass}
                  placeholder="Example: 8.50"
                />
              </div>

              <div>
                <label className={labelClass}>Branch</label>
                <select
                  name="branchId"
                  value={form.branchId}
                  onChange={handleFormChange}
                  required
                  className={inputClass}
                >
                  <option value="">Select branch</option>
                  {branches.map((branch) => (
                    <option key={branch.branchId} value={branch.branchId}>
                      {branch.branchName}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-7 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Creating Account...' : 'Create Student Account'}
              </button>

              <button
                type="button"
                onClick={() => setForm(initialForm)}
                className="rounded-xl border border-slate-200 px-6 py-3 font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Clear Form
              </button>
            </div>
          </form>
        </section>

        {/* Excel upload */}
        <section className="mb-7 rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm transition hover:shadow-md sm:p-8">
          <div className="mb-5 flex items-center gap-4">
            <div className="rounded-2xl bg-emerald-100 p-3 text-2xl">
              📊
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Excel Bulk Student Upload
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add multiple student accounts using one Excel file.
              </p>
            </div>
          </div>

          <div className="my-5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl bg-indigo-600 p-3 text-xl text-white">
                📁
              </div>
              <div>
                <h3 className="font-bold text-indigo-950">
                  Prepare your Excel file
                </h3>
                <p className="text-xs text-indigo-700">
                  Six columns required for each student
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[
                'Student ID',
                'Name',
                'Email',
                'Initial Password',
                'CGPA',
                'Branch ID',
              ].map((column, index) => (
                <div
                  key={column}
                  className="flex items-center gap-2 rounded-lg border border-indigo-100 bg-white/80 px-3 py-2 text-sm text-slate-700"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    {index + 1}
                  </span>
                  {column}
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-5 text-indigo-800">
              Use these columns in the first row as headers. Add student
              records from the second row onward. Branch ID must match
              an existing branch in CareerBridge.
            </p>
          </div>

          <form onSubmit={handleExcelUpload}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(event) => {
                  setExcelFile(event.target.files?.[0] || null)
                  setUploadResult(null)
                  setUploadError('')
                }}
                className="block w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
              />

              <button
                type="submit"
                disabled={!excelFile || uploadingExcel}
                className="shrink-0 rounded-xl bg-indigo-600 px-7 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploadingExcel ? 'Uploading...' : 'Upload Excel'}
              </button>
            </div>

            {excelFile && (
              <p className="mt-3 text-sm text-slate-500">
                Selected file: <strong>{excelFile.name}</strong>
              </p>
            )}
          </form>

          {uploadError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {uploadError}
            </div>
          )}

          {uploadResult && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="mb-4 font-bold text-slate-900">
                Excel Upload Report
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-4 shadow-sm">
                  <p className="text-sm text-slate-500">Total Rows</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {uploadResult.totalRows ?? 0}
                  </p>
                </div>

                <div className="rounded-xl bg-green-50 p-4">
                  <p className="text-sm text-green-700">Successful</p>
                  <p className="mt-1 text-2xl font-bold text-green-700">
                    {uploadResult.successful ?? 0}
                  </p>
                </div>

                <div className="rounded-xl bg-red-50 p-4">
                  <p className="text-sm text-red-700">Failed</p>
                  <p className="mt-1 text-2xl font-bold text-red-700">
                    {uploadResult.failed ?? 0}
                  </p>
                </div>
              </div>

              <h4 className="mb-3 mt-5 font-semibold text-slate-800">
                Row Details
              </h4>

              <div className="max-h-64 space-y-2 overflow-y-auto">
                {(uploadResult.messages || []).map((item, index) => (
                  <p
                    key={index}
                    className="rounded-lg bg-white p-3 text-sm text-slate-700"
                  >
                    {typeof item === 'string'
                      ? item
                      : JSON.stringify(item)}
                  </p>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Search and filters */}
        <section className={cardClass}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-amber-100 p-3 text-2xl">
                🔎
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Search and Filter
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Find students using their details, branch or CGPA.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              placeholder="Search ID, name or email"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className={inputClass}
            />

            <select
              value={selectedBranch}
              onChange={(event) => setSelectedBranch(event.target.value)}
              className={inputClass}
            >
              <option value="">All Branches</option>
              {branches.map((branch) => (
                <option key={branch.branchId} value={branch.branchId}>
                  {branch.branchName}
                </option>
              ))}
            </select>

            <input
              type="number"
              placeholder="Minimum CGPA"
              min="0"
              max="10"
              step="0.01"
              value={minCgpa}
              onChange={(event) => setMinCgpa(event.target.value)}
              className={inputClass}
            />

            <input
              type="number"
              placeholder="Maximum CGPA"
              min="0"
              max="10"
              step="0.01"
              value={maxCgpa}
              onChange={(event) => setMaxCgpa(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <p className="text-sm text-slate-500">
              Showing{' '}
              <strong className="text-slate-900">
                {filteredStudents.length}
              </strong>{' '}
              of{' '}
              <strong className="text-slate-900">
                {students.length}
              </strong>{' '}
              students
            </p>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Live filtering
            </span>
          </div>
        </section>

        {/* Student list */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-sky-100 p-3 text-2xl">
                👥
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  All Students
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  View and manage student accounts.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchStudents}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center">
              <p className="text-slate-500">Loading students...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
              <div className="mb-3 text-4xl">🎓</div>
              <h3 className="font-semibold text-slate-800">
                No students found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try changing your search or filter settings.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-100">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-4">Student ID</th>
                    <th className="px-4 py-4">Name</th>
                    <th className="px-4 py-4">Email</th>
                    <th className="px-4 py-4">Branch</th>
                    <th className="px-4 py-4">CGPA</th>
                    <th className="px-4 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.studentId}
                      className="border-b border-slate-100 transition hover:bg-indigo-50/50"
                    >
                      <td className="px-4 py-4 font-bold text-slate-800">
                        {student.studentId}
                      </td>

                      <td className="px-4 py-4 font-medium text-slate-700">
                        {student.name}
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-600">
                        {student.email}
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                          {getBranchName(student.branchId)}
                        </span>
                      </td>

                      <td className="px-4 py-4 font-semibold text-slate-700">
                        {student.cgpa ?? 'N/A'}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(student)}
                            className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteStudent(student.studentId)
                            }
                            className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Edit student modal */}
        {editingStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="my-8 w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8">

              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Student Administration
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-slate-900">
                    Edit Student Details
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Student ID: {editingStudent.studentId}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-slate-600 transition hover:bg-slate-200"
                  aria-label="Close edit form"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleUpdateStudent}>
                <div className="space-y-4">

                  <div>
                    <label className={labelClass}>Student ID</label>
                    <input
                      value={editingStudent.studentId}
                      disabled
                      className={`${inputClass} bg-slate-100`}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={editForm.name}
                      onChange={handleEditFormChange}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Email</label>
                    <input
                      type="email"
                      name="email"
                      value={editForm.email}
                      onChange={handleEditFormChange}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>CGPA</label>
                    <input
                      type="number"
                      name="cgpa"
                      value={editForm.cgpa}
                      onChange={handleEditFormChange}
                      min="0"
                      max="10"
                      step="0.01"
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Branch</label>
                    <select
                      name="branchId"
                      value={editForm.branchId}
                      onChange={handleEditFormChange}
                      required
                      className={inputClass}
                    >
                      <option value="">Select branch</option>
                      {branches.map((branch) => (
                        <option key={branch.branchId} value={branch.branchId}>
                          {branch.branchName}
                        </option>
                      ))}
                    </select>
                  </div>

                </div>

                <div className="mt-7 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    disabled={updating}
                    className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={updating}
                    className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {updating ? 'Saving Changes...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
