
import { useEffect, useState } from "react";
import {
  getCompanyJobs,
  getAptitudeTestByJob,
  createAptitudeTest,
  updateAptitudeTest,
  publishAptitudeTest,
} from "./services/api";

const initialForm = {
  testTitle: "",
  instructions: "",
  difficultyLevel: "Medium",
  durationMinutes: 30,
  totalQuestions: 10,
  totalMarks: 10,
  scheduledStart: "",
  scheduledEnd: "",
};

// Spring Boot LocalDateTime values are kept as local date/time strings.
// Do not use new Date(value).toISOString() for these values.
function toDateTimeLocal(value) {
  if (!value) return "";

  return String(value).slice(0, 16);
}

function unwrapResponse(response) {
  return response?.data ?? response?.test ?? response;
}

function RecruiterAptitudeTests({ company, onBack }) {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [test, setTest] = useState(null);

  const [loading, setLoading] = useState(true);
  const [testLoading, setTestLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState(initialForm);

  function getList(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.jobs)) return data.jobs;
    return [];
  }

  function getJobId(job) {
    return job.jobId ?? job.id;
  }

  const selectedJob = jobs.find(
    (job) => String(getJobId(job)) === String(selectedJobId)
  );

  // Load jobs belonging to the recruiter.
  useEffect(() => {
    let active = true;

    async function loadJobs() {
      try {
        setLoading(true);
        setError("");

        if (!company?.companyId) {
          throw new Error("Company information is unavailable.");
        }

        const response = await getCompanyJobs(company.companyId);

        if (!active) return;

        const companyJobs = getList(response);

        setJobs(companyJobs);

        if (companyJobs.length > 0) {
          setSelectedJobId(String(getJobId(companyJobs[0])));
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load company jobs.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadJobs();

    return () => {
      active = false;
    };
  }, [company?.companyId]);

  // Load the aptitude test for the selected job.
  useEffect(() => {
    let active = true;

    async function loadTest() {
      if (!selectedJobId) {
        setTest(null);
        setForm(initialForm);
        return;
      }

      try {
        setTestLoading(true);
        setError("");
        setMessage("");

        const response = await getAptitudeTestByJob(selectedJobId);

        if (!active) return;

        const testData = unwrapResponse(response);

        if (
          testData &&
          !Array.isArray(testData) &&
          (testData.testId || testData.id)
        ) {
          setTest(testData);

          setForm({
            testTitle: testData.testTitle || "",
            instructions: testData.instructions || "",
            difficultyLevel: testData.difficultyLevel || "Medium",
            durationMinutes: testData.durationMinutes ?? 30,
            totalQuestions: testData.totalQuestions ?? 10,
            totalMarks: testData.totalMarks ?? 10,
            scheduledStart: toDateTimeLocal(
              testData.scheduledStart
            ),
            scheduledEnd: toDateTimeLocal(
              testData.scheduledEnd
            ),
          });
        } else {
          setTest(null);
          setForm(initialForm);
        }
      } catch (err) {
        if (active) {
          setTest(null);
          setForm(initialForm);

          setError(
            err.message ||
              "Unable to check the existing aptitude test."
          );
        }
      } finally {
        if (active) setTestLoading(false);
      }
    }

    loadTest();

    return () => {
      active = false;
    };
  }, [selectedJobId]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function validateForm() {
    if (!selectedJobId) {
      return "Please select a job.";
    }

    if (!form.testTitle.trim()) {
      return "Please enter a test title.";
    }

    if (
      !Number.isFinite(Number(form.durationMinutes)) ||
      Number(form.durationMinutes) <= 0 ||
      !Number.isFinite(Number(form.totalQuestions)) ||
      Number(form.totalQuestions) <= 0 ||
      !Number.isFinite(Number(form.totalMarks)) ||
      Number(form.totalMarks) <= 0
    ) {
      return "Duration, question count, and total marks must be positive numbers.";
    }

    if (Number(form.totalMarks) < Number(form.totalQuestions)) {
      return "Total marks cannot be less than the number of questions.";
    }

    if (
      form.scheduledStart &&
      form.scheduledEnd &&
      form.scheduledEnd <= form.scheduledStart
    ) {
      return "The test end time must be after the start time.";
    }

    return "";
  }

  // Save a new test or update an existing draft.
  async function handleSave() {
    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    // IMPORTANT:
    // datetime-local already provides the local date/time string.
    // Send it directly to Spring Boot LocalDateTime.
    // Do not convert it using Date or toISOString().
    const payload = {
      jobId: Number(selectedJobId),
      testTitle: form.testTitle.trim(),
      instructions: form.instructions.trim(),
      difficultyLevel: form.difficultyLevel,
      durationMinutes: Number(form.durationMinutes),
      totalQuestions: Number(form.totalQuestions),
      totalMarks: Number(form.totalMarks),
      scheduledStart: form.scheduledStart
        ? `${form.scheduledStart}:00`
        : null,
      scheduledEnd: form.scheduledEnd
        ? `${form.scheduledEnd}:00`
        : null,
    };

    try {
      setSaving(true);
      setError("");
      setMessage("");

      let response;

      if (test?.testId || test?.id) {
        const testId = test.testId ?? test.id;

        response = await updateAptitudeTest(testId, payload);
      } else {
        response = await createAptitudeTest(payload);
      }

      const savedTest = unwrapResponse(response);

      if (savedTest && (savedTest.testId || savedTest.id)) {
        setTest(savedTest);

        setForm((previous) => ({
          ...previous,
          scheduledStart: toDateTimeLocal(
            savedTest.scheduledStart
          ) || previous.scheduledStart,
          scheduledEnd: toDateTimeLocal(
            savedTest.scheduledEnd
          ) || previous.scheduledEnd,
        }));
      } else {
        // Reload the saved test to obtain its generated ID.
        const refreshed = await getAptitudeTestByJob(selectedJobId);
        const refreshedTest = unwrapResponse(refreshed);

        if (refreshedTest?.testId || refreshedTest?.id) {
          setTest(refreshedTest);
        }
      }

      setMessage("Aptitude test saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save aptitude test.");
    } finally {
      setSaving(false);
    }
  }

  // Publish the saved aptitude test.
  async function handlePublish() {
    const testId = test?.testId ?? test?.id;

    if (!testId) {
      setError("Please save the aptitude test before publishing.");
      return;
    }

    if (!window.confirm(
      "Publish this aptitude test? Existing applicants will be assigned the test, and personalized AI questions will be generated."
    )) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await publishAptitudeTest(testId);
      const updatedTest = unwrapResponse(response);

      if (updatedTest && (updatedTest.testId || updatedTest.id)) {
        setTest(updatedTest);
      } else {
        setTest((previous) => ({
          ...previous,
          testStatus: "Published",
        }));
      }

      setMessage(
        "Aptitude test published. Assignment and personalized question generation have been triggered."
      );
    } catch (err) {
      setError(err.message || "Unable to publish aptitude test.");
    } finally {
      setSaving(false);
    }
  }

  const isPublished =
    String(test?.testStatus || "").toLowerCase() === "published";

  return (
    <div className="min-h-screen bg-slate-50 px-5 py-8 text-slate-800 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold tracking-widest text-indigo-600">
              RECRUITER PORTAL
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
              Aptitude Test Management
            </h1>

            <p className="mt-2 text-slate-500">
              Create and publish AI-personalized aptitude assessments.
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* Job selection */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Select Job
          </label>

          {loading ? (
            <p className="text-sm text-slate-500">
              Loading your jobs...
            </p>
          ) : jobs.length === 0 ? (
            <p className="text-sm text-amber-700">
              You have not posted any jobs yet.
            </p>
          ) : (
            <select
              value={selectedJobId}
              onChange={(event) => setSelectedJobId(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            >
              {jobs.map((job) => (
                <option key={getJobId(job)} value={getJobId(job)}>
                  {job.title || "Untitled Job"} (ID: {getJobId(job)})
                </option>
              ))}
            </select>
          )}

          {selectedJob && (
            <p className="mt-3 text-xs text-slate-500">
              Managing assessment for:{" "}
              <strong>{selectedJob.title}</strong>
            </p>
          )}
        </section>

        {/* Error message */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Success message */}
        {message && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {testLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
            Checking for an existing aptitude test...
          </div>
        ) : jobs.length > 0 && selectedJobId ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

            {/* Test heading */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {test ? "Edit Aptitude Test" : "Create Aptitude Test"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Configure the assessment details for applicants.
                </p>
              </div>

              {test && (
                <span
                  className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    isPublished
                      ? "bg-green-50 text-green-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {test.testStatus || "Draft"}
                </span>
              )}
            </div>

            {/* Published notice */}
            {isPublished && (
              <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                This test is published. Editing and publishing it again are disabled.
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">

              {/* Test title */}
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Test Title *
                </label>

                <input
                  name="testTitle"
                  value={form.testTitle}
                  onChange={handleChange}
                  disabled={isPublished}
                  placeholder="Example: Java Developer Aptitude Assessment"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                />
              </div>

              {/* Instructions */}
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Instructions
                </label>

                <textarea
                  name="instructions"
                  value={form.instructions}
                  onChange={handleChange}
                  disabled={isPublished}
                  rows="4"
                  placeholder="Enter instructions for students..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                />
              </div>

              {/* Difficulty */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Difficulty Level
                </label>

                <select
                  name="difficultyLevel"
                  value={form.difficultyLevel}
                  onChange={handleChange}
                  disabled={isPublished}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-indigo-400 disabled:bg-slate-100"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              {/* Duration */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Duration (minutes) *
                </label>

                <input
                  type="number"
                  name="durationMinutes"
                  min="1"
                  value={form.durationMinutes}
                  onChange={handleChange}
                  disabled={isPublished}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 disabled:bg-slate-100"
                />
              </div>

              {/* Number of questions */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Number of Questions *
                </label>

                <input
                  type="number"
                  name="totalQuestions"
                  min="1"
                  value={form.totalQuestions}
                  onChange={handleChange}
                  disabled={isPublished}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 disabled:bg-slate-100"
                />
              </div>

              {/* Total marks */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Total Marks *
                </label>

                <input
                  type="number"
                  name="totalMarks"
                  min="1"
                  value={form.totalMarks}
                  onChange={handleChange}
                  disabled={isPublished}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 disabled:bg-slate-100"
                />
              </div>

              {/* Scheduled start */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Scheduled Start
                </label>

                <input
                  type="datetime-local"
                  name="scheduledStart"
                  value={form.scheduledStart}
                  onChange={handleChange}
                  disabled={isPublished}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 disabled:bg-slate-100"
                />
              </div>

              {/* Scheduled end */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Scheduled End
                </label>

                <input
                  type="datetime-local"
                  name="scheduledEnd"
                  value={form.scheduledEnd}
                  onChange={handleChange}
                  disabled={isPublished}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 disabled:bg-slate-100"
                />
              </div>

            </div>

            {/* AI information */}
            <div className="mt-8 rounded-xl border border-indigo-100 bg-indigo-50 p-5">
              <h3 className="font-bold text-indigo-900">
                AI-Personalized Questions
              </h3>

              <p className="mt-2 text-sm leading-6 text-indigo-800">
                After publishing, CareerBridge will assign this test to applicants.
                Groq AI will generate an individual question set based on each
                student's profile, skills, and the selected job requirements.
              </p>

              <p className="mt-2 text-xs text-indigo-700">
                Recruiters do not need to enter questions manually.
              </p>
            </div>

            {/* Action buttons */}
            {!isPublished && (
              <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || testLoading || !selectedJobId}
                  className="rounded-xl border border-indigo-200 bg-white px-6 py-3 font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Please wait..."
                    : test
                    ? "Update Draft"
                    : "Save as Draft"}
                </button>

                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={saving || !test || isPublished}
                  className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Please wait..." : "Publish Test"}
                </button>

              </div>
            )}

          </section>
        ) : null}

        <footer className="py-8 text-center text-sm text-slate-400">
          CareerBridge Recruiter Portal
        </footer>

      </div>
    </div>
  );
}

export default RecruiterAptitudeTests;
