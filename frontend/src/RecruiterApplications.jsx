
import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

function RecruiterApplications({ company, onBack }) {
  const [applications, setApplications] = useState([])
  const [jobs, setJobs] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [schedulingId, setSchedulingId] = useState(null)

  const [scheduleForm, setScheduleForm] = useState({
    roundName: 'Technical',
    startTime: '',
    endTime: '',
    interviewMode: 'Online',
    meetingLink: '',
    location: '',
    instructions: '',
  })

  async function loadApplications() {
    try {
      setLoading(true)
      setMessage('')

      const jobsResponse = await fetch(
        `${API_BASE_URL}/jobs/company/${company.companyId}`
      )

      const jobsData = await jobsResponse.json().catch(() => [])

      if (!jobsResponse.ok) {
        throw new Error('Unable to load company jobs')
      }

      const companyJobs = Array.isArray(jobsData) ? jobsData : []
      setJobs(companyJobs)

      const applicationResults = await Promise.all(
        companyJobs.map(async (job) => {
          const response = await fetch(
            `${API_BASE_URL}/applications/job/${job.jobId}`
          )

          const data = await response.json().catch(() => [])

          if (!response.ok) {
            throw new Error(
              `Unable to load applications for job ${job.jobId}`
            )
          }

          return Array.isArray(data) ? data : []
        })
      )

      setApplications(applicationResults.flat())
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (company?.companyId) {
      loadApplications()
    }
  }, [company?.companyId])

  async function updateStatus(applicationId, status) {
    try {
      setUpdatingId(applicationId)
      setMessage('')

      const response = await fetch(
        `${API_BASE_URL}/admin/applications/${applicationId}/status`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'text/plain' },
          body: status,
        }
      )

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(
          data.message || data.error || 'Unable to update status'
        )
      }

      setMessage(`Application #${applicationId} updated to ${status}.`)
      await loadApplications()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setUpdatingId(null)
    }
  }

  function openScheduleForm(applicationId) {
    setSchedulingId(applicationId)
    setMessage('')

    setScheduleForm({
      roundName: 'Technical',
      startTime: '',
      endTime: '',
      interviewMode: 'Online',
      meetingLink: '',
      location: '',
      instructions: '',
    })
  }

  function closeScheduleForm() {
    setSchedulingId(null)
  }

  function handleScheduleChange(event) {
    const { name, value } = event.target

    setScheduleForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function scheduleInterview(applicationId) {
    try {
      setUpdatingId(applicationId)
      setMessage('')

      if (!scheduleForm.startTime || !scheduleForm.endTime) {
        throw new Error('Please select interview start and end times.')
      }

      if (
        new Date(scheduleForm.endTime) <=
        new Date(scheduleForm.startTime)
      ) {
        throw new Error('Interview end time must be after start time.')
      }

      if (
        scheduleForm.interviewMode === 'Online' &&
        !scheduleForm.meetingLink.trim()
      ) {
        throw new Error('Please enter the online meeting link.')
      }

      if (
        scheduleForm.interviewMode === 'Offline' &&
        !scheduleForm.location.trim()
      ) {
        throw new Error('Please enter the interview venue.')
      }

      const requestBody = {
        applicationId,
        recruiterCompanyId: company.companyId,
        roundName: scheduleForm.roundName,
        startTime: scheduleForm.startTime,
        endTime: scheduleForm.endTime,
        interviewMode: scheduleForm.interviewMode,
        meetingLink: scheduleForm.meetingLink,
        location: scheduleForm.location,
        instructions: scheduleForm.instructions,
      }

      const response = await fetch(
        `${API_BASE_URL}/interviews/schedule`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.error || data.message || 'Unable to schedule interview'
        )
      }

      setSchedulingId(null)

      setMessage(
        `Interview scheduled successfully for Application #${applicationId}.`
      )

      await loadApplications()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setUpdatingId(null)
    }
  }

  function getJobTitle(jobId) {
    const job = jobs.find(
      (item) => String(item.jobId) === String(jobId)
    )

    return job ? job.title : 'Unknown Job'
  }

  function normalizeStatus(status) {
    return String(status || 'Applied').trim().toLowerCase()
  }

  function getStatusStyle(status) {
    switch (normalizeStatus(status)) {
      case 'selected':
        return 'bg-green-100 text-green-700'

      case 'rejected':
        return 'bg-red-100 text-red-700'

      case 'shortlisted':
        return 'bg-blue-100 text-blue-700'

      case 'interview scheduled':
        return 'bg-purple-100 text-purple-700'

      case 'interview completed':
        return 'bg-indigo-100 text-indigo-700'

      default:
        return 'bg-amber-100 text-amber-700'
    }
  }

  function getNextOptions(status) {
    switch (normalizeStatus(status)) {
      case 'interview scheduled':
        return [
          {
            value: 'Interview Completed',
            label: 'Mark Interview Completed',
          },
        ]

      case 'interview completed':
        return [
          {
            value: 'Selected',
            label: 'Select Candidate',
          },
          {
            value: 'Rejected',
            label: 'Reject Candidate',
          },
        ]

      default:
        return []
    }
  }

  function getStatusMessage(status) {
    switch (normalizeStatus(status)) {
      case 'applied':
        return 'Waiting for the student to complete the aptitude assessment. The result will determine shortlisting.'

      case 'shortlisted':
        return 'This student passed the aptitude assessment. You can now schedule the first interview round.'

      case 'interview scheduled':
        return 'The candidate has an interview scheduled. You can update the application after completing the interview.'

      case 'interview completed':
        return 'The interview is completed. You can now make the final selection decision.'

      case 'selected':
        return 'This candidate has been selected.'

      case 'rejected':
        return 'This application has been rejected.'

      case 'deadline crossed':
        return 'The student missed the aptitude assessment deadline.'

      default:
        return 'Check the application and assessment status.'
    }
  }

  function handleStatusChange(applicationId, event) {
    const newStatus = event.target.value

    if (!newStatus) return

    updateStatus(applicationId, newStatus)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-600">
          Loading applications...
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">

        {/* PAGE HEADER */}
        <div className="mb-8">
          <button
            onClick={onBack}
            className="mb-5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            ← Back to Dashboard
          </button>

          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Applications Received
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Company:{' '}
            <span className="font-semibold text-slate-800">
              {company.companyName}
            </span>
          </p>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            {message}
          </div>
        )}

        {/* APPLICATION COUNT */}
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900">
            Student Applications
          </h3>

          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
            {applications.length}{' '}
            {applications.length === 1 ? 'Application' : 'Applications'}
          </span>
        </div>

        {/* EMPTY STATE */}
        {applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-semibold text-slate-800">
              No applications received
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No students have applied for your jobs yet.
            </p>
          </div>
        ) : (

          /* APPLICATION CARDS */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {applications.map((application) => {
              const status = application.status || 'Applied'
              const nextOptions = getNextOptions(status)
              const isUpdating =
                updatingId === application.applicationId

              const isShortlisted =
                normalizeStatus(status) === 'shortlisted'

              const showScheduleForm =
                schedulingId === application.applicationId

              return (
                <div
                  key={application.applicationId}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >

                  {/* CARD HEADER */}
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        Application #{application.applicationId}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {getJobTitle(application.jobId)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}
                    >
                      {status}
                    </span>
                  </div>

                  {/* APPLICATION DETAILS */}
                  <div className="space-y-3 text-sm text-slate-600">

                    <p>
                      <span className="font-semibold text-slate-800">
                        Job ID:
                      </span>{' '}
                      {application.jobId}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">
                        Student ID:
                      </span>{' '}
                      {application.studentId}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">
                        Applied Date:
                      </span>{' '}
                      {application.appliedDate}
                    </p>

                    <p>
                      <span className="font-semibold text-slate-800">
                        Current Status:
                      </span>{' '}
                      {status}
                    </p>

                  </div>

                  {/* WORKFLOW INFORMATION */}
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-800">
                      Application Progress
                    </p>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {getStatusMessage(status)}
                    </p>
                  </div>

                  {/* SCHEDULE INTERVIEW BUTTON */}
                  {isShortlisted && !showScheduleForm && (
                    <div className="mt-5">
                      <button
                        onClick={() =>
                          openScheduleForm(application.applicationId)
                        }
                        className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        + Schedule Interview
                      </button>
                    </div>
                  )}

                  {/* INTERVIEW SCHEDULING FORM */}
                  {showScheduleForm && (
                    <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-5">

                      <h4 className="mb-4 text-lg font-bold text-slate-900">
                        Schedule Interview
                      </h4>

                      <div className="space-y-4">

                        {/* ROUND */}
                        <div>
                          <label className="mb-1 block text-sm font-semibold text-slate-700">
                            Interview Round
                          </label>

                          <select
                            name="roundName"
                            value={scheduleForm.roundName}
                            onChange={handleScheduleChange}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                          >
                            <option value="Technical">Technical</option>
                            <option value="HR">HR</option>
                            <option value="Managerial">Managerial</option>
                            <option value="Final">Final</option>
                          </select>
                        </div>

                        {/* START TIME */}
                        <div>
                          <label className="mb-1 block text-sm font-semibold text-slate-700">
                            Interview Start Date & Time
                          </label>

                          <input
                            type="datetime-local"
                            name="startTime"
                            value={scheduleForm.startTime}
                            onChange={handleScheduleChange}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                          />
                        </div>

                        {/* END TIME */}
                        <div>
                          <label className="mb-1 block text-sm font-semibold text-slate-700">
                            Interview End Date & Time
                          </label>

                          <input
                            type="datetime-local"
                            name="endTime"
                            value={scheduleForm.endTime}
                            onChange={handleScheduleChange}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                          />
                        </div>

                        {/* MODE */}
                        <div>
                          <label className="mb-1 block text-sm font-semibold text-slate-700">
                            Interview Mode
                          </label>

                          <select
                            name="interviewMode"
                            value={scheduleForm.interviewMode}
                            onChange={handleScheduleChange}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                          >
                            <option value="Online">Online</option>
                            <option value="Offline">Offline</option>
                          </select>
                        </div>

                        {/* ONLINE LINK */}
                        {scheduleForm.interviewMode === 'Online' && (
                          <div>
                            <label className="mb-1 block text-sm font-semibold text-slate-700">
                              Meeting Link
                            </label>

                            <input
                              type="url"
                              name="meetingLink"
                              value={scheduleForm.meetingLink}
                              onChange={handleScheduleChange}
                              placeholder="https://meet.google.com/..."
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                            />
                          </div>
                        )}

                        {/* OFFLINE LOCATION */}
                        {scheduleForm.interviewMode === 'Offline' && (
                          <div>
                            <label className="mb-1 block text-sm font-semibold text-slate-700">
                              Interview Venue
                            </label>

                            <input
                              type="text"
                              name="location"
                              value={scheduleForm.location}
                              onChange={handleScheduleChange}
                              placeholder="Enter office address or venue"
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                            />
                          </div>
                        )}

                        {/* INSTRUCTIONS */}
                        <div>
                          <label className="mb-1 block text-sm font-semibold text-slate-700">
                            Instructions
                          </label>

                          <textarea
                            name="instructions"
                            value={scheduleForm.instructions}
                            onChange={handleScheduleChange}
                            rows="3"
                            placeholder="Enter interview instructions for the student..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                          />
                        </div>

                        {/* ACTION BUTTONS */}
                        <div className="flex gap-3 pt-2">

                          <button
                            onClick={() =>
                              scheduleInterview(application.applicationId)
                            }
                            disabled={isUpdating}
                            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {isUpdating
                              ? 'Scheduling...'
                              : 'Confirm Interview'}
                          </button>

                          <button
                            onClick={closeScheduleForm}
                            disabled={isUpdating}
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            Cancel
                          </button>

                        </div>

                      </div>
                    </div>
                  )}

                  {/* OTHER RECRUITER ACTIONS */}
                  <div className="mt-6 border-t border-slate-100 pt-4">

                    {nextOptions.length > 0 ? (
                      <>
                        <label
                          htmlFor={`status-${application.applicationId}`}
                          className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                          Next Action
                        </label>

                        <select
                          id={`status-${application.applicationId}`}
                          value=""
                          disabled={isUpdating}
                          onChange={(event) =>
                            handleStatusChange(
                              application.applicationId,
                              event
                            )
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
                        >
                          <option value="">
                            {isUpdating
                              ? 'Updating...'
                              : 'Choose next action'}
                          </option>

                          {nextOptions.map((option) => (
                            <option
                              key={option.value}
                              value={option.value}
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <div className="rounded-lg bg-slate-100 px-4 py-3 text-sm font-medium text-slate-600">
                        {normalizeStatus(status) === 'applied'
                          ? 'No recruiter action available yet.'
                          : isShortlisted
                            ? 'Schedule an interview to proceed.'
                            : 'No further action available for this application.'}
                      </div>
                    )}

                  </div>

                </div>
              )
            })}
          </div>
        )}

      </div>
    </div>
  )
}

export default RecruiterApplications
