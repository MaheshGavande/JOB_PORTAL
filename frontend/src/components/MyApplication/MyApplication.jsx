import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Briefcase,
  Building2,
  CalendarDays,
  MapPin,
  IndianRupee,
  Clock3,
  ExternalLink,
  Inbox,
  Trash2,
  X,
} from "lucide-react";
import { API_URL } from "../../config/api";
import { normalizeAssetUrl } from "../../utils/assetUrl";
import Toast from "../Common/Toast";

const USER_STORAGE_KEY = "jobportal_user";

const formatDate = (date) => {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusStyles = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

const MyApplication = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const rawUser = localStorage.getItem(USER_STORAGE_KEY);
        const token = rawUser ? JSON.parse(rawUser).token : null;

        if (!token) {
          setLoading(false);
          return;
        }

        const response = await fetch(`${API_URL}/api/application/user`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load applications.");
        }

        setApplications(Array.isArray(data.applications) ? data.applications : []);
      } catch (err) {
        setError(err.message || "Failed to load applications.");
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, []);

  const rawUser = localStorage.getItem(USER_STORAGE_KEY);
  let isLoggedIn = false;
  try {
    isLoggedIn = Boolean(rawUser && JSON.parse(rawUser).token);
  } catch {
    isLoggedIn = false;
  }

  const cancelApplication = async () => {
    if (!cancelTarget) return;

    try {
      setCancellingId(cancelTarget._id);
      const rawUser = localStorage.getItem(USER_STORAGE_KEY);
      const token = rawUser ? JSON.parse(rawUser).token : null;

      const response = await fetch(
        `${API_URL}/api/application/cancel/${cancelTarget._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to cancel application.");
      }

      setApplications((current) =>
        current.filter((application) => application._id !== cancelTarget._id),
      );

      const jobId = String(data.jobId || cancelTarget.job?._id || "");
      if (jobId) {
        try {
          const stored = JSON.parse(
            localStorage.getItem("appliedJobs") || "[]",
          );
          const next = Array.isArray(stored)
            ? stored.filter((id) => String(id) !== jobId)
            : [];
          localStorage.setItem("appliedJobs", JSON.stringify(next));
        } catch {
          localStorage.removeItem("appliedJobs");
        }
      }

      setToast({
        type: "success",
        message: "Application cancelled successfully.",
      });
      setCancelTarget(null);
    } catch (err) {
      setToast({
        type: "error",
        message: err.message || "Failed to cancel application.",
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">
            Career dashboard
          </p>
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
            My Applications
          </h1>
          <p className="mt-2 text-slate-500">
            Track the jobs you have applied for and their current status.
          </p>
        </div>

        {!isLoggedIn ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <Building2 className="mx-auto h-12 w-12 text-slate-300" />
            <h2 className="mt-4 text-xl font-semibold text-slate-900">
              Sign in to view applications
            </h2>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-700"
            >
              Go to login
            </button>
          </div>
        ) : loading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-700">
            {error}
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Inbox className="mx-auto h-14 w-14 text-slate-300" />
            <h2 className="mt-4 text-xl font-semibold text-slate-900">
              No applications yet
            </h2>
            <p className="mt-2 text-slate-500">
              Start exploring jobs and apply to roles that match your skills.
            </p>
            <Link
              to="/jobs"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-700"
            >
              <Briefcase className="h-4 w-4" />
              Browse jobs
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {applications.map((application) => {
              const job = application.job;
              if (!job) return null;

              const status = application.status || "pending";
              const logo = normalizeAssetUrl(job.companyLogo);

              return (
                <article
                  key={application._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        {logo ? (
                          <img
                            src={logo}
                            alt={`${job.companyName} logo`}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Building2 className="h-7 w-7 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold text-slate-900">
                          {job.roleName}
                        </h2>
                        <p className="mt-0.5 text-sm font-medium text-slate-600">
                          {job.companyName}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusStyles[status] || statusStyles.pending}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-500" />
                      <span>{job.location || "Location not specified"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock3 className="h-4 w-4 text-violet-500" />
                      <span>{job.experience || "Experience not specified"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-orange-500" />
                      <span>{job.jobType || "Full time"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <IndianRupee className="h-4 w-4 text-emerald-500" />
                      <span>{job.salary ? `${job.salary} ${job.salaryType || "/month"}` : "Not disclosed"}</span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays className="h-4 w-4" />
                      Applied on {formatDate(application.createdAt)}
                    </div>
                    <div className="flex items-center gap-2">
                      {status === "pending" && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(application)}
                          disabled={cancellingId === application._id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Trash2 className="h-4 w-4" />
                          Cancel
                        </button>
                      )}
                      <Link
                        to={`/jobdetails/${job._id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      >
                        View job
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {cancelTarget && (
        <div
          className="fixed inset-0 z-9998 flex items-center justify-center bg-slate-900/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-application-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="cancel-application-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Cancel application?
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Are you sure you want to cancel your application for{" "}
                  <span className="font-semibold text-slate-700">
                    {cancelTarget.job?.roleName}
                  </span>
                  ? You can apply again later.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close cancellation dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={Boolean(cancellingId)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Keep application
              </button>
              <button
                type="button"
                onClick={cancelApplication}
                disabled={Boolean(cancellingId)}
                className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cancellingId ? "Cancelling..." : "Yes, cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </main>
  );
};

export default MyApplication;