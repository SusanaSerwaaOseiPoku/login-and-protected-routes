export function createStarterData() {
  return {
    users: [
      {
        id: "user-ama",
        name: "Ama Mensah",
        email: "ama@susu.test",
        passwordHash:
          "$2b$10$xbEJD.cvD779EnflJUn0dumJKG1HUzOIZGgw4ZjpjpaKZAl//6LRa",
      },
      {
        id: "user-kojo",
        name: "Kojo Boateng",
        email: "kojo@susu.test",
        passwordHash:
          "$2b$10$363dB6WmXqkFdHqsfyZYJOyoesYRQ0RowRjHnCbttOUasAmukxR2W",
      },
    ],
    groups: [
      {
        id: "market-circle",
        name: "Market Women Circle",
        contributionAmount: 50,
        frequency: "weekly",
        startDate: "2026-11-01",
        currentRound: 1,
        ownerId: "user-ama",
      },
      {
        id: "school-circle",
        name: "School Friends",
        contributionAmount: 25,
        frequency: "monthly",
        startDate: "2026-11-01",
        currentRound: 1,
        ownerId: "user-kojo",
      },
    ],
    members: [
      { id: "ama", groupId: "market-circle", name: "Ama", paid: true },
      { id: "esi", groupId: "market-circle", name: "Esi", paid: false },
      { id: "kojo", groupId: "school-circle", name: "Kojo", paid: false },
      { id: "abena", groupId: "school-circle", name: "Abena", paid: false },
    ],
    contributions: [
      {
        id: "market-ama-round-1",
        groupId: "market-circle",
        memberId: "ama",
        memberName: "Ama",
        amount: 50,
        date: "2026-11-15",
        round: 1,
      },
    ],
  };
}

export function findById(collection, id) {
  return collection.find((entry) => String(entry.id) === String(id));
}

export function findUserByEmail(users, email) {
  const normalized = typeof email === "string" ? email.trim().toLowerCase() : "";
  return users.find((user) => user.email.toLowerCase() === normalized);
}
