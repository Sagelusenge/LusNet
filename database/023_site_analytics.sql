CREATE TABLE IF NOT EXISTS site_analytics_events (
  event_id CHAR(36) PRIMARY KEY,
  event_type VARCHAR(24) NOT NULL,
  page VARCHAR(20) NOT NULL,
  target VARCHAR(24) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX analytics_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
