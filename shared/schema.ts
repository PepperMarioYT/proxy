import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const proxyRequests = pgTable("proxy_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  url: text("url").notNull(),
  userAgent: text("user_agent"),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const proxySettings = pgTable("proxy_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  blockAds: boolean("block_ads").default(true),
  javascriptEnabled: boolean("javascript_enabled").default(true),
  loadImages: boolean("load_images").default(true),
  proxyServer: text("proxy_server").default("auto"),
});

export const insertProxyRequestSchema = createInsertSchema(proxyRequests).omit({
  id: true,
  timestamp: true,
});

export const insertProxySettingsSchema = createInsertSchema(proxySettings).omit({
  id: true,
});

export type InsertProxyRequest = z.infer<typeof insertProxyRequestSchema>;
export type ProxyRequest = typeof proxyRequests.$inferSelect;
export type InsertProxySettings = z.infer<typeof insertProxySettingsSchema>;
export type ProxySettings = typeof proxySettings.$inferSelect;
