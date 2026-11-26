import { useEffect, useState } from "react";
import CreateGroupForm from "./components/CreateGroupForm.jsx";
import GroupDetails from "./components/GroupDetails.jsx";
import GroupList from "./components/GroupList.jsx";
import Header from "./components/Header.jsx";
import LoginPage from "./components/LoginPage.jsx";
import { useAuth } from "./hooks/useAuth.js";
import { useGroups } from "./hooks/useGroups.js";
import { getEntityId } from "./state/groupOperations.js";
import "./App.css";

export default function App() {
  const {
    groups,
    loading,
    error,
    retryLoad,
    saving,
    saveMessage,
    saveError,
  } = useGroups();
  const { isAuthenticated, authLoading, user, logout } = useAuth();
  const [view, setView] = useState("login");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      setView("circles");
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (!groups.some((group) => getEntityId(group) === selectedId)) {
      setSelectedId(groups[0] ? getEntityId(groups[0]) : null);
    }
  }, [groups, selectedId]);

  function handleLogout() {
    logout();
    setView("login");
  }

  return (
    <div className="app-shell">
      <Header view={view} onNavigate={setView} onLogout={handleLogout} />
      <main className="page-content">
        {authLoading ? (
          <p className="notice" role="status">
            Checking your session...
          </p>
        ) : view === "login" && !isAuthenticated ? (
          <LoginPage
            onSuccess={() => setView("circles")}
            onBrowsePublic={() => setView("circles")}
          />
        ) : (
          <>
            <div className="welcome-row">
              <div>
                <p className="eyebrow">COMMUNITY SAVINGS</p>
                <h1>Your circles</h1>
                <p className="muted">
                  {isAuthenticated
                    ? `Signed in as ${user.name} (${user.email}). Create groups, record contributions, and manage circles you own.`
                    : "Browsing public circles. Log in to create groups, manage members, or edit circles you own."}
                </p>
              </div>
              {!isAuthenticated && (
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setView("login")}
                >
                  Log in to make changes
                </button>
              )}
            </div>

            {loading && (
              <p className="notice" role="status">
                Loading groups, members, and contributions…
              </p>
            )}
            {error && (
              <div className="notice error-notice" role="alert">
                <p>{error}</p>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={retryLoad}
                >
                  Retry loading
                </button>
              </div>
            )}
            {saving && (
              <p className="notice" role="status">
                {saveMessage}
              </p>
            )}
            {!saving && saveMessage && (
              <p className="notice success-notice" role="status">
                {saveMessage}
              </p>
            )}
            {saveError && (
              <p className="notice error-notice" role="alert">
                {saveError}
              </p>
            )}

            <div className="workspace-grid">
              <aside className="sidebar">
                <CreateGroupForm onCreated={setSelectedId} />
                <GroupList selectedId={selectedId} onSelect={setSelectedId} />
              </aside>
              {selectedId ? (
                <GroupDetails key={selectedId} groupId={selectedId} />
              ) : (
                <section className="card empty-state">
                  <span className="empty-mark" aria-hidden="true">
                    +
                  </span>
                  <h2>Start with a circle</h2>
                  <p className="muted">
                    Create a group to begin tracking members and contributions.
                  </p>
                </section>
              )}
            </div>
          </>
        )}
      </main>
      <footer>
        Susu Circle keeps a record of contributions; it does not move money.
      </footer>
    </div>
  );
}
