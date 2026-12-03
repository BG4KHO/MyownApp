import { db, type WorkbenchDatabase } from "../../db/database";
import { createTodayItemDraft } from "../today/service";
import {
  baseRecord,
  nowIso,
  type ConsultingClient,
  type ConsultingDeliverable,
  type ConsultingEngagement,
  type ConsultingFollowUp,
  type ConsultingMeeting,
  type ConsultingTimeEntry,
} from "../types";

export async function createConsultingClient(
  input: Pick<ConsultingClient, "name"> &
    Partial<Pick<ConsultingClient, "contact" | "notes">>,
  database: WorkbenchDatabase = db,
) {
  const client: ConsultingClient = {
    ...baseRecord(),
    name: input.name.trim(),
    contact: input.contact ?? "",
    notes: input.notes ?? "",
    status: "active",
  };
  await database.consultingClients.add(client);
  return client;
}

export async function updateConsultingClient(
  id: string,
  changes: Partial<ConsultingClient>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.consultingClients.get(id);
  if (!current) throw new Error("咨询客户不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.consultingClients.put(updated);
  return updated;
}

export async function createConsultingEngagement(
  clientId: string,
  input: Pick<ConsultingEngagement, "name"> &
    Partial<
      Pick<
        ConsultingEngagement,
        "stage" | "startDate" | "endDate" | "nextAction" | "paymentStatus"
      >
    >,
  database: WorkbenchDatabase = db,
) {
  const engagement: ConsultingEngagement = {
    ...baseRecord(),
    clientId,
    name: input.name.trim(),
    stage: input.stage ?? "active",
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
    nextAction: input.nextAction ?? "",
    paymentStatus: input.paymentStatus ?? "pending",
  };
  await database.consultingEngagements.add(engagement);
  return engagement;
}

export async function updateConsultingEngagement(
  id: string,
  changes: Partial<ConsultingEngagement>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.consultingEngagements.get(id);
  if (!current) throw new Error("咨询项目不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.consultingEngagements.put(updated);
  return updated;
}

export async function deleteConsultingClient(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    [
      database.consultingClients,
      database.consultingEngagements,
      database.consultingMeetings,
      database.consultingDeliverables,
      database.consultingFollowUps,
      database.consultingTimeEntries,
      database.todayItems,
    ],
    async () => {
      const client = await database.consultingClients.get(id);
      if (!client) throw new Error("咨询客户不存在");
      const at = nowIso();
      const engagements = (await database.consultingEngagements.toArray()).filter(
        (engagement) => engagement.clientId === id && !engagement.deletedAt,
      );
      const engagementIds = new Set(engagements.map((engagement) => engagement.id));
      const meetings = (await database.consultingMeetings.toArray()).filter(
        (meeting) => engagementIds.has(meeting.engagementId) && !meeting.deletedAt,
      );
      const deliverables = (await database.consultingDeliverables.toArray()).filter(
        (deliverable) =>
          engagementIds.has(deliverable.engagementId) && !deliverable.deletedAt,
      );
      const followUps = (await database.consultingFollowUps.toArray()).filter(
        (followUp) =>
          engagementIds.has(followUp.engagementId) && !followUp.deletedAt,
      );
      const timeEntries = (await database.consultingTimeEntries.toArray()).filter(
        (entry) => engagementIds.has(entry.engagementId) && !entry.deletedAt,
      );
      const todayIds = new Set(
        followUps.map((followUp) => followUp.todayItemId).filter(Boolean),
      );
      const todayItems = (await database.todayItems.toArray()).filter(
        (item) => todayIds.has(item.id) && !item.deletedAt,
      );
      const markDeleted = <T extends { deletedAt?: string | null }>(record: T) => ({
        ...record,
        deletedAt: at,
        updatedAt: at,
      });

      await database.consultingClients.put(markDeleted(client));
      await database.consultingEngagements.bulkPut(engagements.map(markDeleted));
      await database.consultingMeetings.bulkPut(meetings.map(markDeleted));
      await database.consultingDeliverables.bulkPut(
        deliverables.map(markDeleted),
      );
      await database.consultingFollowUps.bulkPut(followUps.map(markDeleted));
      await database.consultingTimeEntries.bulkPut(
        timeEntries.map(markDeleted),
      );
      if (todayItems.length) {
        await database.todayItems.bulkPut(todayItems.map(markDeleted));
      }
      return {
        engagements: engagements.length,
        followUps: followUps.length,
      };
    },
  );
}

export async function deleteConsultingEngagement(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    [
      database.consultingEngagements,
      database.consultingMeetings,
      database.consultingDeliverables,
      database.consultingFollowUps,
      database.consultingTimeEntries,
      database.todayItems,
    ],
    async () => {
      const engagement = await database.consultingEngagements.get(id);
      if (!engagement) throw new Error("咨询项目不存在");
      const at = nowIso();
      const meetings = (await database.consultingMeetings.toArray()).filter(
        (meeting) => meeting.engagementId === id && !meeting.deletedAt,
      );
      const deliverables = (await database.consultingDeliverables.toArray()).filter(
        (deliverable) =>
          deliverable.engagementId === id && !deliverable.deletedAt,
      );
      const followUps = (await database.consultingFollowUps.toArray()).filter(
        (followUp) => followUp.engagementId === id && !followUp.deletedAt,
      );
      const timeEntries = (await database.consultingTimeEntries.toArray()).filter(
        (entry) => entry.engagementId === id && !entry.deletedAt,
      );
      const todayIds = new Set(
        followUps.map((followUp) => followUp.todayItemId).filter(Boolean),
      );
      const todayItems = (await database.todayItems.toArray()).filter(
        (item) => todayIds.has(item.id) && !item.deletedAt,
      );
      const markDeleted = <T extends { deletedAt?: string | null }>(record: T) => ({
        ...record,
        deletedAt: at,
        updatedAt: at,
      });

      await database.consultingEngagements.put(markDeleted(engagement));
      await database.consultingMeetings.bulkPut(meetings.map(markDeleted));
      await database.consultingDeliverables.bulkPut(
        deliverables.map(markDeleted),
      );
      await database.consultingFollowUps.bulkPut(followUps.map(markDeleted));
      await database.consultingTimeEntries.bulkPut(
        timeEntries.map(markDeleted),
      );
      if (todayItems.length) {
        await database.todayItems.bulkPut(todayItems.map(markDeleted));
      }
      return { meetings: meetings.length, followUps: followUps.length };
    },
  );
}

export async function createConsultingMeeting(
  engagementId: string,
  input: Pick<ConsultingMeeting, "title" | "meetingDate"> &
    Partial<Pick<ConsultingMeeting, "participants" | "notes" | "decisions">>,
  database: WorkbenchDatabase = db,
) {
  const meeting: ConsultingMeeting = {
    ...baseRecord(),
    engagementId,
    title: input.title.trim(),
    meetingDate: input.meetingDate,
    participants: input.participants ?? "",
    notes: input.notes ?? "",
    decisions: input.decisions ?? "",
  };
  await database.consultingMeetings.add(meeting);
  return meeting;
}

export async function updateConsultingMeeting(
  id: string,
  changes: Partial<ConsultingMeeting>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.consultingMeetings.get(id);
  if (!current) throw new Error("会议记录不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.consultingMeetings.put(updated);
  return updated;
}

export async function createConsultingDeliverable(
  engagementId: string,
  title: string,
  dueDate?: string | null,
  database: WorkbenchDatabase = db,
) {
  const deliverable: ConsultingDeliverable = {
    ...baseRecord(),
    engagementId,
    title: title.trim(),
    status: "planned",
    dueDate: dueDate ?? null,
  };
  await database.consultingDeliverables.add(deliverable);
  return deliverable;
}

export async function updateConsultingDeliverable(
  id: string,
  changes: Partial<ConsultingDeliverable>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.consultingDeliverables.get(id);
  if (!current) throw new Error("交付物不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.consultingDeliverables.put(updated);
  return updated;
}

export async function createConsultingFollowUp(
  engagementId: string,
  input: Pick<ConsultingFollowUp, "title"> &
    Partial<Pick<ConsultingFollowUp, "meetingId" | "dueDate">>,
  database: WorkbenchDatabase = db,
) {
  const followUp: ConsultingFollowUp = {
    ...baseRecord(),
    engagementId,
    meetingId: input.meetingId ?? null,
    title: input.title.trim(),
    dueDate: input.dueDate ?? null,
    completedAt: null,
    todayItemId: null,
  };
  await database.consultingFollowUps.add(followUp);
  return followUp;
}

export async function addFollowUpToToday(
  id: string,
  date: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.consultingFollowUps,
    database.todayItems,
    async () => {
      const followUp = await database.consultingFollowUps.get(id);
      if (!followUp) throw new Error("跟进事项不存在");
      if (followUp.todayItemId) {
        const existing = await database.todayItems.get(followUp.todayItemId);
        if (existing && !existing.deletedAt) return existing;
      }
      const item = createTodayItemDraft(date, { title: followUp.title });
      item.sourceKind = "consulting";
      item.sourceId = followUp.id;
      item.sourceLabel = "咨询跟进";
      await database.todayItems.add(item);
      await database.consultingFollowUps.put({
        ...followUp,
        todayItemId: item.id,
        updatedAt: nowIso(),
      });
      return item;
    },
  );
}

export async function completeConsultingFollowUp(
  id: string,
  complete: boolean,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.consultingFollowUps,
    database.todayItems,
    async () => {
      const followUp = await database.consultingFollowUps.get(id);
      if (!followUp) throw new Error("跟进事项不存在");
      const completedAt = complete ? nowIso() : null;
      await database.consultingFollowUps.put({
        ...followUp,
        completedAt,
        updatedAt: nowIso(),
      });
      if (followUp.todayItemId) {
        const item = await database.todayItems.get(followUp.todayItemId);
        if (item) {
          await database.todayItems.put({
            ...item,
            completedAt,
            updatedAt: nowIso(),
          });
        }
      }
    },
  );
}

export async function createConsultingTimeEntry(
  engagementId: string,
  input: Pick<ConsultingTimeEntry, "date" | "minutes"> &
    Partial<Pick<ConsultingTimeEntry, "note">>,
  database: WorkbenchDatabase = db,
) {
  const entry: ConsultingTimeEntry = {
    ...baseRecord(),
    engagementId,
    date: input.date,
    minutes: input.minutes,
    note: input.note ?? "",
  };
  await database.consultingTimeEntries.add(entry);
  return entry;
}

export async function deleteConsultingMeeting(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.consultingMeetings.get(id);
  if (!current) throw new Error("会议记录不存在");
  await database.consultingMeetings.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}

export async function deleteConsultingDeliverable(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.consultingDeliverables.get(id);
  if (!current) throw new Error("交付物不存在");
  await database.consultingDeliverables.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}

export async function deleteConsultingFollowUp(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.consultingFollowUps,
    database.todayItems,
    async () => {
      const current = await database.consultingFollowUps.get(id);
      if (!current) throw new Error("跟进事项不存在");
      const at = nowIso();
      await database.consultingFollowUps.put({
        ...current,
        deletedAt: at,
        updatedAt: at,
      });
      if (current.todayItemId) {
        const todayItem = await database.todayItems.get(current.todayItemId);
        if (todayItem && !todayItem.deletedAt) {
          await database.todayItems.put({
            ...todayItem,
            deletedAt: at,
            updatedAt: at,
          });
        }
      }
    },
  );
}

export async function deleteConsultingTimeEntry(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.consultingTimeEntries.get(id);
  if (!current) throw new Error("咨询工时不存在");
  await database.consultingTimeEntries.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}
