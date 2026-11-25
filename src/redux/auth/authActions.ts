import axios from "axios";
import { createAsyncThunk } from "@reduxjs/toolkit";
import { axiosInstance, baseURL } from "../../components/api";
import { toast } from "react-toastify";
import type {
  BusinessStatusType,
  ResetPasswordDataType,
  SigninDataType,
  SignupDataType,
} from "./authTypes";
import {
  clearUserSession,
  getActiveRole,
  getOrCreateTabId,
  getUserFromStorage,
  saveUserToStorage,
} from "../../utils";

const tabId = getOrCreateTabId();

const extractErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const normalizeUsername = (value: string) =>
  value.trim().replace(/^@/, "").toLowerCase();

const businessStatusMap: Record<number, BusinessStatusType> = {
  0: "Pending",
  1: "Approved",
  2: "Rejected",
};

const normalizeBusinessStatus = (value: unknown): BusinessStatusType | null => {
  if (typeof value === "number") {
    return businessStatusMap[value] ?? null;
  }
  if (typeof value === "string") {
    const match = Object.values(businessStatusMap).find(
      (item) => item.toLowerCase() === value.trim().toLowerCase(),
    );
    return match ?? null;
  }
  return null;
};

export const createHolderAccount = createAsyncThunk(
  "auth/createAccount",
  async (reqBody: SignupDataType, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${baseURL}/${reqBody?.url}`,
        reqBody?.data,
      );

      if (response.data?.statusCode === 200 || response.data?.isSuccess) {
        const data = response.data?.data ?? response.data;
        if (data?.signupVerificationRequired) {
          toast.success("Account created. Enter the code sent to your email.");
        } else {
          toast.success(
            "Account has been created. Login with your credentials.",
          );
        }
        return data;
      } else {
        throw new Error("Failed to create account");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      } else {
        toast.error(error?.response?.data?.message || error?.message);
        return rejectWithValue(error?.message || error?.response?.data?.error);
      }
    }
  },
);

export const verifySignupOtp = createAsyncThunk(
  "auth/verifySignupOtp",
  async (
    reqBody: { challengeId: string; code: string },
    { rejectWithValue },
  ) => {
    try {
      const response = await axios.post(
        `${baseURL}/auth/signup-otp/verify`,
        reqBody,
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success("Email verified. Login with your credentials.");
        return response.data?.data ?? true;
      } else {
        throw new Error(response.data?.message || "Verification failed");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Verification failed");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const resendSignupOtp = createAsyncThunk(
  "auth/resendSignupOtp",
  async (challengeId: string, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${baseURL}/auth/signup-otp/resend`, {
        challengeId,
      });

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success("A new code has been sent to your email.");
        const data = response.data?.data;
        return { expiresAt: data?.expiresAt ?? data?.otpExpiresAt ?? null };
      } else {
        throw new Error(response.data?.message || "Failed to resend code");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Failed to resend code");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const fetchCountries = createAsyncThunk(
  "auth/countries",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${baseURL}/countries`);

      if (response.data?.isSuccess) {
        return response.data?.data;
      } else {
        throw new Error("Failed to fetch countries");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      } else {
        toast.error(error?.response?.data?.error || error?.message);
        return rejectWithValue(error?.message || error?.response?.data?.error);
      }
    }
  },
);

export const userAccountLogin = createAsyncThunk(
  "auth/accountLogin",
  async (reqBody: SigninDataType, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${baseURL}/auth/login`, reqBody.data);

      if (response.data?.isSuccess) {
        toast.success("You are now logged in to your account.");
        const userData = response.data?.data;

        saveUserToStorage(userData, tabId, reqBody.rememberMe);

        return userData;
      } else {
        throw new Error(response.data?.message || "Login failed");
      }
    } catch (error: any) {
      console.log(error);
      const responseBody = error?.response?.data;
      const payload = responseBody?.data ?? responseBody;

      if (
        error?.response?.status === 403 &&
        (payload?.signupVerificationRequired ||
          responseBody?.signupVerificationRequired) &&
        (payload?.challengeId || responseBody?.challengeId)
      ) {
        toast.info("Verify your email to continue.");
        return rejectWithValue({
          signupVerificationRequired: true,
          challengeId: payload?.challengeId ?? responseBody?.challengeId,
          expiresAt: payload?.otpExpiresAt ?? payload?.expiresAt ?? null,
          phoneNumber: payload?.phoneNumber ?? null,
          id: payload?.id ?? null,
        });
      }

      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      } else if (error?.response?.data?.error?.includes("User not found")) {
        toast.error("No account with this email exists on the platform.");
        return rejectWithValue("No account found");
      } else if (
        error?.response?.status === 401 ||
        error?.response?.data?.message === "Invalid username/password."
      ) {
        toast.error("Your password is incorrect.");
        return rejectWithValue("Invalid password");
      } else if (
        error?.response?.data?.message?.includes(
          "Password is required and must contain",
        )
      ) {
        toast.error("The provided password is incorrect.");
        return rejectWithValue("Invalid password");
      } else {
        toast.error(error?.response?.data?.message || error?.message);
        return rejectWithValue(error?.message || error?.response?.data?.error);
      }
    }
  },
);

export const googleLogin = createAsyncThunk(
  "auth/googleLogin",
  async (
    reqBody: { code: string; codeVerifier: string; rememberMe?: boolean },
    { rejectWithValue },
  ) => {
    try {
      const response = await axios.post(`${baseURL}/auth/google/exchange`, {
        code: reqBody.code,
        codeVerifier: reqBody.codeVerifier,
      });

      if (response.data?.isSuccess) {
        toast.success("You are now logged in to your account.");
        const userData = response.data?.data;

        saveUserToStorage(userData, tabId, reqBody.rememberMe ?? false);

        return userData;
      } else {
        throw new Error(response.data?.message || "Google login failed");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Google login failed");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const userAccountForgotPassword = createAsyncThunk(
  "auth/accountForgotPassword",
  async (email: string, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${baseURL}/auth/forgot-password`, {
        email,
      });

      if (response.data?.isSuccess) {
        toast.success("Password reset link has been sent to your email.");
        return response.data;
      }

      return rejectWithValue(
        response.data?.message || "Failed to send reset link",
      );
    } catch (error: any) {
      console.log(error);

      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }

      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Failed to send reset link";

      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (reqBody: ResetPasswordDataType, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${baseURL}/auth/reset-password`,
        reqBody,
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success(
          "Your password has been reset. Login with your new password.",
        );
        return response.data?.data ?? true;
      } else {
        throw new Error(response.data?.message || "Failed to reset password");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Failed to reset password");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const requestPhoneChangeCode = createAsyncThunk(
  "auth/requestPhoneChangeCode",
  async (phoneNumber: string, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post(
        `${baseURL}/users/me/phone/request-code`,
        { phoneNumber },
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success("A confirmation code has been sent to your email.");
        const data = response.data?.data;
        return {
          challengeId: data?.challengeId,
          expiresAt: data?.expiresAt ?? data?.otpExpiresAt ?? null,
          phoneNumber,
        };
      } else {
        throw new Error(response.data?.message || "Failed to send code");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Failed to send code");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const verifyPhoneChange = createAsyncThunk(
  "auth/verifyPhoneChange",
  async (
    reqBody: { challengeId: string; code: string; phoneNumber: string },
    { rejectWithValue },
  ) => {
    try {
      const response = await axiosInstance.post(
        `${baseURL}/users/me/phone/verify`,
        { challengeId: reqBody.challengeId, code: reqBody.code },
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success("Your phone number has been updated.");
        return {
          phoneNumber:
            response.data?.data?.phoneNumber ?? reqBody.phoneNumber,
        };
      } else {
        throw new Error(response.data?.message || "Failed to update phone");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Failed to update phone");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const checkUsernameAvailable = createAsyncThunk(
  "auth/checkUsernameAvailable",
  async (username: string, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(
        `${baseURL}/users/username-available`,
        { params: { username: normalizeUsername(username) } },
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        return response.data?.data as { username: string; available: boolean };
      } else {
        throw new Error(response.data?.message || "Failed to check username");
      }
    } catch (error: any) {
      if (error?.message === "Network Error") {
        return rejectWithValue("You are not connected to the internet.");
      } else if (error?.response?.status === 401) {
        toast.error("Authorization failed. Please login again,");
        clearUserSession(tabId);
        setTimeout(() => {
          window.location.href = "/sign-in";
        }, 1000);
        return rejectWithValue("Unauthorized");
      }
      return rejectWithValue(extractErrorMessage(error, "Failed to check username"));
    }
  },
);

export const updateUsername = createAsyncThunk(
  "auth/updateUsername",
  async (username: string, { rejectWithValue }) => {
    try {
      const normalized = normalizeUsername(username);
      const response = await axiosInstance.put(
        `${baseURL}/users/me/username`,
        { username: normalized },
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success("Your username has been updated.");
        const saved: string = response.data?.data?.username ?? normalized;

        const stored = getUserFromStorage();
        if (stored) {
          const role = getActiveRole();
          const remember =
            localStorage.getItem(`${role}_remember_${tabId}`) === "true";
          saveUserToStorage({ ...stored, username: saved }, tabId, remember);
        }

        return saved;
      } else {
        throw new Error(response.data?.message || "Failed to update username");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Failed to update username");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const updateUserPin = createAsyncThunk(
  "auth/updateUserPin",
  async (
    reqBody: { pin: string; currentPin?: string },
    { rejectWithValue },
  ) => {
    try {
      const response = await axiosInstance.put(`${baseURL}/users/pin`, reqBody);

      if (response.data?.isSuccess) {
        toast.success("Your PIN has been updated successfully.");
        return response.data?.data;
      } else {
        throw new Error(response.data?.message || "Failed to update PIN");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      } else if (
        error?.response?.data?.message?.includes(
          "Password is required and must contain",
        )
      ) {
        toast.error("The provided current PIN is incorrect.");
        return rejectWithValue("Invalid current PIN");
      } else {
        return rejectWithValue(extractErrorMessage(error, "Failed to update PIN"));
      }
    }
  },
);

export const fetchUserPinStatus = createAsyncThunk(
  "auth/fetchUserPinStatus",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`${baseURL}/users/pin`);

      if (response.data?.isSuccess) {
        return response.data?.data;
      } else {
        throw new Error(response.data?.message || "Failed to fetch PIN status");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      } else {
        toast.error(error?.response?.data?.message || error?.message);
        return rejectWithValue(error?.message || error?.response?.data?.error);
      }
    }
  },
);

export const requestPinReset = createAsyncThunk(
  "auth/requestPinReset",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post(`${baseURL}/users/pin/forgot`);

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success("A 6-digit code has been sent to your email.");
        const data = response.data?.data;
        return {
          challengeId: data?.challengeId as string,
          expiresAt: data?.expiresAt ?? data?.otpExpiresAt ?? null,
        };
      } else {
        throw new Error(response.data?.message || "Failed to send code");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Failed to send code");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const resetUserPin = createAsyncThunk(
  "auth/resetUserPin",
  async (
    reqBody: { challengeId: string; code: string; pin: string },
    { rejectWithValue },
  ) => {
    try {
      const response = await axiosInstance.post(
        `${baseURL}/users/pin/reset`,
        reqBody,
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        toast.success("Your PIN has been reset successfully.");
        return response.data?.data ?? true;
      } else {
        throw new Error(response.data?.message || "Failed to reset PIN");
      }
    } catch (error: any) {
      console.log(error);
      if (error?.message === "Network Error") {
        toast.error("You are not connected to the internet.");
        return rejectWithValue("Network error");
      }
      const message = extractErrorMessage(error, "Failed to reset PIN");
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const fetchBusinessStatus = createAsyncThunk(
  "auth/fetchBusinessStatus",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(
        `${baseURL}/businesses/me/status`,
      );

      if (response.data?.isSuccess || response.data?.statusCode === 200) {
        return normalizeBusinessStatus(response.data?.data?.status);
      } else {
        throw new Error(
          response.data?.message || "Failed to fetch business status",
        );
      }
    } catch (error: any) {
      if (error?.response?.status === 404) {
        return null;
      }
      return rejectWithValue(
        extractErrorMessage(error, "Failed to fetch business status"),
      );
    }
  },
);