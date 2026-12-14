import { useMemo, useState } from "react";

const API = "http://https://careerbridge-backend-f2ea.onrender.com/api";
const getJobId = (job) => job.jobId ?? job.id;
const getList = (data) => Array.isArray(data) ? data : (data?.content || data?.data || []);

export default function BulkInterviewTools({ company, jobs = [], onChanged }) {
  const [selectedJobs, setSelectedJobs] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedApplications, setSelectedApplications] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [roundName, setRoundName] = useState("Technical Round");
  const [startDate, setStartDate] = useState("");
  const [workingStartTime, setWorkingStartTime] = useState("09:00");
  const [workingEndTime, setWorkingEndTime] = useState("17:00");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [breakMinutes, setBreakMinutes] = useState(15);
  const [interviewMode, setInterviewMode] = useState("Offline");
  const [meetingLink, setMeetingLink] = useState("");
  const [location, setLocation] = useState("");
  const [instructions, setInstructions] = useState("");
  const [excelFile, setExcelFile] = useState(null);
  const [excelPreview, setExcelPreview] = useState(null);
  const [excelBusy, setExcelBusy] = useState(false);

  const selectedStudentRows = useMemo(
    () => students.filter((s) => selectedApplications.includes(Number(s.applicationId))),
    [students, selectedApplications]
  );

  const toggleJob = (id) => {
    setSelectedJobs((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
    setStudents([]); setSelectedApplications([]); setPreview(false);
  };

  const loadShortlisted = async () => {
    if (!company?.companyId || !selectedJobs.length) return;
    setLoadingStudents(true); setError(""); setMessage("");
    try {
      const params = new URLSearchParams({ recruiterCompanyId: company.companyId });
      selectedJobs.forEach((id) => params.append("jobIds", id));
      const response = await fetch(`${API}/interviews/shortlisted?${params.toString()}`);
      const data = await response.json().catch(() => []);
      if (!response.ok) throw new Error(data?.error || "Could not load eligible students.");
      const rows = getList(data);
      setStudents(rows);
      setSelectedApplications(rows.map((r) => Number(r.applicationId)));
      setPreview(false);
      if (!rows.length) setMessage("No eligible shortlisted students were found for these jobs.");
    } catch (e) { setError(e.message); }
    finally { setLoadingStudents(false); }
  };

  const getPreviewSlots = () => {
    if (!startDate || !selectedStudentRows.length) return [];
    const [sh, sm] = workingStartTime.split(":").map(Number);
    const [eh, em] = workingEndTime.split(":").map(Number);
    const dayStart = sh * 60 + sm, dayEnd = eh * 60 + em;
    const duration = Number(durationMinutes), gap = Number(breakMinutes);
    if (duration <= 0 || dayEnd <= dayStart) return [];
    let cursor = new Date(`${startDate}T00:00:00`);
    let minute = dayStart;
    const slots = [];
    for (const student of selectedStudentRows) {
      if (minute + duration > dayEnd) {
        do { cursor.setDate(cursor.getDate() + 1); } while ([0, 6].includes(cursor.getDay()));
        minute = dayStart;
      }
      while ([0, 6].includes(cursor.getDay())) cursor.setDate(cursor.getDate() + 1);
      const start = new Date(cursor); start.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
      const end = new Date(start.getTime() + duration * 60000);
      slots.push({ ...student, start, end });
      minute += duration + gap;
    }
    return slots;
  };
  const previewSlots = getPreviewSlots();

  const scheduleBulk = async () => {
    if (!company?.companyId) return setError("Company ID is missing.");
    if (!selectedApplications.length) return setError("Select at least one student.");
    if (!startDate) return setError("Choose a start date.");
    if (interviewMode === "Online" && !meetingLink.trim()) return setError("Enter the meeting link.");
    if (interviewMode === "Offline" && !location.trim()) return setError("Enter the interview venue.");
    if (!window.confirm(`Schedule ${selectedApplications.length} interviews? The backend will allocate the final slots.`)) return;
    setScheduling(true); setError(""); setMessage("");
    try {
      const response = await fetch(`${API}/interviews/bulk-schedule`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recruiterCompanyId: Number(company.companyId), applicationIds: selectedApplications,
          roundName, startDate, workingStartTime: `${workingStartTime}:00`, workingEndTime: `${workingEndTime}:00`,
          durationMinutes: Number(durationMinutes), breakMinutes: Number(breakMinutes), interviewMode,
          meetingLink: meetingLink || null, location: location || null, instructions: instructions || null
        })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Bulk scheduling failed.");
      setMessage(`Successfully scheduled ${Array.isArray(data) ? data.length : selectedApplications.length} interviews. Students have been notified.`);
      setSelectedApplications([]); setStudents([]); setSelectedJobs([]); setPreview(false);
      await onChanged?.();
    } catch (e) { setError(e.message); }
    finally { setScheduling(false); }
  };

  const downloadTemplate = async () => {
    try {
      const response = await fetch(`${API}/interviews/bulk-results/template`);
      if (!response.ok) throw new Error("Template download endpoint is not available. Apply the backend update included in this package.");
      const blob = await response.blob(); const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "CareerBridge_Interview_Results_Template.xlsx"; a.click(); URL.revokeObjectURL(url);
    } catch (e) { setError(e.message); }
  };

  const previewExcel = async () => {
    if (!excelFile) return setError("Choose an .xlsx file first.");
    setExcelBusy(true); setError(""); setMessage(""); setExcelPreview(null);
    try {
      const form = new FormData(); form.append("file", excelFile);
      const response = await fetch(`${API}/interviews/bulk-results/preview`, { method: "POST", body: form });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Excel validation failed.");
      setExcelPreview(data);
    } catch (e) { setError(e.message); }
    finally { setExcelBusy(false); }
  };

  const confirmExcel = async () => {
    if (!excelPreview?.rows?.length) return;
    if (!window.confirm(`Publish ${excelPreview.rows.length} interview results? This action updates applications and notifies students.`)) return;
    setExcelBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`${API}/interviews/bulk-results/confirm`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recruiterCompanyId: Number(company.companyId), results: excelPreview.rows })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Could not publish results.");
      setMessage(`Successfully published ${data?.updated ?? excelPreview.rows.length} results.`);
      setExcelPreview(null); setExcelFile(null); await onChanged?.();
    } catch (e) { setError(e.message); }
    finally { setExcelBusy(false); }
  };

  return <div className="mt-6 space-y-6">
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
      <h3 className="text-lg font-bold text-slate-900">Bulk Interview Scheduling</h3>
      <p className="mt-1 text-sm text-slate-600">Select jobs, load eligible students, review the estimated slot sequence, and schedule in one operation.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {jobs.map((job) => { const id = Number(getJobId(job)); return <label key={id} className="flex items-center gap-2 rounded-lg border bg-white p-3 text-sm"><input type="checkbox" checked={selectedJobs.includes(id)} onChange={() => toggleJob(id)} />{job.title || job.jobTitle || `Job #${id}`}</label>; })}
      </div>
      <button type="button" onClick={loadShortlisted} disabled={!selectedJobs.length || loadingStudents} className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{loadingStudents ? "Loading..." : "Load Shortlisted Students"}</button>
      {students.length > 0 && <div className="mt-4 rounded-lg border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">Eligible students ({students.length})</h4><div className="flex gap-2 text-sm"><button type="button" onClick={() => setSelectedApplications(students.map(s => Number(s.applicationId)))} className="text-indigo-700">Select all</button><button type="button" onClick={() => setSelectedApplications([])} className="text-indigo-700">Clear</button></div></div>
        <div className="mt-3 max-h-48 space-y-2 overflow-auto">{students.map((s) => <label key={s.applicationId} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selectedApplications.includes(Number(s.applicationId))} onChange={() => setSelectedApplications(old => old.includes(Number(s.applicationId)) ? old.filter(x => x !== Number(s.applicationId)) : [...old, Number(s.applicationId)])} /><span>{s.studentName || s.name || `Student ${s.studentId}`} · {s.jobTitle || `Job ${s.jobId}`} · Application #{s.applicationId}</span></label>)}</div>
      </div>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm">Round name<input value={roundName} onChange={e => setRoundName(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm">Start date<input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm">Working day starts<input type="time" value={workingStartTime} onChange={e => setWorkingStartTime(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm">Working day ends<input type="time" value={workingEndTime} onChange={e => setWorkingEndTime(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm">Interview duration (minutes)<input type="number" min="5" max="480" value={durationMinutes} onChange={e => setDurationMinutes(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm">Break between interviews (minutes)<input type="number" min="0" max="240" value={breakMinutes} onChange={e => setBreakMinutes(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm">Mode<select value={interviewMode} onChange={e => setInterviewMode(e.target.value)} className="mt-1 w-full rounded-lg border p-2"><option>Offline</option><option>Online</option></select></label>
        {interviewMode === "Online" ? <label className="text-sm sm:col-span-2">Meeting link<input value={meetingLink} onChange={e => setMeetingLink(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label> : <label className="text-sm sm:col-span-2">Venue<input value={location} onChange={e => setLocation(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>}
        <label className="text-sm sm:col-span-2 lg:col-span-3">Instructions<textarea value={instructions} onChange={e => setInstructions(e.target.value)} rows="2" className="mt-1 w-full rounded-lg border p-2" /></label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => { setError(""); setPreview(true); }} disabled={!selectedApplications.length || !startDate} className="rounded-lg border border-indigo-300 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 disabled:opacity-50">Preview allocation</button><button type="button" onClick={scheduleBulk} disabled={scheduling || !selectedApplications.length} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{scheduling ? "Scheduling..." : "Confirm & Schedule"}</button></div>
      {preview && <div className="mt-4 rounded-lg border bg-white p-4"><h4 className="font-semibold">Estimated allocation preview ({previewSlots.length})</h4><p className="mb-2 text-xs text-amber-700">This is an estimate. The backend makes the final allocation and checks existing schedule conflicts; individual slot editing is not supported by the current backend.</p><div className="max-h-56 overflow-auto text-sm">{previewSlots.map((s) => <div key={s.applicationId} className="border-t py-2">Application #{s.applicationId} · Student #{s.studentId} · {s.start.toLocaleString("en-IN")} – {s.end.toLocaleTimeString("en-IN", {hour:"2-digit",minute:"2-digit"})}</div>)}</div></div>}
    </div>
    <div className="rounded-xl border border-slate-200 p-5">
      <h3 className="text-lg font-bold text-slate-900">Bulk Excel Interview Results</h3><p className="mt-1 text-sm text-slate-600">Upload the .xlsx workbook, preview its Interview ID and Result columns, then confirm publication.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" onClick={downloadTemplate} className="rounded-lg border px-4 py-2 text-sm font-semibold">Download Excel Template</button><input type="file" accept=".xlsx" onChange={e => {setExcelFile(e.target.files?.[0] || null);setExcelPreview(null);}} className="max-w-full text-sm"/><button type="button" onClick={previewExcel} disabled={!excelFile || excelBusy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{excelBusy ? "Validating..." : "Upload & Preview"}</button></div>
      {excelPreview && <div className="mt-4 rounded-lg border bg-slate-50 p-4"><h4 className="font-semibold">Preview: {excelPreview.total} result rows</h4><div className="mt-2 max-h-48 overflow-auto text-sm">{excelPreview.rows.map((r) => <div key={r.interviewId} className="border-t py-2">Interview #{r.interviewId}: <strong>{r.result}</strong></div>)}</div><button type="button" onClick={confirmExcel} disabled={excelBusy} className="mt-3 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white">Confirm & Publish Results</button></div>}
    </div>
    {message && <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{message}</p>}
    {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  </div>;
}
