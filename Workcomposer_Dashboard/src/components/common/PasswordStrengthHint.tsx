"use client";

import React from "react";
import { Check, CircleAlert } from "lucide-react";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export interface PasswordRuleResult {
  key: string;
  label: string;
  met: boolean;
}

export interface PasswordStrengthEvaluation {
  valid: boolean;
  score: number;
  maxScore: number;
  tooLong: boolean;
  rules: PasswordRuleResult[];
  missing: string[];
  message: string;
}

export function evaluatePasswordStrength(
  value: string,
): PasswordStrengthEvaluation {
  const password = typeof value === "string" ? value : "";
  const notEmpty = password.trim().length > 0;
  const minLengthMet = password.length >= PASSWORD_MIN_LENGTH;
  const withinMax = password.length <= PASSWORD_MAX_LENGTH;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);

  const rules: PasswordRuleResult[] = [
    {
      key: "length",
      label: `${PASSWORD_MIN_LENGTH}+ chars`,
      met: notEmpty && minLengthMet && withinMax,
    },
    {
      key: "upper",
      label: "Uppercase (A-Z)",
      met: hasUpper,
    },
    {
      key: "lower",
      label: "Lowercase (a-z)",
      met: hasLower,
    },
    {
      key: "digit",
      label: "Number (0-9)",
      met: hasDigit,
    },
    {
      key: "special",
      label: "Special char",
      met: hasSpecial,
    },
  ];

  const missing: string[] = [];
  if (!notEmpty) {
    missing.push("a non-empty password");
  } else {
    if (!minLengthMet) missing.push(`at least ${PASSWORD_MIN_LENGTH} characters`);
    if (!withinMax) missing.push(`no more than ${PASSWORD_MAX_LENGTH} characters`);
    if (!hasUpper) missing.push("an uppercase letter (A-Z)");
    if (!hasLower) missing.push("a lowercase letter (a-z)");
    if (!hasDigit) missing.push("a number (0-9)");
    if (!hasSpecial) missing.push("a special character");
  }

  const score = rules.filter((r) => r.met).length;
  const valid = notEmpty && missing.length === 0;

  return {
    valid,
    score,
    maxScore: rules.length,
    tooLong: !withinMax,
    rules,
    missing,
    message: valid
      ? ""
      : notEmpty
        ? `Password must contain ${missing.join(", ")}.`
        : "Password cannot be empty.",
  };
}

export interface PasswordStrengthHintProps {
  value: string;
  compact?: boolean;
  className?: string;
}

/**
 * Compact inline mixed-password strength meter & criteria warning list.
 */
export function PasswordStrengthHint({
  value,
  compact = false,
  className = "",
}: PasswordStrengthHintProps) {
  if (!value) {
    return null;
  }

  const evaluation = evaluatePasswordStrength(value);
  const ratio = (evaluation.score / evaluation.maxScore) * 100;

  const barColor =
    evaluation.score <= 2
      ? "bg-rose-500"
      : evaluation.score <= 4
        ? "bg-amber-500"
        : "bg-emerald-500";

  const statusText = evaluation.tooLong
    ? `Max ${PASSWORD_MAX_LENGTH} characters`
    : evaluation.valid
      ? "Strong password"
      : evaluation.score <= 2
        ? "Weak password"
        : "Almost there";

  const statusClass = evaluation.valid
    ? "text-emerald-600 dark:text-emerald-400"
    : evaluation.score <= 2 || evaluation.tooLong
      ? "text-rose-600 dark:text-rose-400"
      : "text-amber-600 dark:text-amber-400";

  return (
    <div
      className={`mt-2 space-y-1.5 ${className}`.trim()}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700/80">
          <div
            className={`h-full rounded-full transition-all duration-200 ${barColor}`}
            style={{ width: `${ratio}%` }}
          />
        </div>
        <span className={`shrink-0 font-medium ${statusClass}`}>
          {statusText}
        </span>
      </div>

      <ul
        className={`flex flex-wrap gap-x-3 gap-y-1 ${
          compact ? "text-[10px]" : "text-[11px]"
        }`}
      >
        {evaluation.rules.map((rule) => (
          <li
            key={rule.key}
            className={`inline-flex items-center gap-1 ${
              rule.met
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-gray-500 dark:text-slate-400"
            }`}
          >
            {rule.met ? (
              <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <CircleAlert className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordStrengthHint;
