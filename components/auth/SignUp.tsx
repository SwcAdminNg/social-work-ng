"use client";

import { useState, useRef, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AuthPageShell } from "./shared/AuthPageShell";
import { PasswordChecklist, PASSWORD_MIN } from "./shared/PasswordChecklist";
import { FloatingInput } from "./shared/FloatingInput";
import { PasswordToggle } from "./shared/PasswordToggle";
import { TwoFactorSetup } from "./TwoFactorSetup";
import {
  IconArrowRight,
  IconLock,
  IconMail,
  IconPhone,
  IconSpinner,
  IconUser,
} from "./shared/icons";
import { Camera } from "lucide-react";
import { errorMessage, type HomeStats, type SessionData } from "./shared/types";

const legalLink =
  "font-semibold text-[#2D6A4F] dark:text-[#52b788] underline underline-offset-2 hover:no-underline";

export default function SignUp({ statsData, termsVersion }: { statsData?: HomeStats; termsVersion: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [finalizeError, setFinalizeError] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [loadedSuggestions, setSuggestions] = useState<string[]>([]);
  const suggestions = firstName && lastName ? loadedSuggestions : [];
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [availability, setUsernameAvailable] = useState<boolean | null>(null);
  // Answers from the server only count while they still fit what is typed.
  const usernameAvailable = username.length >= 3 ? availability : null;

  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const termsRef = useRef<HTMLInputElement>(null);

  // Fetch suggestions when first & last name change
  useEffect(() => {
    if (!firstName || !lastName) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/proxy/username/suggestions?first_name=${encodeURIComponent(firstName)}&last_name=${encodeURIComponent(lastName)}`);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.data?.suggestions) {
          setSuggestions(data.data.suggestions);
          // Fill in the username only if the visitor has not typed one.
          setUsername((current) => current || data.data.suggestions[0]);
        }
      } catch {
        // Suggestions are a convenience; failing to load them should not get in the way.
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [firstName, lastName]);

  // Check username availability when user types
  useEffect(() => {
    if (username.length < 3) return;
    const timer = setTimeout(async () => {
      setCheckingUsername(true);
      try {
        const res = await fetch(`/api/proxy/username/availability?username=${encodeURIComponent(username)}`);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.data !== undefined) {
          setUsernameAvailable(data.data.available);
        } else {
          setUsernameAvailable(null);
        }
      } catch {
        setUsernameAvailable(null);
      } finally {
        setCheckingUsername(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (!firstName) {
      setFieldErrors({ firstName: "Please enter your first name." });
      return firstNameRef.current?.focus();
    }
    if (!lastName) {
      setFieldErrors({ lastName: "Please enter your last name." });
      return lastNameRef.current?.focus();
    }
    if (!username) {
      setFieldErrors({ username: "Please choose a username." });
      return usernameRef.current?.focus();
    }
    if (usernameAvailable === false) {
      setFieldErrors({ username: "That username is taken. Choose another or pick a suggestion." });
      return usernameRef.current?.focus();
    }
    if (!email) {
      setFieldErrors({ email: "Please enter your email address." });
      return emailRef.current?.focus();
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setFieldErrors({ email: "Enter a valid email address, like name@example.com." });
      return emailRef.current?.focus();
    }
    // phone is optional
    if (!password) {
      setFieldErrors({ password: "Please enter a password." });
      return passwordRef.current?.focus();
    }
    if (password.length < PASSWORD_MIN) {
      setFieldErrors({ password: `Use at least ${PASSWORD_MIN} characters.` });
      return passwordRef.current?.focus();
    }
    if (!confirmPassword) {
      setFieldErrors({ confirmPassword: "Please confirm your password." });
      return confirmPasswordRef.current?.focus();
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      confirmPasswordRef.current?.focus();
      return;
    }
    if (!acceptedTerms) {
      setFieldErrors({ terms: "Please agree to the terms to create an account." });
      return termsRef.current?.focus();
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/proxy/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          username,
          email,
          phone_number: phone || undefined,
          platform: "NG",
          user_type: "USER",
          password,
          confirm_password: confirmPassword,
          accepted_terms_version: termsVersion,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to create account.");
      }

      const token = data.data?.challenge?.challenge_token;
      if (!token) {
        throw new Error("Failed to create account.");
      }
      setChallengeToken(token);
    } catch (err) {
      setError(errorMessage(err, "Something went wrong. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const finalizeSession = async (sessionData: SessionData) => {
    setFinalizeError("");
    try {
      const res = await signIn("credentials", {
        redirect: false,
        mode: "finalize",
        session: JSON.stringify(sessionData),
      });

      if (res?.error) {
        throw new Error("Account created, but signing you in failed. Please sign in manually.");
      }

      const callbackUrl =
        searchParams.get("callbackUrl") ||
        "/dashboard/settings?profile_photo=certificate-onboarding";
      router.push(callbackUrl);
    } catch (err) {
      setFinalizeError(errorMessage(err, "Something went wrong. Please try again."));
    }
  };

  if (challengeToken) {
    return (
      <AuthPageShell variant="register" statsData={statsData}>
        {finalizeError && (
          <div role="alert" aria-live="assertive" className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm font-medium">
            {finalizeError}
          </div>
        )}
        <TwoFactorSetup
          api={{ kind: "challenge", challengeToken }}
          title="Secure your new account"
          description="Two-factor authentication is required for every account. Choose how you'd like to receive codes."
          onComplete={(sessionData) => finalizeSession(sessionData)}
        />
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell variant="register" statsData={statsData}>
      {/* Heading */}
      <div className="mb-8">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#2D6A4F] dark:text-[#52b788] mb-2">
          Get started
        </p>
        <h1 className="text-[1.75rem] sm:text-[2rem] font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight mb-2">
          Create your account
        </h1>
        <p className="text-[0.87rem] text-gray-500 dark:text-gray-400">
          A free account lets you enrol on courses, save your progress and use learning resources.
        </p>
      </div>

      {error && (
        <div role="alert" aria-live="assertive" className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm font-medium">
          {error}
        </div>
      )}

      <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#b7e4c7] bg-[#f1fbf6] p-3 text-[#173f2d] dark:border-[#2f6f55] dark:bg-[#10261c] dark:text-[#d8f3dc]">
        <Camera className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2D6A4F] dark:text-[#52b788]" />
        <p className="text-xs leading-5">
          After signup, add a clear professional profile photo. It is required
          before certificates can be issued and will appear on certificates
          earned from your account.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {/* First / Last name */}
        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 min-[400px]:gap-3">
          <FloatingInput
            ref={firstNameRef}
            id="firstName"
            label="First name"
            type="text"
            value={firstName}
            onChange={(v) => {
              setFirstName(v);
              if (fieldErrors.firstName) setFieldErrors((prev) => ({ ...prev, firstName: "" }));
            }}
            icon={<IconUser />}
            autoComplete="given-name"
            required
            error={fieldErrors.firstName}
          />
          <FloatingInput
            ref={lastNameRef}
            id="lastName"
            label="Last name"
            type="text"
            value={lastName}
            onChange={(v) => {
              setLastName(v);
              if (fieldErrors.lastName) setFieldErrors((prev) => ({ ...prev, lastName: "" }));
            }}
            icon={<IconUser />}
            autoComplete="family-name"
            required
            error={fieldErrors.lastName}
          />
        </div>

        {/* Username */}
        <div>
          <FloatingInput
            ref={usernameRef}
            id="username"
            label="Username"
            type="text"
            value={username}
            onChange={(v) => {
              setUsername(v);
              if (fieldErrors.username) setFieldErrors((prev) => ({ ...prev, username: "" }));
            }}
            icon={<IconUser />}
            autoComplete="username"
            required
            error={fieldErrors.username}
            suffix={
              checkingUsername ? (
                <IconSpinner className="w-5 h-5 text-gray-400 animate-spin" />
              ) : usernameAvailable === true ? (
                <svg className="w-5 h-5 text-[#2D6A4F] dark:text-[#52b788]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              ) : usernameAvailable === false ? (
                <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              ) : null
            }
          />
          <span className="sr-only" aria-live="polite">
            {usernameAvailable === true
              ? "Username is available"
              : usernameAvailable === false
                ? "Username is already taken"
                : ""}
          </span>
          {suggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2 items-center text-[0.8rem]">
              <span className="text-gray-500 dark:text-gray-400">Suggestions:</span>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setUsername(s);
                    usernameRef.current?.focus();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F] dark:focus-visible:ring-[#52b788]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Email */}
        <FloatingInput
          ref={emailRef}
          id="email"
          label="Email address"
          type="email"
          value={email}
          onChange={(v) => {
            setEmail(v);
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
          }}
          icon={<IconMail />}
          autoComplete="email"
          inputMode="email"
          required
          error={fieldErrors.email}
        />

        {/* Phone (optional) */}
        <FloatingInput
          ref={phoneRef}
          id="phone"
          label="Phone number (optional)"
          type="tel"
          value={phone}
          onChange={setPhone}
          icon={<IconPhone />}
          autoComplete="tel"
          inputMode="tel"
          hint="Include your country code, for example +234."
        />

        {/* Password */}
        <FloatingInput
          ref={passwordRef}
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(v) => {
            setPassword(v);
            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
          }}
          icon={<IconLock />}
          autoComplete="new-password"
          required
          capsLockWarning
          describedById={password ? "signup-password-rules" : undefined}
          error={fieldErrors.password}
          suffix={
            <PasswordToggle
              visible={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
            />
          }
        />

        {/* Confirm password */}
        <FloatingInput
          ref={confirmPasswordRef}
          id="confirmPassword"
          label="Confirm password"
          type={showConfirmPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(v) => {
            setConfirmPassword(v);
            if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
          }}
          icon={<IconLock />}
          autoComplete="new-password"
          required
          capsLockWarning
          error={fieldErrors.confirmPassword}
          suffix={
            <PasswordToggle
              visible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword((v) => !v)}
            />
          }
        />
        {password && <PasswordChecklist id="signup-password-rules" password={password} confirm={confirmPassword} />}

        {/* Terms: the learner terms are accepted through this unticked box */}
        <div>
          <div className="flex items-start gap-3 text-[0.85rem] leading-relaxed text-gray-600 dark:text-gray-400">
            <input
              ref={termsRef}
              id="accept-terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                if (fieldErrors.terms) setFieldErrors((prev) => ({ ...prev, terms: "" }));
              }}
              required
              aria-invalid={!!fieldErrors.terms || undefined}
              aria-describedby={fieldErrors.terms ? "accept-terms-error" : undefined}
              className="mt-0.5 h-5 w-5 flex-shrink-0 cursor-pointer accent-[#2D6A4F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F] focus-visible:ring-offset-2"
            />
            <label htmlFor="accept-terms" className="cursor-pointer">
              I agree to the SWCL E-learning Platform{" "}
              <Link href="/terms-of-service" target="_blank" className={legalLink}>
                Terms and Conditions
              </Link>{" "}
              and{" "}
              <Link href="/terms-of-service#acceptable-use" target="_blank" className={legalLink}>
                Acceptable Use Rules
              </Link>
              .
            </label>
          </div>
          {fieldErrors.terms && (
            <p id="accept-terms-error" role="alert" className="mt-1.5 text-[0.8rem] font-medium text-red-600 dark:text-red-400">
              {fieldErrors.terms}
            </p>
          )}
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className={`
            relative mt-2 w-full h-[52px] rounded-xl font-bold text-[0.93rem] text-white
            bg-[#2D6A4F] hover:bg-[#1e4d38] dark:hover:bg-[#3d8c68]
            shadow-lg shadow-green-900/20 hover:shadow-green-900/30
            transition-all duration-200 hover:-translate-y-0.5
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F] focus-visible:ring-offset-2
            disabled:opacity-70 disabled:cursor-not-allowed disabled:translate-y-0
            overflow-hidden
          `}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2.5">
              <IconSpinner className="w-4 h-4 text-white/80" />
              Creating account…
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              Create account
              <IconArrowRight />
            </span>
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3 my-6" aria-hidden="true">
        <div className="flex-1 h-px bg-gray-200 dark:bg-white/8" />
        <span className="text-[0.75rem] text-gray-500 dark:text-gray-600 font-medium">
          or
        </span>
        <div className="flex-1 h-px bg-gray-200 dark:bg-white/8" />
      </div>

      {/* Login link */}
      <p className="text-center text-[0.85rem] text-gray-500 dark:text-gray-400">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#2D6A4F] dark:text-[#52b788] hover:text-[#1e4d38] dark:hover:text-white no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F] dark:focus-visible:ring-[#52b788] rounded"
        >
          Sign in
        </Link>
      </p>

      {/* Footer note */}
      <p className="mt-10 text-center text-[0.72rem] text-gray-500 dark:text-gray-600 leading-relaxed">
        To see how we collect and use your personal data, read our{" "}
        <Link
          href="/privacy-policy"
          className="underline hover:text-[#2D6A4F] dark:hover:text-[#52b788] transition-colors duration-150"
        >
          Privacy Policy
        </Link>
        .
      </p>
    </AuthPageShell>
  );
}
