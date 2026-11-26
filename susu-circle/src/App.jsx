import { useEffect, useState } from "react";
import CreateGroupForm from "./components/CreateGroupForm.jsx";
import GroupDetails from "./components/GroupDetails.jsx";
import GroupList from "./components/GroupList.jsx";
import Header from "./components/Header.jsx";
import LoginPage from "./components/LoginPage.jsx";
import MyGroupsPage from "./components/MyGroupsPage.jsx";
import { useAuth } from "./hooks/useAuth.js";
import { useGroups } from "./hooks/useGroups.js";
import "./App.css";

export default function App() {
  const { loading, error, retryLoad, saving, saveMessage, saveError } =
    useGroups();
  const { isAuthenticated, authLoading, user, logout } = useAuth();
  const [view, setView] = useState("login");
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [returnView, setReturnView] = useState("circles");

  useEffect(() => {
    if (!authLoading && isAuthenticated && view === "login") {
      setView("circles");
    }
  }, [authLoading, isAuthenticated, view]);

  function handleNavigate(nextView) {
    setView(nextView);
    if (nextView !== "group") {
      setSelectedGroupId(null);
    }
  }

  function handleOpenGroup(groupId, fromView) {
    setReturnView(fromView);
    setSelectedGroupId(groupId);
    setView("group");
  }

  function handleLogout() {
    logout();
    setSelectedGroupId(null);
    setView("login");
  }

  return (
    <div className="app-shell">
      <Header view={view} onNavigate={handleNavigate} onLogout={handleLogout} />
      <main className="page-content">
        {authLoading ? (
          <p className="notice" role="status">
            Checking your session...
          </p>
        ) : view === "login" && !isAuthenticated ? (
          <LoginPage
            onSuccess={() => setView("mine")}
            onBrowsePublic={() => setView("circles")}
          />
        ) : (
          <>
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

            {view === "group" && selectedGroupId ? (
              <GroupDetails
                key={selectedGroupId}
                groupId={selectedGroupId}
                onBack={() => handleNavigate(returnView)}
                onDeleted={() => handleNavigate(returnView)}
              />
            ) : view === "mine" ? (
              <MyGroupsPage
                onSelectGroup={(id) => handleOpenGroup(id, "mine")}
                onRequireLogin={() => handleNavigate("login")}
              />
            ) : (
              <>
                <div className="welcome-row">
                  <div>
                    <p className="eyebrow">COMMUNITY SAVINGS</p>
                    <h1>All circles</h1>
                    <p className="muted">
                      {isAuthenticated
                        ? `Signed in as ${user.email}. Search circles, check My Groups, or open any group to view members and contributions.`
                        : "Browsing public circles. Log in to create circles, view My Groups, or manage circles you own."}
                    </p>
                  </div>
                  {!isAuthenticated && (
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => handleNavigate("login")}
                    >
                      Log in to make changes
                    </button>
                  )}
                </div>

                {loading && (
                  <p className="notice" role="status">
                    Loading circles...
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

                <div className="workspace-grid">
                  <aside className="sidebar">
                    <CreateGroupForm
                      onCreated={(id) => handleOpenGroup(id, "circles")}
                    />
                  </aside>
                  <GroupList
                    onSelect={(id) => handleOpenGroup(id, "circles")}
                  />
                </div>
              </>
            )}
          </>
        )}
      </main>
      <footer>
        Susu Circle keeps a record of contributions; it does not move money.
      </footer>
    </div>
  );
}
