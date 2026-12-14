
import { useEffect, useState } from "react";

const API_URL = "http://https://careerbridge-backend-f2ea.onrender.com/api/career-interests";

function MyCareerInterests({ student }) {
  const studentId = student?.studentId;

  const [interests, setInterests] = useState([]);
  const [interestName, setInterestName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (studentId) {
      loadInterests();
    } else {
      setLoading(false);
      setError("Student information is unavailable. Please log in again.");
    }
  }, [studentId]);

  async function loadInterests() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/student/${studentId}`
      );

      if (!response.ok) {
        throw new Error("Could not load career interests.");
      }

      const data = await response.json();
      setInterests(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = interestName.trim();

    if (!trimmedName) {
      setError("Please enter a career interest.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const isEditing = editingId !== null;

      const url = isEditing
        ? `${API_URL}/${editingId}/student/${studentId}`
        : `${API_URL}/student/${studentId}`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          interestName: trimmedName,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result === "string"
            ? result
            : "Could not save career interest."
        );
      }

      setInterestName("");
      setEditingId(null);
      setMessage(
        isEditing
          ? "Career interest updated successfully."
          : "Career interest added successfully."
      );

      await loadInterests();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(interest) {
    setInterestName(interest.interestName);
    setEditingId(interest.interestId);
    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(interestId) {
    if (!window.confirm("Are you sure you want to delete this interest?")) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/${interestId}/student/${studentId}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Could not delete career interest.");
      }

      if (editingId === interestId) {
        handleCancel();
      }

      setMessage("Career interest deleted successfully.");
      await loadInterests();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleCancel() {
    setInterestName("");
    setEditingId(null);
    setError("");
    setMessage("");
  }

  const suggestions = [
    "Java Developer",
    "Full Stack Developer",
    "Web Developer",
    "Python Developer",
    "Data Analyst",
    "Software Engineer",
    "Cloud Engineer",
    "Cybersecurity Analyst",
  ];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Student Career Profile
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            My Career Interests
          </h1>
          <p className="mt-2 text-slate-600">
            Add the job roles and career paths you are interested in pursuing.
          </p>
        </div>

        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">
            {editingId !== null ? "Update Interest" : "Add a Career Interest"}
          </h2>

          <form onSubmit={handleSubmit} className="mt-5">
            <label
              htmlFor="interestName"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Career role or interest
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="interestName"
                type="text"
                maxLength={150}
                value={interestName}
                onChange={(event) => setInterestName(event.target.value)}
                placeholder="e.g. Java Developer"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Interest"
                    : "Add Interest"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="mt-5">
            <p className="mb-3 text-sm font-medium text-slate-600">
              Suggestions:
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setInterestName(suggestion)}
                  className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm text-indigo-700 hover:bg-indigo-100"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">
              Your Career Interests
            </h2>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
              {interests.length} added
            </span>
          </div>

          {loading ? (
            <p className="py-8 text-center text-slate-500">
              Loading career interests...
            </p>
          ) : interests.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-medium text-slate-700">
                No career interests added yet.
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Add your first career interest using the form above.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {interests.map((interest) => (
                <div
                  key={interest.interestId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-slate-800">
                      {interest.interestName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Career interest
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(interest)}
                      className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(interest.interestId)}
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MyCareerInterests;
