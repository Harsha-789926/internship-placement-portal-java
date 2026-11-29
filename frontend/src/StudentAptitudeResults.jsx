export default function StudentAptitudeResults({ results = [], onBack }) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={onBack}
          className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100">
          ← Back to Student Dashboard
        </button>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Aptitude Test Results</h1>
              <p className="mt-1 text-sm text-slate-500">Review all your completed placement assessments.</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">{results.length} completed</span>
          </div>
          {results.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No completed aptitude tests found.</p>
          ) : (
            <div className="mt-6 space-y-3">
              {results.map((result) => {
                const passed = String(result.resultStatus || "").toLowerCase() === "passed";
                const percentage = Math.min(100, Math.max(0, Number(result.percentage || 0)));
                return (
                  <article key={result.assignmentId} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h2 className="font-bold text-slate-800">{result.testTitle || "Aptitude Test"}</h2>
                        <p className="mt-1 text-sm text-slate-500">
                          Marks: {result.marksObtained ?? 0} / {result.totalMarks ?? 0}
                          {result.correctAnswers !== undefined ? ` · ${result.correctAnswers} correct answers` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-extrabold text-slate-800">{percentage.toFixed(2)}%</span>
                        <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${passed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{result.resultStatus || "Evaluated"}</span>
                      </div>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${passed ? "bg-emerald-500" : "bg-indigo-500"}`} style={{ width: `${percentage}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
