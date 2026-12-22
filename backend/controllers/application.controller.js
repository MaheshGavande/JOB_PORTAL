import Application from "../models/application.model.js";
import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import mongoose from "mongoose";

//apply for a job
export const applyJob = async (req, res) => {
    try {
        const jobId = req.params.id;
        const userId = req.user.id;

        if (!jobId) {
            return res.status(400).json({ success: false, message: "Job ID is required" });
        }
        //check job exists
        const job = await Job.findOne({ _id: jobId, status: "active" });
        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found or no longer active",
            });
        }

        // Check if user's profile is complete
        const user = await User.findById(userId);
        if (!user || !user.phone || !user.resume) {
            return res.status(400).json({
                success: false,
                message: "Please complete your profile (add phone number and resume) in your profile page before applying."
            });
        }
        //check if user already applied
        const existingApplication = await Application.findOne({ job: jobId, user: userId });
        if (existingApplication) {
            return res.status(400).json({ success: false, message: "You have already applied for this job" });
        }
        const newapplication = new Application({
            job: jobId,
            user: userId,
        });
        await newapplication.save();
        return res.status(201).json({ success: true, message: "Application submitted successfully" });

    } catch (error) {
        console.error("Error applying for job:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

//get all applicants for a job (only for admin)
export const getApplicants = async (req, res) => {
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }
        const applications = await Application.find({ job: jobId }).populate({
            path: "user",
            select: "name email phone role resume"
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            jobName: job.roleName,
            applicants: applications
                .filter(app => app.user) // filter out deleted users
                .map(app => ({
                    applicationId: app._id,
                    ...app.user._doc,
                    appliedDate: app.createdAt,
                    status: app.status,
                    resume: app.user.resume || ""
                })),
        });
    } catch (error) {
        console.error("Error fetching applicants:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
}

//get all jobs applied by a user
export const getUserApplications = async (req, res) => {
    try {
        const userId = req.user.id;
        const applications = await Application.find({ user: userId }).populate("job").sort({ createdAt: -1 });

        // Filter out applications where the job has been deleted
        const validApplications = applications.filter(app => app.job !== null);

        return res.status(200).json({ success: true, applications: validApplications });
    } catch (error) {
        console.error("Error fetching user applications:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
}

// Cancel a user's pending application
export const cancelApplication = async (req, res) => {
    try {
        const applicationId = req.params.applicationId;
        const userId = req.user.id;

        if (!applicationId) {
            return res.status(400).json({ success: false, message: "Application ID is required" });
        }

        const application = await Application.findOne({
            _id: applicationId,
            user: userId,
        }).populate("job");

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found",
            });
        }

        if (application.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Cannot cancel an application with status "${application.status}"`,
            });
        }

        await Application.deleteOne({ _id: applicationId, user: userId });

        return res.status(200).json({
            success: true,
            message: "Application cancelled successfully",
            jobId: application.job?._id || application.job,
        });
    } catch (error) {
        console.error("Error cancelling application:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

// Accept or reject a pending application (admin only)
export const updateApplicationStatus = async (req, res) => {
    try {
        const { applicationId } = req.params;
        const { status } = req.body;

        if (!mongoose.isValidObjectId(applicationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID",
            });
        }

        if (!["accepted", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be accepted or rejected",
            });
        }

        const application = await Application.findOneAndUpdate(
            { _id: applicationId, status: "pending" },
            { $set: { status } },
            { new: true, runValidators: true },
        );

        if (!application) {
            const exists = await Application.exists({ _id: applicationId });
            return res.status(exists ? 409 : 404).json({
                success: false,
                message: exists
                    ? "This application has already been reviewed"
                    : "Application not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: `Application ${status} successfully`,
            application,
        });
    } catch (error) {
        console.error("Error updating application status:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};
