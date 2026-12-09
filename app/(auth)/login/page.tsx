// import Link from "next/link";

// import { PlaceholderPage } from "@/components/PlaceholderPage";


// export default function LoginPage() {
//   return (
//     <PlaceholderPage
//       title="Login"
//       description="Placeholder. Will use useAuth().login(), then redirect with getHomePath(role)."
//     >
// <p className="mt-4 text-sm">
//   <Link href={ROUTES.register} className="underline">
//     Register a company
//   </Link>
//   {" | "}
//   <Link href={ROUTES.signup} className="underline">
//     Employee signup
//   </Link>
// </p>
//     </PlaceholderPage>
//   );
// }

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ROUTES } from "@/lib/routes";
import { showToast } from "nextjs-toast-notify";
import { useAuth } from "@/context/AuthContext";
import { getHomePath } from "@/lib/routes";
import { getErrorMessage } from "@/lib/api/errors";


export default function CentredSignInCard() {
  const [shown, setShown] = useState(false);
  const [email, setEmail] = useState("");
  // idle, busy (signing in) or error (a wrong password, for the demo)
  const [status, setStatus] = useState("idle");
  const [errors, setErrors] = useState({
    email: "",
    password: "",
  });
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const timer = useRef<any>(null);

  const router = useRouter();
  const { login } = useAuth();
  useEffect(() => () => clearTimeout(timer.current), []);

  const validateForm = () => {
    const newErrors = {
      email: "",
      password: "",
    };

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    const password = passwordRef.current?.value ?? "";

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    } else if (!/[A-Z]/.test(password)) {
      // newErrors.password = "Password must contain an uppercase letter";
    } else if (!/[a-z]/.test(password)) {
      newErrors.password = "Password must contain a lowercase letter";
    } else if (!/[0-9]/.test(password)) {
      newErrors.password = "Password must contain a number";
    } else if (!/[^A-Za-z0-9]/.test(password)) {
      newErrors.password = "Password must contain a special character";
    }

    setErrors(newErrors);

    return !newErrors.email && !newErrors.password;
  };

  const signIn = async (event: any) => {
    event.preventDefault();
    // passwordRef.current?.value
    // email

    if (!validateForm()) return;

    try {
      const response = await login({
        email,
        password: passwordRef.current?.value!
      });
      console.log('response', response)
      if (response.company?.id) {
        // Clear form after successful registration
        setEmail("");
        passwordRef.current!.value = "";
        setErrors({
          email: "",
          password: "",
        });
        showToast.success("Logged in successfully!", {
          duration: 4000,
          progress: true,
          position: "top-center",
          transition: "fadeIn",
          icon: '',
          sound: true,
        });

        // if (response.user?.role === "admin") {
        //   router.push('/admin/dashboard');
        // } else if (response.user?.role === "employee") {
        //   router.push('/employee/dashboard');
        // }

        console.log("Login response:", response);

        if (response?.user?.role) {
            const dashboardPath = getHomePath(response.user.role);

            router.replace(dashboardPath);
            router.refresh();
        }
      }
    } catch (error) {
      console.log('error', error);
      showToast.error(getErrorMessage(error), {
        duration: 4000,
        progress: true,
        position: "top-center",
        transition: "fadeIn",
        icon: '',
        sound: true,
      });
    }
  };

  const busy = status === "busy";
  const failed = status === "error";

  return (
    <section aria-labelledby="login-card-title" className="flex min-h-screen flex-col items-center justify-center bg-stone-100 px-4 py-10 dark:bg-neutral-950">
      {/* <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <span className="group inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium whitespace-nowrap text-white shadow-xs transition-colors duration-150 hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 active:translate-y-px motion-reduce:transition-none dark:bg-teal-500 dark:text-white dark:hover:bg-teal-400 dark:focus-visible:outline-teal-500">
          <Link href={ROUTES.register} >
            Register a company
          </Link>
          <svg className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
        </span>
        <span className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-stone-100 px-4 text-sm font-medium whitespace-nowrap text-stone-950 transition-colors duration-150 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 active:translate-y-px motion-reduce:transition-none dark:bg-neutral-800 dark:text-neutral-50 dark:hover:bg-neutral-700 dark:focus-visible:outline-teal-500">
          <Link href={ROUTES.signup}>
            Employee signup
          </Link>
        </span>
      </div> */}

      <div className="w-full max-w-sm">
        <div className="rounded-4xl bg-stone-50 p-6 shadow-xs ring-1 ring-stone-950/10 sm:p-8 dark:bg-neutral-900 dark:ring-neutral-800">
          <span className="flex size-10 items-center justify-center rounded-3xl bg-stone-950 text-white dark:bg-neutral-50 dark:text-neutral-950">
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /></svg>
          </span>
          <h1 id="login-card-title" className="mt-6 text-2xl font-bold tracking-tight text-stone-950 dark:text-neutral-50">Login in to Tracker</h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400">Welcome back. Enter your details to continue.</p>


          <div className="my-6 flex items-center ">
            <span className="h-px grow bg-stone-200 dark:bg-neutral-800"></span>
            <span className="h-px grow bg-stone-200 dark:bg-neutral-800"></span>
          </div>

          <form id="login-card-form" onSubmit={signIn} className="space-y-4">
            <div id="login-card-error" role="alert" hidden={!failed} className="flex gap-2.5 rounded-2xl bg-red-50 p-3 text-[13px] text-red-700 ring-1 ring-red-600/20 ring-inset dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/20">
              <svg className="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
              <p>That email and password don't match. Try again or reset your password.</p>
            </div>
            <div>
              <label htmlFor="login-card-email" className="mb-1.5 block text-sm font-medium text-stone-950 dark:text-neutral-50">Email</label>
              <input
                id="login-card-email"
                name="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: "" }));
                }}
                type="email"
                autoComplete="email"
                required
                placeholder="Enter your email"
                aria-invalid={!!errors.email}
                className={`block h-10 w-full rounded-2xl bg-stone-100 px-3 text-sm outline-1 -outline-offset-1 dark:bg-neutral-900 ${errors.email
                  ? "outline-red-500"
                  : "outline-stone-200 focus:outline-teal-700"
                  }`}
              />

              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email}
                </p>
              )}
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-4">
                <label htmlFor="login-card-password" className="text-sm font-medium text-stone-950 dark:text-neutral-50">Password</label>
                <a href="#" className="rounded-lg text-sm text-stone-600 transition-colors duration-150 hover:text-stone-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-neutral-400 dark:hover:text-neutral-50 dark:focus-visible:outline-teal-500">Forgot password?</a>
              </div>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="login-card-password"
                  name="password"
                  type={shown ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  aria-invalid={!!errors.password}
                  onChange={() =>
                    setErrors((prev) => ({ ...prev, password: "" }))
                  }
                  className={`block h-10 w-full rounded-2xl bg-stone-100 pr-11 pl-3 text-sm outline-1 -outline-offset-1 dark:bg-neutral-900 ${errors.password
                    ? "outline-red-500"
                    : "outline-stone-200 focus:outline-teal-700"
                    }`}
                />

                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.password}
                  </p>
                )}
                <button type="button" id="login-card-toggle" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown ? "true" : "false"} aria-controls="login-card-password" className="group absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-2xl text-stone-600 transition-colors duration-150 hover:text-stone-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 dark:text-neutral-400 dark:hover:text-neutral-50 dark:focus-visible:outline-teal-500">
                  <svg className="size-4 group-aria-pressed:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></svg>
                  <svg className="hidden size-4 group-aria-pressed:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" /></svg>
                </button>
              </div>
            </div>
            <button type="submit" id="login-card-submit" disabled={busy} aria-busy={busy ? "true" : undefined} className="group mt-2 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 dark:bg-teal-500 dark:text-white dark:hover:bg-teal-400 dark:focus-visible:outline-teal-500">
              <svg className="hidden size-4 animate-spin group-aria-busy:block motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              <span id="login-card-submit-label">{busy ? "Signing in…" : "Sign in"}</span>
            </button>
          </form>
        </div>
        <p className="mt-6 text-center text-sm text-stone-600 dark:text-neutral-400">
          New to Lumora? <span onClick={() => router.push('/register')} className="cursor-pointer rounded-lg font-medium text-teal-800 underline decoration-teal-800/30 underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-teal-400 dark:decoration-teal-400/30 dark:focus-visible:outline-teal-500">Create an admin account</span>
        </p>
        <p className="mt-6 text-center text-sm text-stone-600 dark:text-neutral-400">
          Or <span onClick={() => router.push('/signup')} className="cursor-pointer rounded-lg font-medium text-teal-800 underline decoration-teal-800/30 underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-teal-400 dark:decoration-teal-400/30 dark:focus-visible:outline-teal-500"> Create an Employee account</span>
        </p>
      </div>
    </section>
  );
}