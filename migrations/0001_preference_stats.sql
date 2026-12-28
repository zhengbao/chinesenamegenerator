CREATE TABLE IF NOT EXISTS preference_counts (
  category TEXT NOT NULL,
  item_key TEXT NOT NULL,
  item_meta TEXT,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (category, item_key)
);
CREATE INDEX IF NOT EXISTS idx_pref_cat_count ON preference_counts(category, count DESC);

CREATE TABLE IF NOT EXISTS daily_stats (
  stat_date TEXT NOT NULL,
  category TEXT NOT NULL,
  item_key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (stat_date, category, item_key)
);
CREATE INDEX IF NOT EXISTS idx_daily_date_cat ON daily_stats(stat_date, category, count DESC);
