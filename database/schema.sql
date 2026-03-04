-- ============================================
-- 匿名秘密时光胶囊 - 数据库完整表结构
-- ============================================

CREATE DATABASE IF NOT EXISTS time_capsule 
DEFAULT CHARACTER SET utf8mb4 
DEFAULT COLLATE utf8mb4_unicode_ci;

USE time_capsule;

-- ============================================
-- 1. 秘密表
-- ============================================
CREATE TABLE IF NOT EXISTS secrets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '自增 ID',
    secret_id VARCHAR(32) UNIQUE NOT NULL COMMENT '秘密唯一标识',
    anonymous_id VARCHAR(64) NOT NULL COMMENT '发布者匿名 ID',
    content TEXT NOT NULL COMMENT '秘密内容',
    content_hash VARCHAR(64) NOT NULL COMMENT '内容哈希（防篡改）',
    
    -- 时间相关
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    publish_at DATETIME NOT NULL COMMENT '计划公开时间',
    expires_at DATETIME NOT NULL COMMENT '到期删除时间',
    
    -- 状态：0-待公开 1-已公开 2-已删除 3-已隐藏（违规）
    status TINYINT NOT NULL DEFAULT 0 COMMENT '状态',
    
    -- 展示时长：1-1 天 7-7 天
    display_duration TINYINT NOT NULL COMMENT '展示时长',
    
    -- 统计
    view_count INT DEFAULT 0 COMMENT '查看次数',
    comment_count INT DEFAULT 0 COMMENT '评论数量',
    share_count INT DEFAULT 0 COMMENT '转发次数',
    
    -- 索引
    INDEX idx_anonymous_id (anonymous_id),
    INDEX idx_status (status),
    INDEX idx_publish_at (publish_at),
    INDEX idx_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='秘密表';

-- ============================================
-- 2. 评论表
-- ============================================
CREATE TABLE IF NOT EXISTS comments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    comment_id VARCHAR(32) UNIQUE NOT NULL,
    secret_id VARCHAR(32) NOT NULL,
    anonymous_id VARCHAR(64) NOT NULL,
    content TEXT NOT NULL,
    content_hash VARCHAR(64) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status TINYINT NOT NULL DEFAULT 0 COMMENT '0-正常 1-已删除 2-已隐藏',
    
    INDEX idx_secret_id (secret_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论表';

-- ============================================
-- 3. 敏感词表
-- ============================================
CREATE TABLE IF NOT EXISTS sensitive_words (
    id INT AUTO_INCREMENT PRIMARY KEY,
    word VARCHAR(100) NOT NULL UNIQUE,
    type TINYINT NOT NULL DEFAULT 1 COMMENT '1-违法 2-色情 3-暴力 4-广告',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 初始化敏感词示例
INSERT INTO sensitive_words (word, type) VALUES 
('违法', 1), ('色情', 2), ('暴力', 3), ('赌博', 1),
('微信', 4), ('QQ', 4), ('电话', 4)
ON DUPLICATE KEY UPDATE word=word;

-- ============================================
-- 4. 管理员操作日志
-- ============================================
CREATE TABLE IF NOT EXISTS admin_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(32) NOT NULL,
    action VARCHAR(50) NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_id VARCHAR(32) NOT NULL,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
