export interface VisitedExhibitDetail {
  id: number;
  name: string;
  zone: string;
  visitedAt: string | null;
  durationSeconds: number | null;
  emoji?: string;
  mediaClicked?: {
    audio: boolean;
    video: boolean;
    visual: boolean;
    interactive: boolean;
  };
}

export interface SessionAnalytics {
  sessionId: number;
  userId: number;
  visitDate: string;
  checkInAt: string;
  checkOutAt: string | null;
  isCompleted: boolean;
  totalDurationSeconds: number;
  totalExhibitsVisited: number;
  favoriteMedia: string | null;
  preTestScore: number | null;
  postTestScore: number | null;
  knowledgeGain: number | null;
  eisScore: EisScore | null;
  eisPreview: { score: number; grade: EisScore["grade"] } | null;
  visitedExhibits: VisitedExhibitDetail[];
  mediaEngagement: {
    audioCount: number;
    videoCount: number;
    infographicCount: number;
    labCount: number;
  };
}

interface EisVisitHistory {
  id: number;
  visitDate: string;
  checkInAt: string;
  checkOutAt?: string | null;
  interactions: { exhibit?: { name: string } }[];
  retentionSchedules: { quizType: string; status: "PENDING" | "SENT" | "COMPLETED" | "EXPIRED" }[];
  eis?: Pick<EisScore, "finalEisScore" | "preZooScore" | "postZooScore" | "retention1wScore" | "retention1mScore" | "grade"> | null;
}

export interface EisScore {
  userId: number;
  sessionId: number | null;
  preZooScore: number;
  postZooScore: number;
  knowledgeGainScore: number;
  totalDurationSeconds: number;
  totalExhibitsVisited: number;
  engagementScore: number;
  retention1wScore: number | null;
  retention1mScore: number | null;
  retentionScore: number;
  finalEisScore: number;
  grade: "S" | "A" | "B" | "C" | "D";
  badge: string;
  favoriteMedia?: string | null;
  calculatedAt?: string | null;
  user?: {
    id: number;
    name: string;
    email: string;
    age: number;
    ageCategory: "CHILD" | "TEEN" | "ADULT";
    registeredAt: string;
    historyPage?: number;
    totalVisits?: number;
    visitSessions: EisVisitHistory[];
  };
}

export type EisProfile = EisScore | (
  Pick<EisScore, "userId" | "user"> & {
    [Key in Exclude<keyof EisScore, "userId" | "user">]: null;
  }
);
