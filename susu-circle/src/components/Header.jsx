import { useAuth } from "../hooks/useAuth.js";
import { useGroups } from "../hooks/useGroups.js";

export default function Header({ view, onNavigate, onLogout }) {
  const { groups } = useGroups();
  const { user, isAuthenticated } = useAuth();
  const totalCollected = groups.reduce(
    (total, group) =>
      total +
      group.contributions.reduce(
        (groupTotal, contribution) => groupTotal + contribution.amount,
        0,
      ),
    0,
  );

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

      <div className="header-controls">
        <div className="collected-badge" aria-label="Total contributions collected">
          <span>Total collected</span>
          <strong>{new Intl.NumberFormat().format(totalCollected)}</strong>
        </div>

        {isAuthenticated ? (
          <div className="account-controls">
            <span className="user-pill" title={user.email}>
              {user.name || user.email}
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
            {view === "login" ? (
              <button
                type="button"
                className="header-action-button"
                onClick={() => onNavigate("circles")}
              >
                Public circles
              </button>
            ) : (
              <button
                type="button"
                className="header-action-button"
                onClick={() => onNavigate("login")}
              >
                Log in
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
