-- Cloudflare D1 数据库初始化脚本（可幂等重复执行）
-- 使用方式：在 Cloudflare Dashboard -> Storage & Databases -> D1 SQL Database
-- 进入 garden-db -> Console，粘贴下方全部 SQL 并点击 Execute。

-- 1. 页面与文章访问量 / 点赞统计表
-- 约定：全站总浏览量使用 slug = 'site:total'，文章页使用 slug = 'blog/<文章ID>'
CREATE TABLE IF NOT EXISTS page_stats (
  slug TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. 联系表单留言表（配合蜜罐字段防机器人提交）
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. 按时间倒序查询留言的索引
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON contact_messages (created_at DESC);
