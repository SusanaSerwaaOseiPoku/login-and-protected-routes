import {
  createContext,
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { api, getApiErrorMessage } from "../api.js";
import { useFetch } from "../hooks/useFetch.js";
import {
  addMember as addMemberToGroups,
  createGroup as createGroupInGroups,
  getEntityId,
  recordContribution as recordGroupContribution,
  removeMember as removeMemberFromGroups,
  togglePaid as toggleMemberPaid,
} from "../state/groupOperations.js";

export const GroupsContext = createContext(undefined);

function combineGroups(serverData) {
  return serverData.groups.map((group) => {
    const groupId = getEntityId(group);
    return {
      ...group,
      _id: group._id ?? groupId,
      members: serverData.members
        .filter((member) => String(member.groupId) === groupId)
        .map((member) => ({ ...member, _id: member._id ?? getEntityId(member) })),
      contributions: serverData.contributions
        .filter((contribution) => String(contribution.groupId) === groupId)
        .map((contribution) => ({
          ...contribution,
          _id: contribution._id ?? getEntityId(contribution),
          memberName:
            contribution.memberName ||
            serverData.members.find(
              (member) =>
                getEntityId(member) === String(contribution.memberId),
            )?.name ||
            "Member",
        })),
    };
  });
}

export function GroupsProvider({ children }) {
  const groupsRequest = useFetch("/groups");
  const membersRequest = useFetch("/members");
  const contributionsRequest = useFetch("/contributions");
  const [serverData, setServerData] = useState(null);
  const [requestStatus, setRequestStatus] = useState({
    saving: false,
    message: "",
    error: "",
  });
  const activeRequest = useRef(null);

  const loading =
    groupsRequest.loading ||
    membersRequest.loading ||
    contributionsRequest.loading;
  const error = [
    groupsRequest.error,
    membersRequest.error,
    contributionsRequest.error,
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (loading || error) return;
    if (
      !Array.isArray(groupsRequest.data) ||
      !Array.isArray(membersRequest.data) ||
      !Array.isArray(contributionsRequest.data)
    ) {
      return;
    }

    setServerData({
      groups: groupsRequest.data,
      members: membersRequest.data,
      contributions: contributionsRequest.data,
    });
  }, [
    contributionsRequest.data,
    contributionsRequest.loading,
    contributionsRequest.error,
    error,
    groupsRequest.data,
    groupsRequest.loading,
    groupsRequest.error,
    loading,
    membersRequest.data,
    membersRequest.loading,
    membersRequest.error,
  ]);

  const groups = useMemo(
    () => (serverData ? combineGroups(serverData) : []),
    [serverData],
  );
  const ready = Boolean(serverData && !loading && !error);

  const retryLoad = useCallback(() => {
    groupsRequest.reload();
    membersRequest.reload();
    contributionsRequest.reload();
  }, [
    contributionsRequest.reload,
    groupsRequest.reload,
    membersRequest.reload,
  ]);

  const saveRequest = useCallback(
    (label, operation, successMessage = `${label} saved.`) => {
      if (!ready) {
        return Promise.reject(
          new Error("Wait for the server data to finish loading."),
        );
      }
      if (activeRequest.current) return activeRequest.current;

      const request = Promise.resolve().then(async () => {
        setRequestStatus({
          saving: true,
          message: `Saving ${label}...`,
          error: "",
        });

        try {
          const result = await operation();
          setRequestStatus({
            saving: false,
            message: successMessage,
            error: "",
          });
          return result;
        } catch (requestError) {
          const message = getApiErrorMessage(requestError);
          setRequestStatus({
            saving: false,
            message: "",
            error: `Could not save ${label.toLowerCase()}: ${message}`,
          });
          throw requestError;
        } finally {
          activeRequest.current = null;
        }
      });

      activeRequest.current = request;
      return request;
    },
    [ready],
  );

  const createGroup = useCallback(
    (details) => {
      const draft = createGroupInGroups([], details)[0];
      const payload = {
        name: draft.name,
        contributionAmount: draft.contributionAmount,
        frequency: draft.frequency,
        startDate: draft.startDate,
        currentRound: draft.currentRound,
      };

      return saveRequest("Group", async () => {
        const savedGroup = (await api.post("/groups", payload)).data;
        setServerData((current) => ({
          ...current,
          groups: [...current.groups, savedGroup],
        }));
        return getEntityId(savedGroup);
      }, "Group created.");
    },
    [saveRequest],
  );

  const updateGroup = useCallback(
    (groupId, details) =>
      saveRequest("Group", async () => {
        const updatedGroup = (
          await api.patch(`/groups/${encodeURIComponent(groupId)}`, details)
        ).data;
        const targetId = String(groupId);
        setServerData((current) => ({
          ...current,
          groups: current.groups.map((group) =>
            getEntityId(group) === targetId ? updatedGroup : group,
          ),
        }));
        return updatedGroup;
      }, "Group updated."),
    [saveRequest],
  );

  const addMember = useCallback(
    (groupId, name) => {
      const updatedGroups = addMemberToGroups(groups, groupId, name);
      const group = updatedGroups.find(
        (entry) => getEntityId(entry) === String(groupId),
      );
      const member = group.members[group.members.length - 1];

      return saveRequest("Member", async () => {
        const savedMember = (
          await api.post("/members", {
            groupId,
            name: member.name,
            paid: false,
          })
        ).data;
        setServerData((current) => ({
          ...current,
          members: [...current.members, savedMember],
        }));
        return savedMember;
      }, "Member added.");
    },
    [groups, saveRequest],
  );

  const togglePaid = useCallback(
    (groupId, memberId) => {
      const updatedGroups = toggleMemberPaid(groups, groupId, memberId);
      const member = updatedGroups
        .find((group) => getEntityId(group) === String(groupId))
        .members.find((entry) => getEntityId(entry) === String(memberId));

      return saveRequest("Member status", async () => {
        const updatedMember = (
          await api.patch(`/members/${encodeURIComponent(memberId)}`, {
            paid: member.paid,
          })
        ).data;
        const targetId = String(memberId);
        setServerData((current) => ({
          ...current,
          members: current.members.map((entry) =>
            getEntityId(entry) === targetId ? updatedMember : entry,
          ),
        }));
        return updatedMember;
      }, "Member status updated.");
    },
    [groups, saveRequest],
  );

  const removeMember = useCallback(
    (groupId, memberId) => {
      removeMemberFromGroups(groups, groupId, memberId);
      const targetId = String(memberId);

      return saveRequest("Member", async () => {
        await api.delete(`/members/${encodeURIComponent(memberId)}`);
        setServerData((current) => ({
          ...current,
          members: current.members.filter(
            (member) => getEntityId(member) !== targetId,
          ),
        }));
      }, "Member removed.");
    },
    [groups, saveRequest],
  );

  const recordContribution = useCallback(
    (groupId, details) => {
      const updatedGroups = recordGroupContribution(groups, groupId, details);
      const group = updatedGroups.find(
        (entry) => getEntityId(entry) === String(groupId),
      );
      const draft = group.contributions[group.contributions.length - 1];
      const payload = {
        groupId,
        memberId: draft.memberId,
        amount: draft.amount,
        date: draft.date,
        round: draft.round,
      };
      const targetMemberId = String(draft.memberId);

      return saveRequest("Contribution", async () => {
        const savedContribution = (await api.post("/contributions", payload))
          .data;
        setServerData((current) => ({
          ...current,
          contributions: [...current.contributions, savedContribution],
          members: current.members.map((member) =>
            getEntityId(member) === targetMemberId
              ? { ...member, paid: true }
              : member,
          ),
        }));
        return savedContribution;
      }, "Contribution recorded.");
    },
    [groups, saveRequest],
  );

  const deleteGroup = useCallback(
    (groupId) => {
      const targetId = String(groupId);
      return saveRequest("Group", async () => {
        await api.delete(`/groups/${encodeURIComponent(groupId)}`);
        setServerData((current) => ({
          ...current,
          groups: current.groups.filter(
            (group) => getEntityId(group) !== targetId,
          ),
          members: current.members.filter(
            (member) => String(member.groupId) !== targetId,
          ),
          contributions: current.contributions.filter(
            (contribution) => String(contribution.groupId) !== targetId,
          ),
        }));
      }, "Group deleted.");
    },
    [saveRequest],
  );

  const value = useMemo(
    () => ({
      groups,
      loading,
      error,
      ready,
      retryLoad,
      saving: requestStatus.saving,
      saveMessage: requestStatus.message,
      saveError: requestStatus.error,
      createGroup,
      updateGroup,
      addMember,
      togglePaid,
      removeMember,
      recordContribution,
      deleteGroup,
    }),
    [
      addMember,
      createGroup,
      deleteGroup,
      error,
      groups,
      loading,
      ready,
      recordContribution,
      removeMember,
      requestStatus,
      retryLoad,
      togglePaid,
      updateGroup,
    ],
  );

  return createElement(GroupsContext.Provider, { value }, children);
}
