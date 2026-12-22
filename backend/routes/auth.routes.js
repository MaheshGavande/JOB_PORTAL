import express from "express";
import {
    adminForgotPassword,
    adminResetPassword,
    register,
    login,
    verifyEmail,
    forgotPassword,
    resetPassword,
} from "../controllers/auth.controller.js";

const authRouter = express.Router();

authRouter.post("/register", register);
authRouter.post("/verify-email", verifyEmail);
authRouter.post("/login", login);
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/reset-password", resetPassword);
authRouter.post("/admin/forgot-password", adminForgotPassword);
authRouter.post("/admin/reset-password", adminResetPassword);

export default authRouter;