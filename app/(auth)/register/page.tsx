"use client";

import Link from "next/link";
import { ROUTES } from "@/lib/routes";
import { useEffect, useRef, useState } from "react";
import { authService } from "@/services/auth";
import { redirect } from 'next/navigation'
import { showToast } from "nextjs-toast-notify";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/api/errors";



const RULES = [
  { id: "length", words: "At least 8 characters", test: (v: any) => v.length >= 8 },
  { id: "number", words: "A number", test: (v: any) => /\d/.test(v) },
  { id: "letter", words: "A letter", test: (v: any) => /[a-z]/i.test(v) },
];
const EMAIL_HINT = "";
const emailProblem = (input: any) => (input.validity.valueMissing ? "Enter your email address." : input.validity.valid ? "" : "Enter an email like maya@northwind.com.");

export default function CenteredSignUpCard() {
  const [shown, setShown] = useState(false);
  const [password, setPassword] = useState("");
  const [cname, setCname] = useState("");
  const [name, setName] = useState("");
  // tried: a submit was stopped by a weak password, so the missing rules turn red
  const [tried, setTried] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [emailError, setEmailError] = useState("");
  // idle, busy (creating the account) or done (check your email)
  const [status, setStatus] = useState("idle");
  const [address, setAddress] = useState("maya@northwind.com");
  const [left, setLeft] = useState(30);
  const [note, setNote] = useState("");
  const cemailRef = useRef<any>(null);
  const emailRef = useRef<any>(null);
  const doneTitleRef = useRef<any>(null);
  const focusing = useRef(false);
  const returning = useRef(false);
  const timer = useRef<any>(null);

  const router = useRouter();
  const { registerCompany } = useAuth();

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (status === "done") doneTitleRef.current?.focus();
    if (status === "idle" && returning.current) {
      returning.current = false;
      emailRef.current?.focus();
      emailRef.current?.select();
    }
  }, [status]);
  // The link can be sent again 30 seconds after the last one.
  useEffect(() => {
    if (status !== "done" || left <= 0) return undefined;
    const tick = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(tick);
  }, [status, left]);

  const allMet = RULES.every((rule) => rule.test(password));
  const busy = status === "busy";

  // Native validation stays on: each invalid field says what is wrong in place of the browser's
  // bubble, and the first one takes focus.
  const onInvalid = (field: any) => (event: any) => {
    event.preventDefault();
    if (field === "cname") setNameError(true);
    if (field === "cemail") setEmailError(emailProblem(event.target));
    if (field === "password") setTried(true);
    if (!focusing.current) {
      focusing.current = true;
      event.target.focus();
      setTimeout(() => { focusing.current = false; }, 0);
    }
  };
  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const email = emailRef.current.value;
    const cemail = cemailRef.current.value;

    try {
      const response = await registerCompany({
        companyName: cname,
        companyEmail: cemail,
        adminName: name,
        adminEmail: email,
        password: password,
      });
      console.log('response', response)
      if (response.company?.id) {
        // Clear form after successful registration
        emailRef.current.value = "";
        cemailRef.current.value = "";
        setCname("");
        setName("");
        setPassword("");
        showToast.success("Account created successfully!", {
          duration: 4000,
          progress: true,
          position: "top-center",
          transition: "fadeIn",
          icon: '',
          sound: true,
        });
        // redirect('/login');
              router.push('/login');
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

  const resend = () => {
    setNote(`We sent a new link to ${address}.`);
    setLeft(30);
  };
  // Back to the form with the email selected, ready to change.
  const back = () => {
    returning.current = true;
    setStatus("idle");
  };

  return (
    <section aria-labelledby="reg-card-title" className="flex min-h-screen flex-col items-center justify-center bg-stone-100 px-4 py-4 dark:bg-neutral-950">
      <div className="w-full max-w-sm">
        <div className="rounded-4xl bg-stone-50 p-6 shadow-xs ring-1 ring-stone-950/10 sm:p-8 dark:bg-neutral-900 dark:ring-neutral-800">
          <div id="reg-card-start" hidden={status === "done"}>
            <h1 id="reg-card-title" className=" text-2xl font-bold tracking-tight text-stone-950 dark:text-neutral-50">Create your admin account</h1>

            <form id="reg-card-form" onSubmit={create} className="space-y-4 mt-4">
              <div>
                <label htmlFor="reg-card-name" className="mb-1.5 block text-sm font-medium text-stone-950 dark:text-neutral-50">Company Name</label>
                <input id="reg-card-name" value={cname} onInvalid={onInvalid("cname")} onChange={(event) => { if (event.target.value.trim()) setNameError(false); setCname(event.target.value.trim()) }} aria-invalid={nameError ? "true" : undefined} aria-describedby={nameError ? "reg-card-name-error" : undefined} name="cname" type="text" autoComplete="name" required placeholder="" className="block h-10 w-full rounded-2xl bg-stone-100 px-3 text-sm text-stone-950 outline-1 -outline-offset-1 outline-stone-200 placeholder:text-stone-600 hover:outline-stone-300 focus:outline-2 focus:-outline-offset-2 focus:outline-teal-700 aria-[invalid=true]:outline-red-600 dark:bg-neutral-900 dark:text-neutral-50 dark:outline-neutral-700 dark:placeholder:text-neutral-400 dark:hover:outline-neutral-600 dark:focus:outline-teal-500 dark:aria-[invalid=true]:outline-red-500" />
                <p id="reg-card-name-error" hidden={!nameError} className="mt-1.5 flex items-center gap-1.5 text-[13px] text-red-700 dark:text-red-400"><svg className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>Enter your name.</p>
              </div>
              <div>
                <label htmlFor="reg-card-email" className="mb-1.5 block text-sm font-medium text-stone-950 dark:text-neutral-50">Company Email</label>
                <input id="reg-card-email" ref={cemailRef} onInvalid={onInvalid("cemail")} onBlur={(event) => { if (event.target.value) setEmailError(emailProblem(event.target)); }} onChange={(event) => { if (emailError) setEmailError(emailProblem(event.target)); }} aria-invalid={emailError ? "true" : undefined} name="cemail" type="email" autoComplete="email" required placeholder="" aria-describedby="reg-card-email-msg" className="block h-10 w-full rounded-2xl bg-stone-100 px-3 text-sm text-stone-950 outline-1 -outline-offset-1 outline-stone-200 placeholder:text-stone-600 hover:outline-stone-300 focus:outline-2 focus:-outline-offset-2 focus:outline-teal-700 aria-[invalid=true]:outline-red-600 dark:bg-neutral-900 dark:text-neutral-50 dark:outline-neutral-700 dark:placeholder:text-neutral-400 dark:hover:outline-neutral-600 dark:focus:outline-teal-500 dark:aria-[invalid=true]:outline-red-500" />
                <p id="reg-card-email-msg" data-error={emailError ? "" : undefined} aria-live="polite" className="group mt-1.5 flex items-center gap-1.5 text-[13px] text-stone-600 data-error:text-red-700 dark:text-neutral-400 dark:data-error:text-red-400"><svg className="hidden size-3.5 shrink-0 group-data-error:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg><span id="reg-card-email-msg-text">{emailError || EMAIL_HINT}</span></p>
              </div>
              {/*  */}
              <div>
                <label htmlFor="reg-card-name1" className="mb-1.5 block text-sm font-medium text-stone-950 dark:text-neutral-50">Admin Name</label>
                <input id="reg-card-name1" value={name} onInvalid={onInvalid("name")} onChange={(event) => { if (event.target.value.trim()) setNameError(false); setName(event.target.value.trim()) }} aria-invalid={nameError ? "true" : undefined} aria-describedby={nameError ? "reg-card-name-error" : undefined} name="name" type="text" autoComplete="name" required placeholder="" className="block h-10 w-full rounded-2xl bg-stone-100 px-3 text-sm text-stone-950 outline-1 -outline-offset-1 outline-stone-200 placeholder:text-stone-600 hover:outline-stone-300 focus:outline-2 focus:-outline-offset-2 focus:outline-teal-700 aria-[invalid=true]:outline-red-600 dark:bg-neutral-900 dark:text-neutral-50 dark:outline-neutral-700 dark:placeholder:text-neutral-400 dark:hover:outline-neutral-600 dark:focus:outline-teal-500 dark:aria-[invalid=true]:outline-red-500" />
                <p id="reg-card-name-error" hidden={!nameError} className="mt-1.5 flex items-center gap-1.5 text-[13px] text-red-700 dark:text-red-400"><svg className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>Enter your name.</p>
              </div>
              <div>
                <label htmlFor="reg-card-email1" className="mb-1.5 block text-sm font-medium text-stone-950 dark:text-neutral-50">Admin Email</label>
                <input id="reg-card-email1" ref={emailRef} onInvalid={onInvalid("email")} onBlur={(event) => { if (event.target.value) setEmailError(emailProblem(event.target)); }} onChange={(event) => { if (emailError) setEmailError(emailProblem(event.target)); }} aria-invalid={emailError ? "true" : undefined} name="email" type="email" autoComplete="email" required placeholder="" aria-describedby="reg-card-email-msg" className="block h-10 w-full rounded-2xl bg-stone-100 px-3 text-sm text-stone-950 outline-1 -outline-offset-1 outline-stone-200 placeholder:text-stone-600 hover:outline-stone-300 focus:outline-2 focus:-outline-offset-2 focus:outline-teal-700 aria-[invalid=true]:outline-red-600 dark:bg-neutral-900 dark:text-neutral-50 dark:outline-neutral-700 dark:placeholder:text-neutral-400 dark:hover:outline-neutral-600 dark:focus:outline-teal-500 dark:aria-[invalid=true]:outline-red-500" />
                <p id="reg-card-email-msg" data-error={emailError ? "" : undefined} aria-live="polite" className="group mt-1.5 flex items-center gap-1.5 text-[13px] text-stone-600 data-error:text-red-700 dark:text-neutral-400 dark:data-error:text-red-400"><svg className="hidden size-3.5 shrink-0 group-data-error:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg><span id="reg-card-email-msg-text">{emailError || EMAIL_HINT}</span></p>
              </div>

              {/*  */}
              <div>
                <label htmlFor="reg-card-password" className="mb-1.5 block text-sm font-medium text-stone-950 dark:text-neutral-50">Password</label>
                <div className="relative">
                  <input id="reg-card-password" name="password" type={shown ? "text" : "password"} onChange={(event) => setPassword(event.target.value)} onInvalid={onInvalid("password")} aria-invalid={tried && !allMet ? "true" : undefined} autoComplete="new-password"
                    required minLength={8} pattern="(?=.*\d)(?=.*[A-Za-z]).{8,}" aria-describedby="reg-card-rules" className="block h-10 w-full rounded-2xl bg-stone-100 pr-11 pl-3 text-sm text-stone-950 outline-1 -outline-offset-1 outline-stone-200 hover:outline-stone-300 focus:outline-2 focus:-outline-offset-2 focus:outline-teal-700 aria-[invalid=true]:outline-red-600 dark:bg-neutral-900 dark:text-neutral-50 dark:outline-neutral-700 dark:hover:outline-neutral-600 dark:focus:outline-teal-500 dark:aria-[invalid=true]:outline-red-500" />
                  <button type="button" id="reg-card-toggle" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown ? "true" : "false"} aria-controls="reg-card-password" className="group absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-2xl text-stone-600 transition-colors duration-150 hover:text-stone-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 dark:text-neutral-400 dark:hover:text-neutral-50 dark:focus-visible:outline-teal-500">
                    <svg className="size-4 group-aria-pressed:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></svg>
                    <svg className="hidden size-4 group-aria-pressed:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" /></svg>
                  </button>  
                </div>
                <ul id="reg-card-rules" aria-live="polite" className="mt-2 space-y-1 text-[13px] text-stone-600 dark:text-neutral-400">
                  {RULES.map((rule) => {
                    const met = rule.test(password);
                    return (
                      <li key={rule.id} data-rule={rule.id} data-met={met ? "" : undefined} data-missed={tried && !met ? "" : undefined} className="group flex items-center gap-1.5 data-met:text-green-700 data-missed:text-red-700 dark:data-met:text-green-400 dark:data-missed:text-red-400"><svg className="size-3.5 shrink-0 group-data-met:hidden group-data-missed:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /></svg><svg className="hidden size-3.5 shrink-0 group-data-met:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></svg><svg className="hidden size-3.5 shrink-0 group-data-missed:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></svg><span className="sr-only" data-rule-state="">{met ? "Done: " : tried ? "Missing: " : "Not yet: "}</span>{rule.words}</li>
                    );
                  })}
                </ul>
              </div>
              <button type="submit" id="reg-card-submit" disabled={busy} aria-busy={busy ? "true" : undefined} className="group mt-2 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium whitespace-nowrap text-white shadow-xs transition-colors duration-150 hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 dark:bg-teal-500 dark:text-white dark:hover:bg-teal-400 dark:focus-visible:outline-teal-500">
                <svg className="hidden size-4 animate-spin group-aria-busy:block motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
                <span id="reg-card-submit-label">{busy ? "Creating account…" : "Create account"}</span>
              </button>
            </form>
          </div>

          <div id="reg-card-done" hidden={status !== "done"}>
            <span className="flex size-11 items-center justify-center rounded-3xl bg-stone-100 text-stone-950 dark:bg-neutral-800 dark:text-neutral-50"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /><path d="m16 19 2 2 4-4" /></svg></span>
            <h1 id="reg-card-done-title" ref={doneTitleRef} tabIndex={-1} className="mt-6 text-2xl font-bold tracking-tight text-stone-950 focus:outline-hidden dark:text-neutral-50">Check your email</h1>
            <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400">We sent a confirmation link to <span id="reg-card-address" className="font-medium break-words text-stone-950 dark:text-neutral-50">{address}</span>. Open it to finish creating your account.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#" className="inline-flex h-10 min-w-fit flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm font-medium whitespace-nowrap text-stone-950 shadow-xs transition-colors duration-150 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 active:translate-y-px dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:hover:bg-neutral-800 dark:focus-visible:outline-teal-500"><svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" /></svg>Open Gmail</a>
              <a href="#" className="inline-flex h-10 min-w-fit flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm font-medium whitespace-nowrap text-stone-950 shadow-xs transition-colors duration-150 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 active:translate-y-px dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:hover:bg-neutral-800 dark:focus-visible:outline-teal-500"><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></svg>Open Outlook</a>
            </div>
            <div className="mt-8 border-t border-stone-200 pt-6 text-sm dark:border-neutral-800">
              <p className="text-stone-600 dark:text-neutral-400">Didn't get it? Check your spam folder, or <button type="button" id="reg-card-resend" onClick={resend} disabled={left > 0} className="cursor-pointer rounded-lg font-medium text-teal-800 underline decoration-teal-800/30 underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:text-stone-600 disabled:no-underline dark:text-teal-400 dark:decoration-teal-400/30 dark:focus-visible:outline-teal-500 dark:disabled:text-neutral-400">resend the link<span id="reg-card-countdown" className="tabular-nums">{left > 0 ? ` in 0:${String(left).padStart(2, "0")}` : ""}</span></button>.</p>
              <p id="reg-card-status" role="status" className="mt-2 text-[13px] text-stone-600 dark:text-neutral-400">{note}</p>
              <button type="button" id="reg-card-back" onClick={back} className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg text-sm font-medium text-stone-600 transition-colors duration-150 hover:text-stone-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:hover:text-stone-600 dark:text-neutral-400 dark:hover:text-neutral-50 dark:focus-visible:outline-teal-500 dark:disabled:hover:text-neutral-400"><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>Use a different email</button>
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-stone-600 dark:text-neutral-400">Already have an account? <span onClick={() => router.push('/login')} className="rounded-lg font-medium text-teal-800 underline decoration-teal-800/30 underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-teal-400 dark:decoration-teal-400/30 dark:focus-visible:outline-teal-500 cursor-pointer">Sign in</span></p>
      </div>
    </section>
  );
}