"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Award,
  BookOpen,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  GraduationCap,
  LayoutGrid,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";

const ICONS = {
  Overview: LayoutGrid,
  Courses: BookOpen,
  Students: Users,
  Enrollments: ShieldCheck,
  Payments: Wallet,
  Review: ClipboardCheck,
  Activity,
  Assessments: ClipboardCheck,
  Certificates: Award,
  Support: CircleHelp,
  Account: Settings,
};
const adminGroups = [
  { title: "Workspace", tabs: ["Overview", "Courses", "Students"] },
  {
    title: "Management",
    tabs: ["Enrollments", "Payments", "Review", "Certificates"],
  },
  { title: "Administration", tabs: ["Activity", "Support", "Account"] },
];
const studentGroups = [
  {
    title: "Learning",
    tabs: ["Overview", "Courses", "Assessments", "Certificates"],
  },
  { title: "Personal", tabs: ["Support", "Account"] },
];
const labels = {
  Courses: "My courses",
  Assessments: "Assessments",
  Certificates: "Certificates",
};
const adminLabels = { Review: "Assignment review", Activity: "Activity log" };
export const mobileBoundary = "(max-width: 900px)";

function Brand() {
  return (
    <Link
      prefetch={false}
      className="portal-brand"
      href="/?tab=Overview"
      aria-label="SSLLC overview"
    >
      <span className="portal-brand-icon">
        <GraduationCap size={24} />
      </span>
      <span className="portal-brand-word">
        SSLLC<small>Learning portal</small>
      </span>
    </Link>
  );
}
function Navigation({ admin, tab, onNavigate }) {
  return (
    <nav
      className="portal-nav"
      aria-label={admin ? "Administration navigation" : "Student navigation"}
    >
      {(admin ? adminGroups : studentGroups).map((group) => (
        <div className="portal-nav-group" key={group.title}>
          <h2 className="portal-nav-label">{group.title}</h2>
          {group.tabs.map((key) => {
            const Icon = ICONS[key];
            const label = (admin ? adminLabels : labels)[key] || key;
            return (
              <Link
                prefetch={false}
                key={key}
                href={"/?tab=" + key}
                className={"portal-nav-link" + (tab === key ? " selected" : "")}
                aria-current={tab === key ? "page" : undefined}
                aria-label={label}
                title={label}
                onClick={onNavigate}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{label}</span>
                {tab === key && (
                  <ChevronRight
                    className="nav-chevron"
                    size={14}
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function AccountFooter({ admin, name, signOut }) {
  return (
    <div className="portal-sidebar-footer">
      <Link
        prefetch={false}
        className="portal-identity"
        href="/?tab=Account"
        title="Account"
        aria-label={"Account: " + name}
      >
        <span className="portal-avatar">
          {name.trim()[0]?.toUpperCase() || "U"}
        </span>
        <span className="portal-identity-copy">
          <strong>{name}</strong>
          <small>{admin ? "Super administrator" : "Student"}</small>
        </span>
      </Link>
      {signOut}
    </div>
  );
}

export default function PortalShell({
  admin,
  tab,
  name,
  lessonPage,
  signOut,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawer = useRef(null);
  const drawerButton = useRef(null);
  const closeButton = useRef(null);
  const storageKey = "ssllc-nav-" + (admin ? "admin" : "student");

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(storageKey) === "collapsed");
    } catch {}
  }, [storageKey]);

  useEffect(() => {
    const media = window.matchMedia(mobileBoundary);
    const handle = () => {
      if (!media.matches && drawer.current?.open) drawer.current.close();
    };
    media.addEventListener("change", handle);
    return () => media.removeEventListener("change", handle);
  }, []);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(storageKey, next ? "collapsed" : "expanded");
    } catch {}
  }
  function openDrawer() {
    if (!drawer.current || drawer.current.open) return;
    drawer.current.showModal();
    setDrawerOpen(true);
    closeButton.current?.focus();
  }
  function closeDrawer() {
    if (drawer.current?.open) drawer.current.close();
  }

  const title = (admin ? adminLabels : labels)[tab] || tab;
  return (
    <div
      className={[
        "shell",
        "portal-shell",
        admin ? "admin-shell" : "student-shell",
        collapsed ? "sidebar-collapsed" : "",
      ].join(" ")}
    >
      <aside className="portal-sidebar">
        <div className="portal-sidebar-top">
          <Brand />
          <button
            className="icon-button sidebar-toggle"
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={20} />
            ) : (
              <PanelLeftClose size={20} />
            )}
          </button>
        </div>
        <Navigation admin={admin} tab={tab} />
        <AccountFooter admin={admin} name={name} signOut={signOut} />
      </aside>
      <div className="portal-mobile-topbar">
        <button
          ref={drawerButton}
          type="button"
          className="icon-button hamburger"
          aria-label="Open navigation"
          aria-expanded={drawerOpen}
          aria-controls="portal-mobile-menu"
          onClick={openDrawer}
        >
          <Menu size={24} aria-hidden="true" />
        </button>
        <Brand />
        <Link
          prefetch={false}
          className="portal-avatar mobile-account"
          href="/?tab=Account"
          aria-label="My account"
        >
          {name.trim()[0]?.toUpperCase() || "U"}
        </Link>
      </div>
      <dialog
        ref={drawer}
        id="portal-mobile-menu"
        className="portal-mobile-drawer"
        aria-label={admin ? "Administration menu" : "Student menu"}
        onClose={() => {
          setDrawerOpen(false);
          if (window.matchMedia(mobileBoundary).matches)
            drawerButton.current?.focus();
        }}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            closeDrawer();
        }}
      >
        <div className="portal-sidebar-top">
          <Brand />
          <button
            ref={closeButton}
            type="button"
            className="icon-button"
            aria-label="Close navigation"
            onClick={closeDrawer}
          >
            <X size={21} />
          </button>
        </div>
        <Navigation admin={admin} tab={tab} onNavigate={closeDrawer} />
        <AccountFooter admin={admin} name={name} signOut={signOut} />
      </dialog>
      <main className={"portal-main" + (lessonPage ? " lesson-main" : "")}>
        <Link prefetch={false} href="#page-content" className="skip-link">
          Skip to content
        </Link>
        <header
          className={
            "portal-header portal-page-header" +
            (lessonPage ? " lesson-page-header" : "")
          }
        >
          <div className="header-title">
            <span>{admin ? "Administration" : "Student portal"}</span>
            <h2>{title}</h2>
          </div>
          <Link
            prefetch={false}
            className="header-account"
            href="/?tab=Account"
          >
            <span>{admin ? "Super administrator" : name}</span>
            <span className="portal-avatar">
              {name.trim()[0]?.toUpperCase() || "U"}
            </span>
          </Link>
        </header>
        <div id="page-content" className="portal-content" tabIndex={-1}>
          {children}
        </div>
      </main>
    </div>
  );
}
