import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function MySkills({ student, onBack }) {
  const [availableSkills, setAvailableSkills] = useState([])
  const [mySkills, setMySkills] = useState([])
  const [selectedSkill, setSelectedSkill] = useState('')
  const [customSkillName, setCustomSkillName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingCustom, setSavingCustom] = useState(false)
  const [deletingSkillId, setDeletingSkillId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const fetchSkills = async () => {
    try {
      setError('')

      const [availableResponse, mySkillsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/student-skills/available`),
        fetch(`${API_BASE_URL}/student-skills/student/${student.studentId}`)
      ])

      if (!availableResponse.ok || !mySkillsResponse.ok) {
        throw new Error('Unable to load skills.')
      }

      const availableData = await availableResponse.json()
      const mySkillsData = await mySkillsResponse.json()

      setAvailableSkills(Array.isArray(availableData) ? availableData : [])
      setMySkills(Array.isArray(mySkillsData) ? mySkillsData : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSkills()
  }, [student.studentId])

  // Add a predefined skill
  const handleAddSkill = async (event) => {
    event.preventDefault()

    if (!selectedSkill) {
      setMessage('Please select a skill.')
      return
    }

    setSaving(true)
    setMessage('')
    setError('')

    try {
      const response = await fetch(`${API_BASE_URL}/student-skills`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          studentId: student.studentId,
          skillId: Number(selectedSkill)
        })
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to add skill.'
        )
      }

      setMessage('Skill added successfully!')
      setSelectedSkill('')
      await fetchSkills()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Add a student-specific custom skill
  const handleAddCustomSkill = async (event) => {
    event.preventDefault()

    const cleanSkillName = customSkillName.trim()

    if (!cleanSkillName) {
      setMessage('Please enter a skill name.')
      return
    }

    setSavingCustom(true)
    setMessage('')
    setError('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/student-skills/custom`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            studentId: student.studentId,
            skillName: cleanSkillName
          })
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to add custom skill.'
        )
      }

      setMessage('Your custom skill was added successfully!')
      setCustomSkillName('')
      await fetchSkills()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSavingCustom(false)
    }
  }

  // Remove a predefined or custom skill
  const handleRemoveSkill = async (skill) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${skill.skillName}?`
    )

    if (!confirmed) return

    const identifier = skill.custom
      ? skill.customSkillId
      : skill.skillId

    setDeletingSkillId(identifier)
    setMessage('')
    setError('')

    try {
      const url = skill.custom
        ? `${API_BASE_URL}/student-skills/student/${student.studentId}/custom/${skill.customSkillId}`
        : `${API_BASE_URL}/student-skills/student/${student.studentId}/skill/${skill.skillId}`

      const response = await fetch(url, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(
          data.message || data.error || 'Unable to remove skill.'
        )
      }

      setMessage('Skill removed successfully!')
      await fetchSkills()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setDeletingSkillId(null)
    }
  }

  const mySkillIds = mySkills
    .filter((skill) => !skill.custom)
    .map((skill) => skill.skillId)

  const skillsToAdd = availableSkills.filter(
    (skill) => !mySkillIds.includes(skill.skillId)
  )

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-10">
          <button
            onClick={onBack}
            className="mb-8 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            ← Back to Dashboard
          </button>

          <p className="mb-2 text-xs font-bold tracking-[0.2em] text-blue-600">
            STUDENT PORTAL
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            My Skills
          </h1>

          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Manage your technical skills and strengthen your profile.
          </p>
        </div>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            My Technical Skills
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            You have added{' '}
            <strong className="text-blue-600">{mySkills.length}</strong>{' '}
            skill(s) to your profile.
          </p>
        </div>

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

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Add predefined skill */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-2 text-xl font-bold text-slate-900">
            Add an Available Skill
          </h2>

          <p className="mb-5 text-sm text-slate-500">
            Select a skill from CareerBridge's predefined skill list.
          </p>

          <form
            onSubmit={handleAddSkill}
            className="flex flex-col gap-4 sm:flex-row"
          >
            <select
              value={selectedSkill}
              onChange={(event) => setSelectedSkill(event.target.value)}
              required
              className={inputClass}
            >
              <option value="">Select a skill</option>

              {skillsToAdd.map((skill) => (
                <option key={skill.skillId} value={skill.skillId}>
                  {skill.skillName}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={saving || skillsToAdd.length === 0}
              className="shrink-0 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {saving ? 'Adding...' : 'Add Skill'}
            </button>
          </form>

          {skillsToAdd.length === 0 && !loading && (
            <p className="mt-4 text-sm text-green-700">
              You have already added all available predefined skills.
            </p>
          )}
        </div>

        {/* Add custom student-specific skill */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-2 text-xl font-bold text-slate-900">
            Add Your Own Skill
          </h2>

          <p className="mb-5 text-sm text-slate-500">
            Can't find a skill in the dropdown? Add your own. It will appear
            only in your profile, not in other students' profiles.
          </p>

          <form
            onSubmit={handleAddCustomSkill}
            className="flex flex-col gap-4 sm:flex-row"
          >
            <input
              type="text"
              value={customSkillName}
              onChange={(event) => setCustomSkillName(event.target.value)}
              placeholder="Example: Spring Boot, Figma, Power BI"
              maxLength={100}
              required
              className={inputClass}
            />

            <button
              type="submit"
              disabled={savingCustom}
              className="shrink-0 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {savingCustom ? 'Adding...' : 'Add Custom Skill'}
            </button>
          </form>
        </div>

        {/* Display student skills */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              Skills in My Profile
            </h2>

            <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
              {mySkills.length} Skills
            </span>
          </div>

          {loading && (
            <p className="py-6 text-center text-sm text-slate-600">
              Loading your skills...
            </p>
          )}

          {!loading && !error && mySkills.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center">
              <p className="text-sm text-slate-600">
                No skills added yet. Select or create a skill above to get
                started.
              </p>
            </div>
          )}

          {!loading && mySkills.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {mySkills.map((skill) => {
                const identifier = skill.custom
                  ? skill.customSkillId
                  : skill.skillId

                return (
                  <div
                    key={`${skill.custom ? 'custom' : 'predefined'}-${identifier}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-blue-200"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-lg">
                        ⚡
                      </span>

                      <div className="min-w-0">
                        <strong className="block truncate text-sm font-semibold text-slate-800">
                          {skill.skillName}
                        </strong>

                        {skill.custom && (
                          <span className="text-xs text-indigo-600">
                            Personal skill
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleRemoveSkill(skill)}
                      disabled={deletingSkillId === identifier}
                      className="shrink-0 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingSkillId === identifier
                        ? 'Removing...'
                        : 'Remove'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default MySkills