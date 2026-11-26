import { useGroups } from "../hooks/useGroups.js";
import { getEntityId } from "../state/groupOperations.js";

function GroupListItem({ groupId, selectedId, onSelect }) {
  const { groups } = useGroups();
  const group = groups.find((entry) => getEntityId(entry) === groupId);
  if (!group) return null;

  const id = getEntityId(group);
  return (
    <button
      className={`group-option${id === selectedId ? " selected" : ""}`}
      type="button"
      aria-pressed={id === selectedId}
      onClick={() => onSelect(id)}
    >
      <strong>{group.name}</strong>
      <span>
        {group.members.length} members · {group.frequency}
      </span>
    </button>
  );
}

export default function GroupList({ selectedId, onSelect }) {
  const { groups } = useGroups();

  return (
    <section className="card">
      <div className="section-heading">
        <h2>Your circles</h2>
        <span className="count-pill">{groups.length}</span>
      </div>
      {groups.length === 0 ? (
        <p className="muted">No groups yet. Create one to get started.</p>
      ) : (
        <div className="group-list">
          {groups.map((group) => {
            const id = getEntityId(group);
            return (
              <GroupListItem
                key={id}
                groupId={id}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
