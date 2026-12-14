
import { useEffect, useState } from 'react'

const API = 'http://https://careerbridge-backend-f2ea.onrender.com/api'

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options)
  const text = await response.text()

  let data
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!response.ok) {
    throw new Error(
      typeof data === 'string'
        ? data
        : data?.message || data?.error || 'Request failed'
    )
  }

  return data
}

function StudentAptitudeTest({ student, assignment, onBack }) {
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [currentIndex, setCurrentIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(null)
  const [loading, setLoading] = useState(false)
  const [started, setStarted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const studentId = student.studentId
  const assignmentId = assignment.assignmentId

  async function startOrResumeTest() {
    setLoading(true)
    setError('')

    try {
      const startedAssignment = await apiRequest(
        `${API}/aptitude-assignments/student/${studentId}/${assignmentId}/start`,
        { method: 'POST' }
      )

      const questionData = await apiRequest(
        `${API}/aptitude-assignments/student/${studentId}/${assignmentId}/questions`
      )

      if (!Array.isArray(questionData) || questionData.length === 0) {
        throw new Error('No questions are available for this test.')
      }

      setQuestions(questionData)
      setStarted(true)

      if (startedAssignment.expiresAt) {
        const expiry = new Date(startedAssignment.expiresAt).getTime()
        setTimeLeft(Math.max(0, Math.floor((expiry - Date.now()) / 1000)))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadResult() {
    setLoading(true)
    setError('')

    try {
      const data = await apiRequest(
        `${API}/aptitude-assignments/student/${studentId}/${assignmentId}/result`
      )
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (assignment.assignmentStatus === 'Submitted') {
      loadResult()
    }
  }, [])

  useEffect(() => {
    if (!started || timeLeft === null || result) return

    if (timeLeft <= 0) {
      submitTest()
      return
    }

    const timer = setTimeout(() => {
      setTimeLeft(previous => Math.max(0, previous - 1))
    }, 1000)

    return () => clearTimeout(timer)
  }, [started, timeLeft, result])

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60

    return `${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds
    ).padStart(2, '0')}`
  }

  function selectAnswer(questionId, option) {
    setAnswers(previous => ({
      ...previous,
      [questionId]: option
    }))
  }

  async function submitTest() {
    if (submitting || result) return

    const confirmed = timeLeft > 0
      ? window.confirm('Are you sure you want to submit your test?')
      : true

    if (!confirmed) return

    setSubmitting(true)
    setError('')

    try {
      const answerList = questions.map(question => ({
        questionId: question.questionId,
        selectedAnswer: answers[question.questionId] || null
      }))

      const data = await apiRequest(
        `${API}/aptitude-assignments/student/${studentId}/${assignmentId}/submit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            answers: answerList
          })
        }
      )

      setResult(data)
      setStarted(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const currentQuestion = questions[currentIndex]

  if (loading && !started && !result) {
    return (
      <div className="min-h-screen bg-slate-50 p-8 text-center">
        Loading aptitude test...
      </div>
    )
  }

  if (result) {
    const percentage = Number(result.percentage || 0)
    const passed = result.resultStatus === 'Passed'

    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow">
          <div className="text-5xl">
            {passed ? '🎉' : '📋'}
          </div>

          <h1 className="mt-4 text-3xl font-bold text-slate-900">
            Test Completed
          </h1>

          <p className="mt-3 text-slate-600">
            Your aptitude test has been evaluated.
          </p>

          <div className="my-8 rounded-xl bg-slate-50 p-6">
            <p className="text-sm text-slate-500">Your Score</p>

            <p className="mt-2 text-5xl font-bold text-indigo-600">
              {percentage}%
            </p>

            <p className="mt-3 font-semibold">
              {result.resultStatus}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Required passing score: 75%
            </p>

            <p className="mt-3 text-sm text-slate-600">
              Correct answers: {result.correctAnswers} / {result.totalQuestions}
            </p>

            <p className="mt-1 text-sm text-slate-600">
              Marks: {result.marksObtained} / {result.totalMarks}
            </p>
          </div>

          <p className={`font-semibold ${passed ? 'text-green-700' : 'text-red-700'}`}>
            {passed
              ? 'Congratulations! You have qualified for automatic shortlisting.'
              : 'You did not reach the required passing percentage.'}
          </p>

          <button
            onClick={onBack}
            className="mt-8 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            Back to My Applications
          </button>
        </div>
      </div>
    )
  }

  if (!started) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow">
          <button
            onClick={onBack}
            className="mb-6 text-sm font-semibold text-indigo-600"
          >
            ← Back to Applications
          </button>

          <h1 className="text-3xl font-bold text-slate-900">
            Aptitude Assessment
          </h1>

          <p className="mt-3 text-slate-600">
            You are about to start your assigned aptitude test.
          </p>

          <div className="mt-6 rounded-xl bg-indigo-50 p-5 text-sm text-slate-700">
            <p>• Questions are personalized for your profile.</p>
            <p className="mt-2">• Select one answer for each question.</p>
            <p className="mt-2">• Your test timer starts when you begin.</p>
            <p className="mt-2">• The passing percentage is 75%.</p>
          </div>

          {error && (
            <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            onClick={startOrResumeTest}
            disabled={loading}
            className="mt-7 w-full rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Starting...' : 'Start Test'}
          </button>
        </div>
      </div>
    )
  }

  if (!currentQuestion) return null

  const options = [
    ['A', currentQuestion.optionA],
    ['B', currentQuestion.optionB],
    ['C', currentQuestion.optionC],
    ['D', currentQuestion.optionD]
  ]

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Aptitude Test
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Question {currentIndex + 1} of {questions.length}
            </p>
          </div>

          <div className={`rounded-lg px-4 py-2 font-bold ${
            timeLeft <= 60
              ? 'bg-red-100 text-red-700'
              : 'bg-indigo-100 text-indigo-700'
          }`}>
            Time Left: {formatTime(timeLeft || 0)}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {currentQuestion.category || 'General Aptitude'}
            </span>

            <span className="text-sm text-slate-500">
              {currentQuestion.marks} marks
            </span>
          </div>

          <h2 className="text-xl font-semibold leading-relaxed text-slate-900">
            {currentQuestion.questionText}
          </h2>

          <div className="mt-7 space-y-3">
            {options.map(([letter, text]) => (
              <button
                key={letter}
                disabled={!text}
                onClick={() =>
                  selectAnswer(currentQuestion.questionId, letter)
                }
                className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition ${
                  answers[currentQuestion.questionId] === letter
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-700">
                  {letter}
                </span>

                <span className="pt-1 text-sm text-slate-800">
                  {text}
                </span>
              </button>
            ))}
          </div>

          {error && (
            <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setCurrentIndex(index => Math.max(0, index - 1))}
              disabled={currentIndex === 0}
              className="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 disabled:opacity-40"
            >
              Previous
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                onClick={() =>
                  setCurrentIndex(index =>
                    Math.min(questions.length - 1, index + 1)
                  )
                }
                className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
              >
                Next Question
              </button>
            ) : (
              <button
                onClick={submitTest}
                disabled={submitting}
                className="rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Test'}
              </button>
            )}
          </div>

          <div className="mt-7 border-t border-slate-100 pt-5">
            <p className="mb-3 text-sm font-semibold text-slate-700">
              Question Navigation
            </p>

            <div className="flex flex-wrap gap-2">
              {questions.map((question, index) => (
                <button
                  key={question.questionId}
                  onClick={() => setCurrentIndex(index)}
                  className={`h-9 w-9 rounded-lg text-sm font-semibold ${
                    index === currentIndex
                      ? 'bg-indigo-600 text-white'
                      : answers[question.questionId]
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentAptitudeTest
