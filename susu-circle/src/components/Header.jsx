import { useAuth } from "../hooks/useAuth.js";
import { useGroups } from "../hooks/useGroups.js";

export default function Header({ view, onNavigate, onLogout }) {
  const { pagination } = useGroups();
  const { user, isAuthenticated } = useAuth();

  return (
    <header className="site-header">
      <button
        type="button"
        className="brand brand-button"
        aria-label="Susu Circle home"
        onClick={() => onNavigate("circles")}
      >
        <span className="brand-mark" aria-hidden="true">
          SC
        </span>
        <span>Susu Circle</span>
      </button>

      <nav className="header-nav" aria-label="Primary navigation">
        <button
          type="button"
          className={`nav-link-button${view === "circles" ? " active" : ""}`}
          onClick={() => onNavigate("circles")}
        >
          All Circles ({pagination.total})
        </button>
        <button
          type="button"
          className={`nav-link-button${view === "mine" ? " active" : ""}`}
          onClick={() => onNavigate("mine")}
        >
          My Groups
        </button>
      </nav>

      <div className="header-controls">
        {isAuthenticated ? (
          <div className="account-controls">
            <span className="user-pill" title={user.email}>
              {user.email}
            </span>
            <button
              type="button"
              className="header-action-button"
              onClick={onLogout}
            >
              Log out
            </button>
          </div>
        ) : (
          <div className="account-controls">
            <button
              type="button"
              className="header-action-button"
              onClick={() => onNavigate("login")}
            >
              Log in
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
