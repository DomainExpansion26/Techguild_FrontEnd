// [TechGuild Update: 14-10-2026] Leave / Delete party screens — static UI definitions (no mock data).

/** Consequences of leaving as a plain member. */
export const MEMBER_WARNINGS = [
  "You will no longer have access to party projects, files, discussions, and milestones.",
  "You will be removed from all active quests associated with this party.",
  "You can rejoin the party later if invited again.",
];

/** The lead has one extra, blocking consequence. */
export const LEAD_WARNINGS = [
  "You must transfer Party Lead to another member before you can leave.",
  "You will lose access to all party projects, files, discussions, and milestones.",
  "You will be removed from all active quests associated with this party.",
  "You can rejoin the party later only if you are invited again.",
];

/** Optional exit reasons. */
export const REASONS = [
  { key: "mismatch", label: "Not a good fit", desc: "The party is not aligned with my skills or goals.", icon: "Target" },
  { key: "busy", label: "Too busy", desc: "I don't have enough time to contribute.", icon: "Clock" },
  { key: "done", label: "Project completed", desc: "The project I joined for is completed.", icon: "ClipboardList" },
  { key: "elsewhere", label: "Found another opportunity", desc: "I found a better opportunity elsewhere.", icon: "Building2" },
  { key: "other", label: "Other", desc: "Something else (you can tell us more).", icon: "MoreHorizontal" },
];

export const DELETION_STEPS = [
  { n: 1, label: "Confirm Deletion", desc: "Enter your party name and confirm permanent deletion.", tone: "red" },
  { n: 2, label: "Party Data Removed", desc: "The party profile, skills, portfolio, and membership links are deleted.", tone: "amber" },
  { n: 3, label: "Members Released", desc: "All members are detached from the party immediately.", tone: "blue" },
  { n: 4, label: "Individual Profiles Kept", desc: "Personal profiles, XP, and completed quest records remain intact.", tone: "green" },
];

export const DELETES = [
  "All party chats & messages",
  "Shared files & documents",
  "Party profile & reputation score",
  "Party channels & member connections",
];

export const KEEPS = [
  "Individual member profiles & XP",
  "Completed quest history & earnings",
  "Personal reputation and rank",
];
