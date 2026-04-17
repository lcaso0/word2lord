export type AccountType = "student" | "teacher" | "admin" | "self";

export type SessionUser = {
  id: string;
  email: string;
};

export type AppProfile = {
  id: string;
  email: string;
  fullName: string;
  accountType: AccountType | null;
  avatarUrl: string | null;
  isAdmin: boolean;
};

export type UpdateProfileInput = {
  fullName: string;
  accountType: AccountType;
  avatarUrl: string | null;
};

export type Word = {
  id: string;
  english: string;
  arabic: string;
  sentence: string;
  englishMeaning: string;
  imageUrl: string | null;
  day: number;
  book: number;
};

export type StudyGroup = {
  id: string;
  name: string;
  code: string;
  ownerId: string;
  book: number;
  startDate: string;
  endDate: string;
  createdAt: string;
};

export type GroupMember = {
  groupId: string;
  userId: string;
  joinedAt: string;
  profile?: AppProfile;
};

export type DailyPracticeRecord = {
  groupId: string;
  userId: string;
  book: number;
  day: number;
  score: number;
  completedAt: string;
  updatedAt: string;
};

export type WeeklyExamRecord = {
  groupId: string;
  userId: string;
  book: number;
  week: number;
  score: number;
  attemptCount: number;
  lastSubmittedAt: string;
};

export type BookAccess = {
  userId: string;
  book: number;
  unlockedAt: string;
};

export type TeacherGroupDetails = {
  group: StudyGroup;
  members: AppProfile[];
  practices: DailyPracticeRecord[];
  exams: WeeklyExamRecord[];
};

export type StudentSnapshot = {
  membership: GroupMember | null;
  group: StudyGroup | null;
  members: AppProfile[];
  practices: DailyPracticeRecord[];
  exams: WeeklyExamRecord[];
  bookAccess: BookAccess[];
};

export type ChoiceQuestion = {
  id: string;
  kind: "choice";
  prompt: string;
  helper?: string;
  imageUrl?: string | null;
  choices: string[];
  answer: string;
};

export type ArrangeLettersQuestion = {
  id: string;
  kind: "arrange_letters";
  prompt: string;
  helper: string;
  answerTokens: string[];
};

export type ArrangeSentenceQuestion = {
  id: string;
  kind: "arrange_sentence";
  prompt: string;
  answerTokens: string[];
};

export type TypeWordQuestion = {
  id: string;
  kind: "type_word";
  prompt: string;
  helper: string;
  answer: string;
};

export type QuizQuestion =
  | ChoiceQuestion
  | ArrangeLettersQuestion
  | ArrangeSentenceQuestion
  | TypeWordQuestion;

export type CreateGroupInput = {
  name: string;
  book: number;
  startDate: string;
  endDate: string;
};

export type UpsertWordInput = {
  id?: string;
  english: string;
  arabic: string;
  sentence: string;
  englishMeaning: string;
  imageUrl?: string | null;
  day: number;
  book: number;
};
