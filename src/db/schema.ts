import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    // 분류할 때 Claude에게 주는 힌트
    description: text("description").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("categories_user_name_idx").on(t.userId, t.name)],
);

export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    source: text("source").notNull(), // "TechCrunch" | "The Verge"
    url: text("url").notNull(),
    originalTitle: text("original_title").notNull(),
    author: text("author"), // 원문 기사 작성자 (피드에 없으면 null)
    // processedAt이 null인 동안에는 원문 제목과 원문 요약이 임시로 들어 있다
    titleKo: text("title_ko").notNull(),
    summaryKo: text("summary_ko").notNull(),
    content: text("content"), // 피드가 제공한 본문 텍스트. Claude가 번역·요약·분류할 때 쓴다
    publishedAt: timestamp("published_at", { withTimezone: true }),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    // Claude 처리 상태. 완료 시각이 있는 기사만 화면에 보여준다
    processedAt: timestamp("processed_at", { withTimezone: true }),
    claimedAt: timestamp("claimed_at", { withTimezone: true }), // 처리 중인 요청이 선점한 시각
    attempts: integer("attempts").notNull().default(0),
    notionPageUrl: text("notion_page_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("articles_user_url_idx").on(t.userId, t.url),
    index("articles_user_published_idx").on(t.userId, t.publishedAt),
  ],
);

export type Category = typeof categories.$inferSelect;
export type Article = typeof articles.$inferSelect;
