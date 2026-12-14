

const API_BASE_URL = 'https://careerbridge-backend-f2ea.onrender.com/api'


// Common API response handler
async function handleResponse(response, defaultErrorMessage) {
  const responseText = await response.text()
  let data = null

  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      data = responseText
    }
  }

  if (!response.ok) {
    const errorMessage =
      typeof data === 'string'
        ? data
        : data?.message || data?.error || defaultErrorMessage

    throw new Error(errorMessage)
  }

  return data
}

// Student login
export async function studentLogin(email, password) {
  const response = await fetch(`${API_BASE_URL}/students/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  return handleResponse(response, 'Student login failed')
}

// Get all jobs
export async function getAllJobs() {
  const response = await fetch(`${API_BASE_URL}/jobs`)
  return handleResponse(response, 'Unable to fetch jobs')
}

// Apply for job
export async function applyForJob(studentId, jobId) {
  const response = await fetch(`${API_BASE_URL}/applications`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ studentId, jobId }),
  })

  return handleResponse(response, 'Unable to apply for this job')
}

// Recruiter login
export async function companyLogin(email, password) {
  const response = await fetch(`${API_BASE_URL}/companies/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  return handleResponse(response, 'Recruiter login failed')
}

// Recruiter / company registration
export async function companyRegister(companyData) {
  const response = await fetch(`${API_BASE_URL}/companies/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(companyData),
  })

  return handleResponse(response, 'Company registration failed')
}

// Get company details
export async function getCompany(companyId) {
  const response = await fetch(`${API_BASE_URL}/companies/${companyId}`)
  return handleResponse(response, 'Unable to fetch company details')
}

// Get jobs posted by company
export async function getCompanyJobs(companyId) {
  const response = await fetch(
    `${API_BASE_URL}/jobs/company/${companyId}`
  )

  return handleResponse(response, 'Unable to fetch company jobs')
}

// Get applications for a job
export async function getApplicationsByJob(jobId) {
  const response = await fetch(
    `${API_BASE_URL}/applications/job/${jobId}`
  )

  return handleResponse(response, 'Unable to fetch job applications')
}

// Get recruiter assessment results
export async function getRecruiterAssessmentResults(companyId, jobId) {
  const response = await fetch(
    `${API_BASE_URL}/aptitude-assignments/recruiter/company/${companyId}/job/${jobId}/results`
  )

  return handleResponse(
    response,
    'Unable to fetch aptitude assessment results'
  )
}

// Get aptitude test for a job
export async function getAptitudeTestByJob(jobId) {
  const response = await fetch(
    `${API_BASE_URL}/aptitude-tests/job/${jobId}`
  )

  if (response.status === 404) {
    return null
  }

  return handleResponse(response, 'Unable to fetch aptitude test')
}

// Create aptitude test
export async function createAptitudeTest(testData) {
  const response = await fetch(`${API_BASE_URL}/aptitude-tests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(testData),
  })

  return handleResponse(response, 'Unable to create aptitude test')
}

// Update aptitude test
export async function updateAptitudeTest(testId, testData) {
  const response = await fetch(
    `${API_BASE_URL}/aptitude-tests/${testId}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData),
    }
  )

  return handleResponse(response, 'Unable to update aptitude test')
}

// Publish aptitude test
export async function publishAptitudeTest(testId) {
  const response = await fetch(
    `${API_BASE_URL}/aptitude-tests/${testId}/status?status=Published`,
    {
      method: 'PUT',
    }
  )

  return handleResponse(response, 'Unable to publish aptitude test')
}

// Admin login
export async function adminLogin(email, password) {
  const response = await fetch(`${API_BASE_URL}/admin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  return handleResponse(response, 'Admin login failed')
}

// Update recruiter application status
export async function updateRecruiterApplicationStatus(
  companyId,
  jobId,
  applicationId,
  status
) {
  const response = await fetch(
    `${API_BASE_URL}/applications/recruiter/company/${companyId}/job/${jobId}/application/${applicationId}/status?status=${encodeURIComponent(status)}`,
    {
      method: 'PUT',
    }
  )

  return handleResponse(
    response,
    'Unable to update application status'
  )
}
