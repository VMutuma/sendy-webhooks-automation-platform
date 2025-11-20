-- Create Database
CREATE DATABASE IF NOT EXISTS sendy_beem_automation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sendy_beem_automation;

-- Brands Table
CREATE TABLE brands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    sendy_url VARCHAR(500) NOT NULL,
    sendy_api_key VARCHAR(255),
    webhook_secret VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_slug (slug),
    INDEX idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Rules Table
CREATE TABLE rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    brand_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_enabled BOOLEAN DEFAULT TRUE,
    trigger_type ENUM('subscription', 'unsubscription', 'autoresponder_sent', 'campaign_sent') NOT NULL,
    trigger_config JSON,
    conditions JSON,
    actions JSON,
    priority INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE,
    INDEX idx_brand_enabled (brand_id, is_enabled),
    INDEX idx_trigger_type (trigger_type),
    INDEX idx_priority (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Execution Logs Table
CREATE TABLE execution_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rule_id INT NOT NULL,
    brand_id INT NOT NULL,
    triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    subscriber_email VARCHAR(255),
    subscriber_phone VARCHAR(50),
    subscriber_name VARCHAR(255),
    action_type VARCHAR(50),
    status ENUM('pending', 'queued', 'sent', 'delivered', 'failed', 'bounced') DEFAULT 'pending',
    beem_message_id VARCHAR(255),
    message_content TEXT,
    response_data JSON,
    error_message TEXT,
    retry_count INT DEFAULT 0,
    cost_amount DECIMAL(10, 4),
    FOREIGN KEY (rule_id) REFERENCES rules(id) ON DELETE CASCADE,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE,
    INDEX idx_rule_id (rule_id),
    INDEX idx_brand_id (brand_id),
    INDEX idx_status (status),
    INDEX idx_triggered_at (triggered_at),
    INDEX idx_subscriber_email (subscriber_email),
    INDEX idx_subscriber_phone (subscriber_phone),
    INDEX idx_beem_message_id (beem_message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- SMS Metrics Table
CREATE TABLE sms_metrics (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    log_id BIGINT NOT NULL,
    event_type ENUM('sent', 'delivered', 'clicked', 'bounced', 'failed') NOT NULL,
    event_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSON,
    FOREIGN KEY (log_id) REFERENCES execution_logs(id) ON DELETE CASCADE,
    INDEX idx_log_id (log_id),
    INDEX idx_event_type (event_type),
    INDEX idx_event_timestamp (event_timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Beem Configuration Table
CREATE TABLE beem_config (
    id INT PRIMARY KEY DEFAULT 1,
    api_key TEXT NOT NULL,
    api_secret TEXT NOT NULL,
    sender_name VARCHAR(11),
    base_url VARCHAR(255) DEFAULT 'https://apisms.beem.africa',
    is_active BOOLEAN DEFAULT TRUE,
    last_tested_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Link Tracking Table (for CTR)
CREATE TABLE link_tracking (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tracking_id VARCHAR(50) UNIQUE NOT NULL,
    log_id BIGINT NOT NULL,
    original_url TEXT NOT NULL,
    clicks INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (log_id) REFERENCES execution_logs(id) ON DELETE CASCADE,
    INDEX idx_tracking_id (tracking_id),
    INDEX idx_log_id (log_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;