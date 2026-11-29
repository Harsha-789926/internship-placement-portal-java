
import { useEffect, useState } from "react";

import {
  getCompanyJobs,
  getRecruiterAssessmentResults,
  getApplicationsByJob,
} from "./services/api";

export default function RecruiterAssessmentResults({ company, onBack }) {
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState("");
  const [results, setResults] = useState([]);

  const [loading, setLoading] = useState(false);
  const [jobsLoading, setJobsLoading] = useState(true);

  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      try {
        const data = await getCompanyJobs(company.companyId);

        if (active) {
          setJobs(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load jobs.");
        }
      } finally {
        if (active) {
          setJobsLoading(false);
        }
      }
    }

    loadJobs();

    return () => {
      active = false;
    };
  }, [company.companyId]);

  async function loadResults() {
    if (!jobId) {
      setError("Please select a job.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSearched(false);

      const [assessmentData, applicationData] = await Promise.all([
        getRecruiterAssessmentResults(company.companyId, jobId),
        getApplicationsByJob(jobId),
      ]);

      const assessmentResults = Array.isArray(assessmentData)
        ? assessmentData
        : [];

      const applications = Array.isArray(applicationData)
        ? applicationData
        : [];

      // Match every assessment with its job application.
      const mergedResults = assessmentResults.map((item) => {
        const application = applications.find(
          (app) => app.applicationId === item.applicationId
        );

        return {
          ...item,
          applicationStatus: application?.status || "Applied",
        };
      });

      setResults(mergedResults);
      setSearched(true);
    } catch (err) {
      setResults([]);
      setError(err.message || "Unable to load assessment results.");
    } finally {
      setLoading(false);
    }
  }

  const submitted = results.filter(
    (item) => item.assignmentStatus === "Submitted"
  ).length;

  const average = submitted
    ? (
        results
          .filter((item) => item.assignmentStatus === "Submitted")
          .reduce(
            (sum, item) => sum + Number(item.percentage || 0),
            0
          ) / submitted
      ).toFixed(2)
    : "0.00";

  const shortlisted = results.filter(
    (item) =>
      item.assignmentStatus === "Submitted" &&
      Number(item.percentage) >= 70
  ).length;

  const rejected = results.filter(
    (item) =>
      item.assignmentStatus === "Submitted" &&
      Number(item.percentage) < 70
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">

        <button
          type="button"
          onClick={onBack}
          className="mb-6 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">
            Recruiter Portal
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Assessment Results
          </h1>

          <p className="mt-2 text-slate-600">
            View candidate aptitude scores and automatic application decisions.
          </p>
        </div>

        {/* Job Selection */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <label
            htmlFor="assessment-job"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Select Job
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">

            <select
              id="assessment-job"
              value={jobId}
              onChange={(event) => {
                setJobId(event.target.value);
                setResults([]);
                setSearched(false);
                setError("");
              }}
              disabled={jobsLoading}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">
                {jobsLoading ? "Loading jobs..." : "Choose a job"}
              </option>

              {jobs.map((job) => (
                <option key={job.jobId} value={job.jobId}>
                  {job.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={loadResults}
              disabled={loading || jobsLoading || !jobId}
              className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Loading..." : "View Results"}
            </button>

          </div>

          {error && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

        </div>

        {searched && (
          <>

            {/* Summary Cards */}
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Assigned Candidates
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {results.length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Submitted Assessments
                </p>

                <p className="mt-2 text-3xl font-bold text-indigo-600">
                  {submitted}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Automatically Shortlisted
                </p>

                <p className="mt-2 text-3xl font-bold text-emerald-600">
                  {shortlisted}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Automatically Rejected
                </p>

                <p className="mt-2 text-3xl font-bold text-red-600">
                  {rejected}
                </p>
              </div>

            </div>

            {/* Average Score */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-500">
                Average Submitted Score
              </p>

              <p className="mt-2 text-3xl font-bold text-indigo-600">
                {average}%
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Minimum passing percentage: 70%
              </p>
            </div>

            {/* Candidate Table */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

              <div className="border-b border-slate-200 p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Candidate Performance
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Candidate decisions are made automatically from submitted aptitude test scores.
                </p>
              </div>

              {results.length === 0 ? (

                <div className="p-10 text-center">
                  <p className="font-semibold text-slate-700">
                    No assessment assignments found.
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Candidates will appear here when they receive an assessment.
                  </p>
                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[1100px] text-left text-sm">

                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-5 py-4 font-semibold">
                          Candidate
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Email
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Assessment
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Attempted
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Correct
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Marks
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Percentage
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Test Result
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Application Status
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {results.map((item) => {

                        const isSubmitted =
                          item.assignmentStatus === "Submitted";

                        const percentage = Number(item.percentage || 0);

                        const passed =
                          isSubmitted && percentage >= 70;

                        return (

                          <tr key={item.assignmentId}>

                            <td className="px-5 py-4 font-semibold text-slate-800">
                              {item.studentName || "N/A"}
                            </td>

                            <td className="px-5 py-4 text-slate-600">
                              {item.studentEmail || "N/A"}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  isSubmitted
                                    ? "bg-emerald-100 text-emerald-700"
                                    : item.assignmentStatus === "In Progress"
                                    ? "bg-amber-100 text-amber-700"
                                    : item.assignmentStatus === "Deadline Crossed"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {item.assignmentStatus}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-slate-700">
                              {item.attemptedQuestions ?? 0}/
                              {item.totalQuestions ?? 0}
                            </td>

                            <td className="px-5 py-4 text-slate-700">
                              {item.correctAnswers ?? 0}
                            </td>

                            <td className="px-5 py-4 text-slate-700">
                              {item.marksObtained ?? 0}/
                              {item.totalMarks ?? 0}
                            </td>

                            <td className="px-5 py-4 font-bold text-indigo-700">
                              {isSubmitted
                                ? `${percentage.toFixed(2)}%`
                                : "Not evaluated"}
                            </td>

                            {/* Automatic Test Result */}
                            <td className="px-5 py-4">

                              {isSubmitted ? (

                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    passed
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {passed ? "Passed" : "Failed"}
                                </span>

                              ) : (

                                <span className="text-slate-400">
                                  Pending
                                </span>

                              )}

                            </td>

                            {/* Automatic Application Decision */}
                            <td className="px-5 py-4">

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  item.applicationStatus === "Shortlisted"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : item.applicationStatus === "Rejected"
                                    ? "bg-red-100 text-red-700"
                                    : item.applicationStatus === "Selected"
                                    ? "bg-indigo-100 text-indigo-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {item.applicationStatus}
                              </span>

                            </td>

                          </tr>

                        );

                      })}

                    </tbody>

                  </table>

                </div>

              )}

            </div>

          </>
        )}

      </div>
    </div>
  );
}
