export type Entry = {
  id: string;
  category: string;
  title: string;
  genre: string | null;
  totalPages: number | null;
  status: string;
  consumedOn: string | null;
  ratings: { userId: string; rating: string; comment: string | null }[];
  goals: { id: string; pagesTarget: number; pagesRead: number; deadline: string; completedAt: string | null }[];
};
