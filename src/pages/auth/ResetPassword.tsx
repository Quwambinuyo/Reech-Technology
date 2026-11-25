import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { resetPassword } from "../../redux/auth/authActions";
import { onClearResetPassword } from "../../redux/auth/authReducer";
import { CustomTextInput } from "../../components/CustomInput";

const MIN_PASSWORD_LENGTH = 8;

const ResetPassword = () => {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const { resetPasswordLoading, resetPasswordSuccess, resetPasswordError } =
    useAppSelector((state) => state.auth);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    dispatch(onClearResetPassword());
    return () => {
      dispatch(onClearResetPassword());
    };
  }, [dispatch]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError("");

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setValidationError(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setValidationError("Passwords do not match.");
      return;
    }

    dispatch(resetPassword({ token, newPassword, confirmPassword }));
  };

  const errorMessage = validationError || resetPasswordError;

  return (
    <div className="min-h-screen w-full bg-[#F0F1FE] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-sm border border-[#00000014] px-6 py-8 sm:px-8">
        {!token ? (
          <div className="flex flex-col gap-4 text-center">
            <h1 className="text-2xl font-semibold text-[#060606]">
              Invalid reset link
            </h1>
            <p className="text-[15px] text-[#06060699]">
              This password reset link is missing or has expired. Request a new
              one to continue.
            </p>
            <Link
              to="/forgot-password"
              className="mt-2 w-full rounded-lg bg-[#7C3AED] py-3 text-center text-[15px] font-medium text-white hover:bg-[#6D28D9] transition-colors"
            >
              Request new link
            </Link>
          </div>
        ) : resetPasswordSuccess ? (
          <div className="flex flex-col gap-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#16A34A"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-semibold text-[#060606]">
              Password reset
            </h1>
            <p className="text-[15px] text-[#06060699]">
              Your password has been updated. You can now sign in with your new
              password.
            </p>
            <Link
              to="/sign-in"
              className="mt-2 w-full rounded-lg bg-[#7C3AED] py-3 text-center text-[15px] font-medium text-white hover:bg-[#6D28D9] transition-colors"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5 text-center">
              <h1 className="text-2xl font-semibold text-[#060606]">
                Reset password
              </h1>
              <p className="text-[15px] text-[#06060699]">
                Enter a new password for your account.
              </p>
            </div>

            <CustomTextInput
              id="newPassword"
              label="New password"
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              togglePassword={showNewPassword}
              handleTogglePassword={() => setShowNewPassword((prev) => !prev)}
              handleChange={(e: { target: { value: string } }) =>
                setNewPassword(e.target.value)
              }
              otherInputProps={{ autoComplete: "new-password" }}
            />

            <CustomTextInput
              id="confirmPassword"
              label="Confirm password"
              type="password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              togglePassword={showConfirmPassword}
              handleTogglePassword={() =>
                setShowConfirmPassword((prev) => !prev)
              }
              handleChange={(e: { target: { value: string } }) =>
                setConfirmPassword(e.target.value)
              }
              otherInputProps={{ autoComplete: "new-password" }}
            />

            {errorMessage && (
              <p className="text-sm text-red-500" role="alert">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={
                resetPasswordLoading || !newPassword || !confirmPassword
              }
              className="w-full rounded-lg bg-[#7C3AED] py-3 text-[15px] font-medium text-white hover:bg-[#6D28D9] transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resetPasswordLoading ? "Resetting..." : "Reset password"}
            </button>

            <Link
              to="/sign-in"
              className="text-center text-[14.5px] text-[#7C3AED] hover:underline"
            >
              Back to sign in
            </Link>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;