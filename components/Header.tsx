"use client";

import { ROUTES } from "@/lib/routes";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { UserMenu } from "./UserMenu";

const WIDE = "(min-width: 64rem)";
const isWide = () => window.matchMedia(WIDE).matches;
const CLOSED = { active: null, enter: false };
const NONE = { product: false, solutions: false };



export default function Header() {
    // From lg the menus are a bar of triggers with one panel open at a time (bar.active); below lg
    // the list is a drawer (open) and each panel an accordion section in it (expanded). Crossing lg
    // resets both, so only one of them is ever in use.
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState<any>(NONE);
    const [bar, setBar] = useState(CLOSED);
    const drawerOpen = open;
    const shown = (id: any) => bar.active === id || expanded[id];
    const menuRef = useRef<any>(null);
    const toggleRef = useRef<any>(null);
    const closeRef = useRef<any>(null);
    const sectionRefs = useRef<any>({});
    const buttonRefs = useRef<any>({});
    // The panel a click opened: the pointer leaving it doesn't close it.
    const pinned = useRef<any>(null);
    const timers = useRef<any>({ open: 0, close: 0 });
    const opened = useRef(false);
    const dismiss = () => {
        setOpen(false);
    };

    // Open, the drawer is a modal dialog: focus goes in, the page behind doesn't scroll, and
    // closing returns focus to the menu button.
    useEffect(() => {
        document.documentElement.classList.toggle("overflow-hidden", drawerOpen);
        if (drawerOpen && opened.current) closeRef.current?.focus();
        if (!drawerOpen && opened.current) toggleRef.current?.focus();
        opened.current = true;
        return () => document.documentElement.classList.remove("overflow-hidden");
    }, [drawerOpen]);

    // Crossing lg swaps the bar and the drawer, so everything closes once the width settles (a
    // window that only flickers across it, as a full-page screenshot makes it, keeps its menus).
    useEffect(() => {
        const query = window.matchMedia(WIDE);
        let was = query.matches;
        const reset = () => {
            setBar(CLOSED);
            setExpanded(NONE);
            setOpen(false);
            pinned.current = null;
        };
        const onChange = () => {
            setTimeout(() => {
                if (query.matches === was) return;
                was = query.matches;
                reset();
            }, 100);
        };
        query.addEventListener("change", onChange);
        const pending = timers.current;
        return () => {
            query.removeEventListener("change", onChange);
            clearTimeout(pending.open);
            clearTimeout(pending.close);
        };
    }, []);

    const closeBar = () => {
        setBar(CLOSED);
        pinned.current = null;
    };
    // In the bar one panel is open at a time. A panel opened from closed fades in (data-enter, for
    // that moment only); going from one open panel to the next swaps them in place.
    const openOnly = (id: any, pin: any) => {
        setBar((cur) => ({ active: id, enter: cur.active === null ? true : cur.active === id && cur.enter }));
        pinned.current = pin ? id : null;
    };
    useEffect(() => {
        if (!bar.enter) return undefined;
        const timer = setTimeout(() => setBar((cur) => ({ ...cur, enter: false })), 200);
        return () => clearTimeout(timer);
    }, [bar.enter]);

    useEffect(() => {
        const tabbable = () => [...menuRef.current.querySelectorAll("a[href], button:not([disabled]), input")].filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0);
        const onKey = (event: any) => {
            if (event.key === "Escape") {
                // A panel in the bar closes first, back to its trigger; otherwise the drawer.
                if (isWide() && bar.active) {
                    const inside = sectionRefs.current[bar.active]?.contains(document.activeElement);
                    setBar(CLOSED);
                    pinned.current = null;
                    if (inside) buttonRefs.current[bar.active]?.focus();
                } else if (drawerOpen) {
                    event.preventDefault();
                    dismiss();
                }
            } else if (event.key === "Tab" && drawerOpen) {
                // Tab and Shift+Tab go round the drawer.
                const items = tabbable();
                if (event.shiftKey && document.activeElement === items[0]) {
                    event.preventDefault();
                    items[items.length - 1].focus();
                } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
                    event.preventDefault();
                    items[0].focus();
                }
            }
        };
        // Focus that lands behind the open drawer moves into it.
        const onFocus = (event: any) => {
            if (drawerOpen && !menuRef.current.contains(event.target)) tabbable()[0]?.focus();
        };
        // A click outside the menus closes the open panel.
        const onClick = (event: any) => {
            if (isWide() && bar.active && !event.composedPath().some((el: any) => el instanceof Element && el.hasAttribute("data-menu"))) {
                setBar(CLOSED);
                pinned.current = null;
            }
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("focusin", onFocus);
        document.addEventListener("click", onClick);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("focusin", onFocus);
            document.removeEventListener("click", onClick);
        };
    }, [bar.active, drawerOpen]);

    const onMenuClick = (event: any) => {
        if (!event.target.closest("a[href]")) return;
        closeBar();
        dismiss();
    };
    const dialog = drawerOpen ? { role: "dialog", "aria-modal": "true", "aria-label": "Menu" } : {};

    return (
        <header className="relative border-b border-stone-200 bg-stone-50 dark:border-neutral-800 dark:bg-neutral-950">
            <nav id="mm-cols" aria-label="Main">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 md:px-8">
                    <a href="/admin/dashboard" className="mr-4 flex shrink-0 items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-500"><span className="flex size-7 items-center justify-center rounded-2xl bg-stone-950 text-white dark:bg-neutral-50 dark:text-neutral-950"><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2v8" /><path d="m4.93 10.93 1.41 1.41" /><path d="M2 18h2" /><path d="M20 18h2" /><path d="m19.07 10.93-1.41 1.41" /><path d="M22 22H2" /><path d="m8 6 4-4 4 4" /><path d="M16 18a4 4 0 0 0-8 0" /></svg></span><span className="text-[15px] font-semibold tracking-tight text-stone-950 dark:text-neutral-50">Tracker</span></a>
                    <div ref={menuRef} id="mm-cols-menu" onClick={onMenuClick} className="max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-50 max-lg:hidden max-lg:w-full max-lg:max-w-sm max-lg:flex-col max-lg:bg-stone-50 max-lg:shadow-2xl max-lg:ring-1 max-lg:ring-stone-950/10 max-lg:transition-transform max-lg:duration-300 max-lg:ease-out max-lg:data-open:flex max-lg:motion-reduce:transition-none lg:flex lg:min-w-0 lg:flex-1 lg:items-center dark:max-lg:bg-neutral-900 dark:max-lg:ring-neutral-800 max-lg:starting:translate-x-full">
                        <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-stone-200 px-4 lg:hidden dark:border-neutral-800">
                            <span aria-hidden="true" className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-2xl bg-stone-950 text-white dark:bg-neutral-50 dark:text-neutral-950"><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2v8" /><path d="m4.93 10.93 1.41 1.41" /><path d="M2 18h2" /><path d="M20 18h2" /><path d="m19.07 10.93-1.41 1.41" /><path d="M22 22H2" /><path d="m8 6 4-4 4 4" /><path d="M16 18a4 4 0 0 0-8 0" /></svg></span><span className="text-[15px] font-semibold tracking-tight text-stone-950 dark:text-neutral-50">Halcyon</span></span>
                            <button ref={closeRef} type="button" id="mm-cols-close" onClick={dismiss} aria-label="Close menu" className="group -mr-2 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-stone-950 transition-colors duration-150 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-neutral-50 dark:hover:bg-neutral-800 dark:focus-visible:outline-teal-500"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button>
                        </div>
                        <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-4 lg:flex-row lg:items-center lg:overflow-visible lg:p-0">
                            <li>
                                <span className="flex items-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 max-lg:rounded-2xl max-lg:px-3 max-lg:py-2.5 max-lg:text-base max-lg:text-stone-950 max-lg:hover:bg-stone-100 lg:h-9 lg:rounded-2xl lg:px-3 lg:text-sm lg:whitespace-nowrap lg:text-stone-600 lg:hover:text-stone-950 dark:focus-visible:outline-teal-500 dark:max-lg:text-neutral-50 dark:max-lg:hover:bg-neutral-800 dark:lg:text-neutral-400 dark:lg:hover:text-neutral-50">
                                    <Link href={ROUTES.adminDashboard}>Dashboard</Link>
                                </span>
                            </li>
                            <li>
                                <span className="flex items-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 max-lg:rounded-2xl max-lg:px-3 max-lg:py-2.5 max-lg:text-base max-lg:text-stone-950 max-lg:hover:bg-stone-100 lg:h-9 lg:rounded-2xl lg:px-3 lg:text-sm lg:whitespace-nowrap lg:text-stone-600 lg:hover:text-stone-950 dark:focus-visible:outline-teal-500 dark:max-lg:text-neutral-50 dark:max-lg:hover:bg-neutral-800 dark:lg:text-neutral-400 dark:lg:hover:text-neutral-50">
                                    <Link href={ROUTES.adminEmployees}>Employees</Link>
                                </span>
                            </li>
                        </ul>
                        
                    </div>
                    <UserMenu />
                    
                </div>
                <div id="mm-cols-scrim" hidden={!open} onClick={dismiss} className="fixed inset-0 z-40 bg-stone-950/40 backdrop-blur-xs transition-opacity duration-300 motion-reduce:transition-none lg:hidden starting:opacity-0"></div>
            </nav>
        </header>
    );
}