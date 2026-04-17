import { differenceInCalendarDays, parseISO } from "date-fns";
import { isSupabaseEnabled } from "@/src/lib/env";
import { appStorage } from "@/src/lib/storage";
import { supabase } from "@/src/lib/supabase";
import {
  AccountType,
  AppProfile,
  BookAccess,
  CreateGroupInput,
  DailyPracticeRecord,
  GroupMember,
  SessionUser,
  StudentSnapshot,
  StudyGroup,
  TeacherGroupDetails,
  UpdateProfileInput,
  UpsertWordInput,
  WeeklyExamRecord,
  Word,
} from "@/src/types/domain";

type MockProfile = AppProfile & { password: string };
type MockDb = {
  sessionUserId: string | null;
  profiles: MockProfile[];
  words: Word[];
  groups: StudyGroup[];
  members: GroupMember[];
  practices: DailyPracticeRecord[];
  exams: WeeklyExamRecord[];
  bookAccess: BookAccess[];
};

const MOCK_DB_KEY = "word2lord-mock-db";

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function generateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
}

function validateGroupDates(input: CreateGroupInput) {
  const start = parseISO(input.startDate);
  const end = parseISO(input.endDate);
  const duration = differenceInCalendarDays(end, start);
  if (duration < 1) throw new Error("Class duration must be at least one day.");
  if (duration > 71) throw new Error("Class duration cannot exceed 72 days.");
}

const roots = [
  "adapt", "brisk", "calm", "delight", "eager", "fable", "gentle", "harbor", "ignite", "jewel",
  "kindle", "lively", "meadow", "noble", "orbit", "pioneer", "quiet", "ripple", "sincere", "thrive",
  "uplift", "vivid", "wander", "yearn", "zenith", "anchor", "bloom", "candid", "drift", "ember",
  "feather", "glimmer", "honor", "insight", "jasmine", "kernel", "legend", "marvel", "nectar", "oracle",
  "prism", "quartz", "rescue", "shelter", "tender", "unity", "velvet", "wisdom", "yonder", "zest",
];

function seedWords() {
  const words: Word[] = [];
  for (let book = 1; book <= 6; book += 1) {
    for (let day = 1; day <= 28; day += 1) {
      for (let slot = 0; slot < 5; slot += 1) {
        const base = roots[(book * 13 + day * 5 + slot) % roots.length];
        const english = `${base}${book}${day}${slot}`;
        words.push({
          id: uid("word"),
          english,
          arabic: `ترجمة ${base}`,
          sentence: `Students can use ${english} inside a sample sentence for daily review.`,
          englishMeaning: `${base} is a seeded vocabulary placeholder used for the rebuilt app.`,
          imageUrl: slot === 0 ? `https://picsum.photos/seed/${english}/480/320` : null,
          day,
          book,
        });
      }
    }
  }
  return words;
}

async function readMockDb(): Promise<MockDb> {
  const existing = await appStorage.getItem(MOCK_DB_KEY);
  if (existing) return JSON.parse(existing) as MockDb;
  const db: MockDb = {
    sessionUserId: null,
    profiles: [],
    words: seedWords(),
    groups: [],
    members: [],
    practices: [],
    exams: [],
    bookAccess: [],
  };
  await appStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
  return db;
}

async function writeMockDb(db: MockDb) {
  await appStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
}

function sanitizeProfile(profile: MockProfile): AppProfile {
  const { password: _password, ...safe } = profile;
  return safe;
}

function requireSupabase() {
  if (!supabase) throw new Error("Supabase client is not configured.");
  return supabase;
}

function isRecoverableSupabaseNetworkError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes("network request failed") ||
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("fetch failed")
  );
}

function withConfiguredBackendMessage(error: unknown) {
  if (!isSupabaseEnabled() || !isRecoverableSupabaseNetworkError(error)) throw error;
  throw new Error("Cannot reach the configured Supabase project from this app session. Check simulator internet access, VPN/firewall settings, and that the project URL is correct.");
}

async function listStudentSnapshot(userId: string): Promise<StudentSnapshot> {
  if (!isSupabaseEnabled()) {
    const db = await readMockDb();
    const membership = db.members.find((item) => item.userId === userId) ?? null;
    const group = membership ? db.groups.find((item) => item.id === membership.groupId) ?? null : null;
    const members = group
      ? db.members
          .filter((item) => item.groupId === group.id)
          .map((item) => db.profiles.find((profile) => profile.id === item.userId))
          .filter(Boolean)
          .map((profile) => sanitizeProfile(profile as MockProfile))
      : [];
    return {
      membership,
      group,
      members,
      practices: db.practices.filter((item) => item.userId === userId && (!group || item.groupId === group.id)),
      exams: db.exams.filter((item) => item.userId === userId && (!group || item.groupId === group.id)),
      bookAccess: db.bookAccess.filter((item) => item.userId === userId),
    };
  }

  const client = requireSupabase();
  const { data: membership } = await client.from("group_members").select("*").eq("user_id", userId).maybeSingle();
  const group = membership
    ? (await client.from("study_groups").select("*").eq("id", membership.group_id).single()).data
    : null;
  const members = group
    ? ((await client
        .from("group_members")
        .select("user_id, profiles(*)")
        .eq("group_id", group.id)).data ?? [])
        .map((row: any) => ({
          ...(row.profiles ?? {}),
        }))
    : [];
  const { data: practices } = await client
    .from("daily_practices")
    .select("*")
    .eq("user_id", userId)
    .eq("group_id", group?.id ?? "");
  const { data: exams } = await client.from("weekly_exams").select("*").eq("user_id", userId).eq("group_id", group?.id ?? "");
  const { data: access } = await client.from("user_books").select("*").eq("user_id", userId);

  return {
    membership: membership
      ? { groupId: membership.group_id, userId: membership.user_id, joinedAt: membership.joined_at }
      : null,
    group: group
      ? {
          id: group.id,
          name: group.name,
          code: group.code,
          ownerId: group.owner_id,
          book: group.book,
          startDate: group.start_date,
          endDate: group.end_date,
          createdAt: group.created_at,
        }
      : null,
    members: members.map((member: any) => ({
      id: member.id,
      email: member.email,
      fullName: member.full_name,
      accountType: member.account_type,
      avatarUrl: member.avatar_url,
      isAdmin: member.is_admin,
    })),
    practices:
      practices?.map((item) => ({
        groupId: item.group_id,
        userId: item.user_id,
        book: item.book,
        day: item.day,
        score: item.score,
        completedAt: item.completed_at,
        updatedAt: item.updated_at,
      })) ?? [],
    exams:
      exams?.map((item) => ({
        groupId: item.group_id,
        userId: item.user_id,
        book: item.book,
        week: item.week,
        score: item.score,
        attemptCount: item.attempt_count,
        lastSubmittedAt: item.last_submitted_at,
      })) ?? [],
    bookAccess:
      access?.map((item) => ({
        userId: item.user_id,
        book: item.book,
        unlockedAt: item.unlocked_at,
      })) ?? [],
  };
}

export const repository = {
  async getSession(): Promise<SessionUser | null> {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const user = db.profiles.find((profile) => profile.id === db.sessionUserId);
      return user ? { id: user.id, email: user.email } : null;
    }

    try {
      const client = requireSupabase();
      const { data } = await client.auth.getSession();
      if (!data.session?.user) return null;
      return { id: data.session.user.id, email: data.session.user.email ?? "" };
    } catch (error) {
      withConfiguredBackendMessage(error);
      return null;
    }
  },

  async signUp(email: string, password: string, fullName: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      if (db.profiles.some((profile) => profile.email.toLowerCase() === email.toLowerCase())) {
        throw new Error("Email already exists.");
      }
      const profile: MockProfile = {
        id: uid("user"),
        email,
        fullName,
        password,
        accountType: email.includes("admin") ? "admin" : null,
        avatarUrl: null,
        isAdmin: email.includes("admin"),
      };
      db.profiles.push(profile);
      db.sessionUserId = profile.id;
      db.bookAccess.push({ userId: profile.id, book: 3, unlockedAt: new Date().toISOString() });
      await writeMockDb(db);
      return { id: profile.id, email: profile.email };
    }

    try {
      const client = requireSupabase();
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) throw error;
      if (!data.user) return null;
      if (!data.session) {
        throw new Error("Supabase created the auth user, but no session was returned. Disable email confirmation for development or confirm the email before signing in.");
      }

      const { error: profileError } = await client.from("profiles").upsert({
        id: data.user.id,
        email,
        full_name: fullName,
        account_type: null,
        avatar_url: null,
        is_admin: email.includes("admin"),
      });
      if (profileError) throw profileError;

      const { error: bookError } = await client.from("user_books").upsert({ user_id: data.user.id, book: 3 });
      if (bookError) throw bookError;

      return { id: data.user.id, email };
    } catch (error) {
      withConfiguredBackendMessage(error);
      return null;
    }
  },

  async signIn(email: string, password: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const profile = db.profiles.find(
        (item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password,
      );
      if (!profile) throw new Error("Invalid credentials.");
      db.sessionUserId = profile.id;
      await writeMockDb(db);
      return { id: profile.id, email: profile.email };
    }

    try {
      const client = requireSupabase();
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.user) return null;
      return { id: data.user.id, email: data.user.email ?? email };
    } catch (error) {
      withConfiguredBackendMessage(error);
      return null;
    }
  },

  async signOut() {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.sessionUserId = null;
      await writeMockDb(db);
      return;
    }

    try {
      await requireSupabase().auth.signOut();
    } catch (error) {
      withConfiguredBackendMessage(error);
    }
  },

  async getProfile(userId: string): Promise<AppProfile | null> {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const profile = db.profiles.find((item) => item.id === userId);
      return profile ? sanitizeProfile(profile) : null;
    }

    try {
      const { data } = await requireSupabase().from("profiles").select("*").eq("id", userId).maybeSingle();
      if (!data) return null;
      return {
        id: data.id,
        email: data.email,
        fullName: data.full_name,
        accountType: data.account_type,
        avatarUrl: data.avatar_url,
        isAdmin: data.is_admin,
      };
    } catch (error) {
      withConfiguredBackendMessage(error);
      return null;
    }
  },

  async setAccountType(userId: string, accountType: AccountType) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.profiles = db.profiles.map((item) => (item.id === userId ? { ...item, accountType } : item));
      await writeMockDb(db);
      return;
    }

    const client = requireSupabase();
    const profile = await this.getProfile(userId);
    await client.from("profiles").upsert({
      id: userId,
      email: profile?.email ?? "",
      full_name: profile?.fullName ?? "",
      account_type: accountType,
      avatar_url: profile?.avatarUrl,
      is_admin: profile?.isAdmin ?? false,
    });
  },

  async updateProfile(userId: string, input: UpdateProfileInput) {
    if (input.accountType === "admin") {
      const existingProfile = await this.getProfile(userId);
      if (!existingProfile?.isAdmin) {
        throw new Error("Only admin-enabled accounts can use the admin role.");
      }
    }

    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.profiles = db.profiles.map((item) =>
        item.id === userId
          ? {
              ...item,
              fullName: input.fullName,
              accountType: input.accountType,
              avatarUrl: input.avatarUrl,
            }
          : item,
      );
      await writeMockDb(db);
      return;
    }

    const profile = await this.getProfile(userId);
    const { error } = await requireSupabase().from("profiles").upsert({
      id: userId,
      email: profile?.email ?? "",
      full_name: input.fullName,
      account_type: input.accountType,
      avatar_url: input.avatarUrl,
      is_admin: profile?.isAdmin ?? false,
    });
    if (error) throw error;
  },

  async changePassword(userId: string, password: string) {
    if (password.length < 6) throw new Error("Password must be at least 6 characters.");

    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.profiles = db.profiles.map((item) => (item.id === userId ? { ...item, password } : item));
      await writeMockDb(db);
      return;
    }

    const { error } = await requireSupabase().auth.updateUser({ password });
    if (error) throw error;
  },

  async listBooks(userId: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      return db.bookAccess.filter((item) => item.userId === userId);
    }

    const { data } = await requireSupabase().from("user_books").select("*").eq("user_id", userId);
    return (
      data?.map((item) => ({
        userId: item.user_id,
        book: item.book,
        unlockedAt: item.unlocked_at,
      })) ?? []
    );
  },

  async unlockBook(userId: string, book: number) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      if (!db.bookAccess.some((item) => item.userId === userId && item.book === book)) {
        db.bookAccess.push({ userId, book, unlockedAt: new Date().toISOString() });
        await writeMockDb(db);
      }
      return;
    }

    await requireSupabase().from("user_books").upsert({ user_id: userId, book });
  },

  async getStudentSnapshot(userId: string) {
    return listStudentSnapshot(userId);
  },

  async joinGroup(userId: string, code: string) {
    const snapshot = await listStudentSnapshot(userId);
    if (snapshot.membership) throw new Error("Leave your current group before joining another one.");

    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const group = db.groups.find((item) => item.code.toLowerCase() === code.toLowerCase());
      if (!group) throw new Error("Group code was not found.");
      if (!db.bookAccess.some((item) => item.userId === userId && item.book === group.book)) {
        throw new Error(`Unlock book ${group.book} first from your bookshelf.`);
      }
      db.members.push({ groupId: group.id, userId, joinedAt: new Date().toISOString() });
      await writeMockDb(db);
      return;
    }

    const client = requireSupabase();
    const { data: group } = await client.from("study_groups").select("*").ilike("code", code).maybeSingle();
    if (!group) throw new Error("Group code was not found.");
    const { data: access } = await client
      .from("user_books")
      .select("*")
      .eq("user_id", userId)
      .eq("book", group.book)
      .maybeSingle();
    if (!access) throw new Error(`Unlock book ${group.book} first from your bookshelf.`);
    const { error } = await client.from("group_members").insert({ group_id: group.id, user_id: userId });
    if (error) throw error;
  },

  async leaveGroup(userId: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.members = db.members.filter((item) => item.userId !== userId);
      await writeMockDb(db);
      return;
    }
    await requireSupabase().from("group_members").delete().eq("user_id", userId);
  },

  async listTeacherGroups(ownerId: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      return db.groups.filter((item) => item.ownerId === ownerId);
    }
    const { data } = await requireSupabase().from("study_groups").select("*").eq("owner_id", ownerId).order("created_at");
    return (
      data?.map((group) => ({
        id: group.id,
        name: group.name,
        code: group.code,
        ownerId: group.owner_id,
        book: group.book,
        startDate: group.start_date,
        endDate: group.end_date,
        createdAt: group.created_at,
      })) ?? []
    );
  },

  async createGroup(ownerId: string, input: CreateGroupInput) {
    validateGroupDates(input);
    const payload: StudyGroup = {
      id: uid("group"),
      name: input.name.trim(),
      code: generateCode(),
      ownerId,
      book: input.book,
      startDate: input.startDate,
      endDate: input.endDate,
      createdAt: new Date().toISOString(),
    };
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.groups.push(payload);
      await writeMockDb(db);
      return payload;
    }

    const { data, error } = await requireSupabase()
      .from("study_groups")
      .insert({
        name: payload.name,
        code: payload.code,
        owner_id: payload.ownerId,
        book: payload.book,
        start_date: payload.startDate,
        end_date: payload.endDate,
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      name: data.name,
      code: data.code,
      ownerId: data.owner_id,
      book: data.book,
      startDate: data.start_date,
      endDate: data.end_date,
      createdAt: data.created_at,
    };
  },

  async getTeacherGroupDetails(groupId: string): Promise<TeacherGroupDetails> {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const group = db.groups.find((item) => item.id === groupId);
      if (!group) throw new Error("Group not found.");
      const members = db.members
        .filter((item) => item.groupId === groupId)
        .map((item) => db.profiles.find((profile) => profile.id === item.userId))
        .filter(Boolean)
        .map((profile) => sanitizeProfile(profile as MockProfile));
      return {
        group,
        members,
        practices: db.practices.filter((item) => item.groupId === groupId),
        exams: db.exams.filter((item) => item.groupId === groupId),
      };
    }

    const client = requireSupabase();
    const { data: group } = await client.from("study_groups").select("*").eq("id", groupId).single();
    const { data: memberRows } = await client.from("group_members").select("user_id, profiles(*)").eq("group_id", groupId);
    const { data: practices } = await client.from("daily_practices").select("*").eq("group_id", groupId);
    const { data: exams } = await client.from("weekly_exams").select("*").eq("group_id", groupId);
    return {
      group: {
        id: group.id,
        name: group.name,
        code: group.code,
        ownerId: group.owner_id,
        book: group.book,
        startDate: group.start_date,
        endDate: group.end_date,
        createdAt: group.created_at,
      },
      members:
        memberRows?.map((row: any) => ({
          id: row.profiles.id,
          email: row.profiles.email,
          fullName: row.profiles.full_name,
          accountType: row.profiles.account_type,
          avatarUrl: row.profiles.avatar_url,
          isAdmin: row.profiles.is_admin,
        })) ?? [],
      practices:
        practices?.map((item) => ({
          groupId: item.group_id,
          userId: item.user_id,
          book: item.book,
          day: item.day,
          score: item.score,
          completedAt: item.completed_at,
          updatedAt: item.updated_at,
        })) ?? [],
      exams:
        exams?.map((item) => ({
          groupId: item.group_id,
          userId: item.user_id,
          book: item.book,
          week: item.week,
          score: item.score,
          attemptCount: item.attempt_count,
          lastSubmittedAt: item.last_submitted_at,
        })) ?? [],
    };
  },

  async updateGroupDates(groupId: string, input: CreateGroupInput) {
    validateGroupDates(input);
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.groups = db.groups.map((item) =>
        item.id === groupId ? { ...item, startDate: input.startDate, endDate: input.endDate, book: input.book } : item,
      );
      await writeMockDb(db);
      return;
    }

    const { error } = await requireSupabase()
      .from("study_groups")
      .update({
        start_date: input.startDate,
        end_date: input.endDate,
        book: input.book,
        name: input.name,
      })
      .eq("id", groupId);
    if (error) throw error;
  },

  async deleteGroup(groupId: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.groups = db.groups.filter((item) => item.id !== groupId);
      db.members = db.members.filter((item) => item.groupId !== groupId);
      db.practices = db.practices.filter((item) => item.groupId !== groupId);
      db.exams = db.exams.filter((item) => item.groupId !== groupId);
      await writeMockDb(db);
      return;
    }

    const client = requireSupabase();
    await client.from("daily_practices").delete().eq("group_id", groupId);
    await client.from("weekly_exams").delete().eq("group_id", groupId);
    await client.from("group_members").delete().eq("group_id", groupId);
    await client.from("study_groups").delete().eq("id", groupId);
  },

  async removeMember(groupId: string, userId: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.members = db.members.filter((item) => !(item.groupId === groupId && item.userId === userId));
      await writeMockDb(db);
      return;
    }
    await requireSupabase().from("group_members").delete().eq("group_id", groupId).eq("user_id", userId);
  },

  async getWordsForDay(book: number, day: number) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      return db.words.filter((item) => item.book === book && item.day === day);
    }
    const { data } = await requireSupabase().from("words").select("*").eq("book", book).eq("day", day).order("english");
    return (
      data?.map((word) => ({
        id: word.id,
        english: word.english,
        arabic: word.arabic,
        sentence: word.sentence,
        englishMeaning: word.englishmeaning,
        imageUrl: word.image_url,
        day: word.day,
        book: word.book,
      })) ?? []
    );
  },

  async getWordsForWeek(book: number, week: number) {
    const startDay = (week - 1) * 7 + 1;
    const endDay = week * 7;
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      return db.words.filter((item) => item.book === book && item.day >= startDay && item.day <= endDay);
    }
    const { data } = await requireSupabase()
      .from("words")
      .select("*")
      .eq("book", book)
      .gte("day", startDay)
      .lte("day", endDay)
      .order("day");
    return (
      data?.map((word) => ({
        id: word.id,
        english: word.english,
        arabic: word.arabic,
        sentence: word.sentence,
        englishMeaning: word.englishmeaning,
        imageUrl: word.image_url,
        day: word.day,
        book: word.book,
      })) ?? []
    );
  },

  async listWords(book?: number) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      return db.words.filter((item) => (book ? item.book === book : true));
    }
    const query = requireSupabase().from("words").select("*").order("day");
    const { data } = book ? await query.eq("book", book) : await query;
    return (
      data?.map((word) => ({
        id: word.id,
        english: word.english,
        arabic: word.arabic,
        sentence: word.sentence,
        englishMeaning: word.englishmeaning,
        imageUrl: word.image_url,
        day: word.day,
        book: word.book,
      })) ?? []
    );
  },

  async saveWord(input: UpsertWordInput) {
    const payload: Word = {
      id: input.id ?? uid("word"),
      english: input.english.trim(),
      arabic: input.arabic.trim(),
      sentence: input.sentence.trim(),
      englishMeaning: input.englishMeaning.trim(),
      imageUrl: input.imageUrl ?? null,
      day: input.day,
      book: input.book,
    };
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const exists = db.words.some((item) => item.id === payload.id);
      db.words = exists ? db.words.map((item) => (item.id === payload.id ? payload : item)) : [payload, ...db.words];
      await writeMockDb(db);
      return payload;
    }
    const { data, error } = await requireSupabase()
      .from("words")
      .upsert({
        id: payload.id,
        english: payload.english,
        arabic: payload.arabic,
        sentence: payload.sentence,
        englishmeaning: payload.englishMeaning,
        image_url: payload.imageUrl,
        day: payload.day,
        book: payload.book,
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      english: data.english,
      arabic: data.arabic,
      sentence: data.sentence,
      englishMeaning: data.englishmeaning,
      imageUrl: data.image_url,
      day: data.day,
      book: data.book,
    };
  },

  async deleteWord(id: string) {
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      db.words = db.words.filter((item) => item.id !== id);
      await writeMockDb(db);
      return;
    }
    await requireSupabase().from("words").delete().eq("id", id);
  },

  async upsertDailyPractice(userId: string, groupId: string, book: number, day: number, score: number) {
    const timestamp = new Date().toISOString();
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const previous = db.practices.find(
        (item) => item.userId === userId && item.groupId === groupId && item.book === book && item.day === day,
      );
      if (previous) {
        previous.score = Math.max(previous.score, score);
        previous.updatedAt = timestamp;
      } else {
        db.practices.push({ groupId, userId, book, day, score, completedAt: timestamp, updatedAt: timestamp });
      }
      await writeMockDb(db);
      return;
    }

    const client = requireSupabase();
    const { data: previous } = await client
      .from("daily_practices")
      .select("*")
      .eq("user_id", userId)
      .eq("group_id", groupId)
      .eq("book", book)
      .eq("day", day)
      .maybeSingle();
    const bestScore = previous ? Math.max(previous.score, score) : score;
    await client.from("daily_practices").upsert({
      user_id: userId,
      group_id: groupId,
      book,
      day,
      score: bestScore,
      completed_at: previous?.completed_at ?? timestamp,
      updated_at: timestamp,
    });
  },

  async submitWeeklyExam(userId: string, groupId: string, book: number, week: number, score: number) {
    const timestamp = new Date().toISOString();
    if (!isSupabaseEnabled()) {
      const db = await readMockDb();
      const previous = db.exams.find(
        (item) => item.userId === userId && item.groupId === groupId && item.book === book && item.week === week,
      );
      if (previous) {
        if (previous.attemptCount >= 3) throw new Error("No attempts remaining.");
        previous.attemptCount += 1;
        previous.score = Math.max(previous.score, score);
        previous.lastSubmittedAt = timestamp;
      } else {
        db.exams.push({ groupId, userId, book, week, score, attemptCount: 1, lastSubmittedAt: timestamp });
      }
      await writeMockDb(db);
      return;
    }

    const client = requireSupabase();
    const { data: previous } = await client
      .from("weekly_exams")
      .select("*")
      .eq("user_id", userId)
      .eq("group_id", groupId)
      .eq("book", book)
      .eq("week", week)
      .maybeSingle();
    if (previous && previous.attempt_count >= 3) throw new Error("No attempts remaining.");
    await client.from("weekly_exams").upsert({
      user_id: userId,
      group_id: groupId,
      book,
      week,
      score: previous ? Math.max(previous.score, score) : score,
      attempt_count: previous ? previous.attempt_count + 1 : 1,
      last_submitted_at: timestamp,
    });
  },
};
