CREATE DATABASE IF NOT EXISTS rate_limiter;
USE rate_limiter;

CREATE TABLE IF NOT EXISTS api_keys (
    id INT AUTO_INCREMENT PRIMARY KEY,
    api_key VARCHAR(255) NOT NULL UNIQUE,
    plan ENUM('basic', 'premium') NOT NULL DEFAULT 'basic',
    limit_per_minute INT NOT NULL,
    limit_per_day INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(150) UNIQUE,
    password_hash VARCHAR(255),  -- optional (for login)
    role ENUM('admin', 'user') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add a foreign key to link API keys to users
ALTER TABLE api_keys
ADD COLUMN user_id INT,
ADD CONSTRAINT fk_api_keys_user
  FOREIGN KEY (user_id) REFERENCES users(id)
  ON DELETE SET NULL
  ON UPDATE CASCADE;



-- mysql -u viswa -p

-- USE rate_limiter;

-- INSERT INTO api_keys (api_key, plan, limit_per_minute, limit_per_day)
-- VALUES
--   ('1234567890abcdef', 'basic', 10, 1000),
--   ('abcdef1234567890', 'premium', 100, 10000);
