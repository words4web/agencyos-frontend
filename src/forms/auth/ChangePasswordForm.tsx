"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import {
  changePasswordSchema,
  ChangePasswordFormValues,
} from "@/schemas/auth/auth.schema";
import { useChangePassword } from "@/services/auth/auth.hooks";

const INITIAL_VALUES: ChangePasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export function ChangePasswordForm() {
  const [values, setValues] =
    useState<ChangePasswordFormValues>(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ChangePasswordFormValues, string>>
  >({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [show, setShow] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const changePasswordMutation = useChangePassword();

  const handleChange = (
    field: keyof ChangePasswordFormValues,
    value: string,
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setServerError("");
    setSuccessMessage("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const parsed = changePasswordSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Partial<
        Record<keyof ChangePasswordFormValues, string>
      > = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ChangePasswordFormValues;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    changePasswordMutation.mutate(parsed.data, {
      onSuccess: (res) => {
        setValues(INITIAL_VALUES);
        setSuccessMessage(
          res?.data?.message || "Password updated successfully",
        );
      },
      onError: (err: any) => {
        const message =
          err?.response?.data?.message ||
          err?.message ||
          "Failed to update password";
        setServerError(message);
      },
    });
  };

  const fields: {
    key: keyof ChangePasswordFormValues;
    label: string;
    placeholder: string;
  }[] = [
    {
      key: "currentPassword",
      label: "Current Password",
      placeholder: "Enter your current password",
    },
    {
      key: "newPassword",
      label: "New Password",
      placeholder: "Minimum 6 characters",
    },
    {
      key: "confirmPassword",
      label: "Confirm New Password",
      placeholder: "Re-enter your new password",
    },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 p-6 rounded-2xl bg-slate-900/30 border border-slate-800/80">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400">
          <KeyRound size={18} />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-100">
            Change Password
          </h4>
          <p className="text-xs text-slate-400">
            Update your account password. Minimum 6 characters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {fields.map(({ key, label, placeholder }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <label
              htmlFor={key}
              className="text-[11px] uppercase font-bold text-slate-400 tracking-wide">
              {label}
            </label>
            <div className="relative">
              <input
                id={key}
                type={show[key] ? "text" : "password"}
                value={values[key]}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-xl bg-slate-950/60 border border-slate-800 px-3.5 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
              />
              <button
                type="button"
                onClick={() =>
                  setShow((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                aria-label={show[key] ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer">
                {show[key] ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors[key] && (
              <p className="text-xs text-rose-400">{fieldErrors[key]}</p>
            )}
          </div>
        ))}
      </div>

      {serverError && (
        <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5">
          {serverError}
        </p>
      )}

      {successMessage && (
        <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2.5">
          {successMessage}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={changePasswordMutation.isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer">
          {changePasswordMutation.isPending && (
            <Loader2 size={15} className="animate-spin" />
          )}
          {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
        </button>
      </div>
    </form>
  );
}
