import { useEffect } from "react";
import { useAuth } from "../hooks/useAuth.js";
import { useGroups } from "../hooks/useGroups.js";
import { getEntityId } from "../state/groupOperations.js";
import CreateGroupForm from "./CreateGroupForm.jsx";
import { PaginationControls } from "./GroupList.jsx";

export default function MyGroupsPage({ onSelectGroup, onRequireLogin }) {
  const { isAuthenticated, user } = useAuth();
  const {
    myGroups,
    myPagination,
    myQuery,
    updateMyQuery,
    myLoading,
    myError,
    loadMyGroups,
  } = useGroups();

  useEffect(() => {
    if (isAuthenticated) {
      loadMyGroups();
    }
  }, [isAuthenticated, loadMyGroups]);

  if (!isAuthenticated) {
    return (
      <section className="card empty-state">
        <span className="empty-mark" aria-hidden="true">
          🔒
        </span>
        <h2>Sign in to see My Groups</h2>
        <p className="muted">
          <code>GET /groups/mine</code> is a protected endpoint that returns
          only the circles owned by the logged-in user.
        </p>
        <button type="button" onClick={onRequireLogin}>
          Go to Login
        </button>
      </section>
    );
  }

  async function handleCreated(groupId) {
    await loadMyGroups({ page: 1 });
    onSelectGroup(groupId);
  }

  return (
    <div className="workspace-grid">
      <aside className="sidebar">
        <CreateGroupForm onCreated={handleCreated} />
      </aside>

      <section className="card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">MY GROUPS</p>
            <h2>Circles owned by {user.email}</h2>
          </div>
          <span className="count-pill">{myPagination.total}</span>
        </div>

        <div className="filter-bar">
          <label className="sr-only" htmlFor="my-groups-sort">
            Sort my groups
          </label>
          <select
            id="my-groups-sort"
            value={myQuery.sort}
            onChange={(event) =>
              updateMyQuery({ sort: event.target.value, page: 1 })
            }
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name (A–Z)</option>
            <option value="-name">Name (Z–A)</option>
            <option value="amount">Amount (Low to High)</option>
            <option value="-amount">Amount (High to Low)</option>
          </select>
        </div>

        {myLoading && (
          <p className="notice" role="status">
            Loading your groups...
          </p>
        )}
        {myError && (
          <p className="notice error-notice" role="alert">
            {myError}
          </p>
        )}

        {!myLoading && myGroups.length === 0 ? (
          <p className="muted">
            You have not created any groups yet. Use the form on the left to
            create your first circle.
          </p>
        ) : (
          <div className="group-cards-grid">
            {myGroups.map((group) => {
              const id = getEntityId(group);
              const memberCount = Number(group.memberCount ?? 0);
              return (
                <article key={id} className="group-card">
                  <div className="group-card-top">
                    <h3>{group.name}</h3>
                    <span className="count-pill">
                      {memberCount} {memberCount === 1 ? "member" : "members"}
                    </span>
                  </div>
                  <p className="muted">
                    {group.contributionAmount} per member · {group.frequency} ·
                    Round {group.currentRound}
                  </p>
                  <p className="owner-meta">
                    Owner: {group.owner?.email || user.email}
                  </p>
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => onSelectGroup(id)}
                  >
                    Open group
                  </button>
                </article>
              );
            })}
          </div>
        )}

        <PaginationControls
          pagination={myPagination}
          onPageChange={(nextPage) => updateMyQuery({ page: nextPage })}
        />
      </section>
    </div>
  );
}
