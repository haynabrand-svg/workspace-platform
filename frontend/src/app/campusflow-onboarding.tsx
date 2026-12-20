"use client";

import { useEffect, useState } from "react";

const steps = [
  {
    eyebrow: "WELCOME TO CAMPUSFLOW",
    title: "One workspace for your student life.",
    description: "CampusFlow brings your studies, opportunities, projects and creative work together. You do not need to explore everything today — start with the area that answers your current need.",
    label: "Your starting point",
    icon: "c.",
    bullets: ["Keep your academic life organised", "Explore opportunities for your next step", "Create, plan and collaborate in one place"],
  },
  {
    eyebrow: "01 · YOUR OVERVIEW",
    title: "Start from your Dashboard.",
    description: "Your Dashboard is the home base. It gives you a quick view of your workspace, useful shortcuts and recent activity so you can pick up where you left off.",
    label: "Dashboard",
    icon: "⌂",
    bullets: ["See your work at a glance", "Open the modules you use most", "Return to recent notes, pages and projects"],
  },
  {
    eyebrow: "02 · PLAN YOUR NEXT STEP",
    title: "Discover Student Journey.",
    description: "Build your student profile and explore universities, programmes, scholarships, internships, competitions and other opportunities. Save interesting options and keep track of your applications.",
    label: "Student Journey",
    icon: "✦",
    bullets: ["Complete your profile and preferences", "Search and compare opportunities", "Organise your application progress"],
    href: "/journey",
  },
  {
    eyebrow: "03 · ORGANISE YOUR STUDIES",
    title: "Make School Life work for you.",
    description: "Bring courses, assignments, exams, reading and study sessions into one academic planner. Use it to see what is coming up and decide what needs your attention.",
    label: "School Life",
    icon: "▤",
    bullets: ["Add courses and academic activities", "Keep track of dates and priorities", "Plan study time around your commitments"],
    href: "/school-life",
  },
  {
    eyebrow: "04 · CREATE & COLLABORATE",
    title: "Choose the right space for the task.",
    description: "CampusFlow also gives you dedicated places to create designs, brainstorm, write, store resources and work with other people. Each tool has a different purpose.",
    label: "Your creative workspace",
    icon: "✎",
    bullets: ["Design Studio & Student Studio for creative work", "Boxes, Notes, Pages and Files to organise resources", "Projects, Shared Workspaces and Meetings to collaborate"],
    href: "/map",
  },
  {
    eyebrow: "05 · YOUR TOOLS, YOUR CHOICE",
    title: "Use AI support when you need it.",
    description: "The AI Provider Centre lets you connect a supported provider with your own API key. It is optional: you can use CampusFlow without connecting an AI service.",
    label: "AI Provider Centre",
    icon: "✧",
    bullets: ["Connect and test a provider you choose", "Review what information you share before a request", "Use the Student Guide whenever you need help"],
    href: "/ai",
  },
  {
    eyebrow: "YOU'RE READY",
    title: "Make CampusFlow your own.",
    description: "That is the tour. Explore at your own pace, and return to the User Guide whenever you want a page-by-page explanation. You can replay this introduction at any time.",
    label: "Ready when you are",
    icon: "✓",
    bullets: ["Start with one task", "Explore other modules as you need them", "Use the guide to find your way around"],
  },
];

const STORAGE_KEY = "campusflow-intro-completed-v1";

export default function CampusFlowOnboarding() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const replay = new URLSearchParams(window.location.search).get("tour") === "1";
    const completed = window.localStorage.getItem(STORAGE_KEY) === "yes";
    // Read persisted first-run state after hydration; this is the browser-only initialisation step.\n    // eslint-disable-next-line react-hooks/set-state-in-effect\n    if (replay || !completed) setOpen(true);
    setReady(true);
  }, []);

  function closeTour() {
    window.localStorage.setItem(STORAGE_KEY, "yes");
    setOpen(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has("tour")) {
      url.searchParams.delete("tour");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }

  if (!ready) return null;
  const current = steps[step];

  return <>
    <button className="cf-guide-launcher" type="button" onClick={() => { setStep(0); setOpen(true); }}>
      <span aria-hidden="true">?</span> CampusFlow guide
    </button>
    {open ? <div className="cf-tour-backdrop" role="presentation">
      <section className="cf-tour-dialog" role="dialog" aria-modal="true" aria-labelledby="cf-tour-title">
        <div className="cf-tour-top">
          <span className="cf-tour-brand">CampusFlow<span>.</span></span>
          <button type="button" className="cf-tour-skip" onClick={closeTour}>Skip introduction <span aria-hidden="true">↗</span></button>
        </div>
        <div className="cf-tour-progress" aria-label={`Step ${step + 1} of ${steps.length}`}>
          {steps.map((item, index) => <span key={item.eyebrow} className={index <= step ? "is-active" : ""} />)}
        </div>
        <div className="cf-tour-content">
          <div className="cf-tour-visual">
            <div className="cf-tour-visual-window">
              <div className="cf-tour-window-bar"><i /><i /><i /><span>YOUR CAMPUSFLOW</span></div>
              <div className="cf-tour-preview">
                <div className="cf-tour-preview-sidebar"><b>c.</b><span className="selected" /><span /><span /><span /><span /></div>
                <div className="cf-tour-preview-main">
                  <div className="cf-tour-preview-kicker">{current.label}</div>
                  <div className="cf-tour-preview-icon">{current.icon}</div>
                  <div className="cf-tour-preview-lines"><i /><i /><i /></div>
                  <div className="cf-tour-preview-cards"><i /><i /><i /></div>
                </div>
              </div>
            </div>
            <p className="cf-tour-visual-caption">A quick look around your student workspace</p>
          </div>
          <div className="cf-tour-copy">
            <p className="cf-tour-eyebrow">{current.eyebrow}</p>
            <h2 id="cf-tour-title">{current.title}</h2>
            <p className="cf-tour-description">{current.description}</p>
            <ul>{current.bullets.map(item => <li key={item}><span>✓</span>{item}</li>)}</ul>
            {current.href ? <a className="cf-tour-deeplink" href={current.href}>Explore this area <span>→</span></a> : null}
          </div>
        </div>
        <div className="cf-tour-footer">
          <span className="cf-tour-count">{String(step + 1).padStart(2, "0")} <span>/ {String(steps.length).padStart(2, "0")}</span></span>
          <div className="cf-tour-actions">
            <button type="button" className="cf-tour-back" onClick={() => setStep(value => Math.max(0, value - 1))} disabled={step === 0}>Back</button>
            {step < steps.length - 1
              ? <button type="button" className="cf-tour-next" onClick={() => setStep(value => Math.min(steps.length - 1, value + 1))}>Next step <span>→</span></button>
              : <button type="button" className="cf-tour-next" onClick={closeTour}>Enter CampusFlow <span>→</span></button>}
          </div>
        </div>
      </section>
    </div> : null}
  </>;
}
