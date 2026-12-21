-- ============================================================================
-- International Student Service Platform (ISSP) - CampusPilot AI
-- Authoritative MySQL 8.0 3NF Relational Schema DDL
-- Engine: InnoDB | Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- Synchronized with Django 5 migrations in backend/apps/*/migrations/
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `issp_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `issp_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- 1. ACCOUNTS & AUDIT
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `accounts_user` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `password` VARCHAR(128) NOT NULL,
  `last_login` DATETIME(6) NULL,
  `is_superuser` TINYINT(1) NOT NULL DEFAULT 0,
  `username` VARCHAR(150) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `full_name` VARCHAR(150) NOT NULL DEFAULT '',
  `student_id` VARCHAR(64) NULL,
  `nationality` VARCHAR(100) NOT NULL DEFAULT '',
  `university` VARCHAR(180) NOT NULL DEFAULT '',
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `role` VARCHAR(16) NOT NULL DEFAULT 'STUDENT',
  `avatar_url` VARCHAR(500) NOT NULL DEFAULT '',
  `bio` TEXT NOT NULL,
  `can_access_sensitive_docs` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `is_staff` TINYINT(1) NOT NULL DEFAULT 0,
  `date_joined` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_accounts_user_username` (`username`),
  UNIQUE KEY `uq_accounts_user_email` (`email`),
  UNIQUE KEY `uq_accounts_user_student_id` (`student_id`),
  KEY `idx_accounts_user_role_active` (`role`, `is_active`),
  CONSTRAINT `chk_accounts_user_role` CHECK (`role` IN ('STUDENT', 'ADMIN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `accounts_admin_audit_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `actor_id` BIGINT NULL,
  `action` VARCHAR(64) NOT NULL,
  `entity_type` VARCHAR(64) NOT NULL,
  `entity_id` VARCHAR(64) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `ip_address` VARCHAR(45) NULL,
  `metadata` JSON NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_audit_actor_created` (`actor_id`, `created_at`),
  KEY `idx_audit_entity` (`entity_type`, `entity_id`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. SERVICE DIRECTORY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `services_category` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `description` TEXT NOT NULL,
  `icon` VARCHAR(64) NOT NULL DEFAULT 'compass',
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_services_category_name` (`name`),
  UNIQUE KEY `uq_services_category_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `services_service` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `category_id` BIGINT NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `slug` VARCHAR(200) NOT NULL,
  `summary` VARCHAR(320) NOT NULL DEFAULT '',
  `description` LONGTEXT NOT NULL,
  `eligibility` TEXT NOT NULL,
  `required_documents` TEXT NOT NULL,
  `office_location` VARCHAR(200) NOT NULL DEFAULT '',
  `contact_email` VARCHAR(254) NOT NULL DEFAULT '',
  `contact_phone` VARCHAR(60) NOT NULL DEFAULT '',
  `availability_hours` VARCHAR(180) NOT NULL DEFAULT '',
  `processing_time` VARCHAR(120) NOT NULL DEFAULT '',
  `external_url` VARCHAR(500) NOT NULL DEFAULT '',
  `cover_image_url` VARCHAR(500) NOT NULL DEFAULT '',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_id` BIGINT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_services_service_slug` (`slug`),
  KEY `idx_services_category_active` (`category_id`, `is_active`),
  KEY `idx_services_featured` (`is_featured`, `is_active`),
  CONSTRAINT `fk_service_category` FOREIGN KEY (`category_id`)
    REFERENCES `services_category` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_service_created_by` FOREIGN KEY (`created_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. SERVICE REQUESTS & WORKFLOW HISTORY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `requests_service_request` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference_code` VARCHAR(32) NOT NULL,
  `student_id` BIGINT NOT NULL,
  `service_id` BIGINT NULL,
  `category_id` BIGINT NOT NULL,
  `assigned_to_id` BIGINT NULL,
  `subject` VARCHAR(180) NOT NULL,
  `description` LONGTEXT NOT NULL,
  `priority` VARCHAR(16) NOT NULL DEFAULT 'NORMAL',
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  `admin_remarks` TEXT NOT NULL,
  `submitted_via` VARCHAR(20) NOT NULL DEFAULT 'PORTAL',
  `idempotency_key` VARCHAR(100) NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_request_reference_code` (`reference_code`),
  UNIQUE KEY `uq_request_student_idempotency` (`student_id`, `idempotency_key`),
  KEY `idx_req_student_status` (`student_id`, `status`),
  KEY `idx_req_status_created` (`status`, `created_at`),
  KEY `idx_req_category` (`category_id`),
  CONSTRAINT `fk_request_student` FOREIGN KEY (`student_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_request_service` FOREIGN KEY (`service_id`)
    REFERENCES `services_service` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_request_category` FOREIGN KEY (`category_id`)
    REFERENCES `services_category` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_request_assigned_to` FOREIGN KEY (`assigned_to_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_request_status` CHECK (`status` IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED')),
  CONSTRAINT `chk_request_priority` CHECK (`priority` IN ('LOW', 'NORMAL', 'HIGH', 'URGENT'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `requests_attachment` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `request_id` BIGINT NOT NULL,
  `uploaded_by_id` BIGINT NULL,
  `file` VARCHAR(500) NOT NULL,
  `original_name` VARCHAR(255) NOT NULL,
  `file_size` INT UNSIGNED NOT NULL DEFAULT 0,
  `content_type` VARCHAR(120) NOT NULL DEFAULT '',
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_attachment_request` (`request_id`),
  CONSTRAINT `fk_attachment_request` FOREIGN KEY (`request_id`)
    REFERENCES `requests_service_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_attachment_uploaded_by` FOREIGN KEY (`uploaded_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `requests_status_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `request_id` BIGINT NOT NULL,
  `changed_by_id` BIGINT NULL,
  `from_status` VARCHAR(20) NOT NULL DEFAULT '',
  `to_status` VARCHAR(20) NOT NULL,
  `remark` TEXT NOT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_status_log_request_created` (`request_id`, `created_at`),
  CONSTRAINT `fk_status_log_request` FOREIGN KEY (`request_id`)
    REFERENCES `requests_service_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_status_log_changed_by` FOREIGN KEY (`changed_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `requests_comment` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `request_id` BIGINT NOT NULL,
  `author_id` BIGINT NULL,
  `body` TEXT NOT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_comment_request_created` (`request_id`, `created_at`),
  CONSTRAINT `fk_comment_request` FOREIGN KEY (`request_id`)
    REFERENCES `requests_service_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_author` FOREIGN KEY (`author_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. ANNOUNCEMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `announcements_announcement` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL,
  `summary` VARCHAR(320) NOT NULL DEFAULT '',
  `body` LONGTEXT NOT NULL,
  `priority` VARCHAR(16) NOT NULL DEFAULT 'NORMAL',
  `status` VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  `is_pinned` TINYINT(1) NOT NULL DEFAULT 0,
  `publish_at` DATETIME(6) NULL,
  `author_id` BIGINT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_announcement_stat_pin` (`status`, `is_pinned`, `publish_at`),
  KEY `idx_announcement_priority` (`priority`),
  CONSTRAINT `fk_announcement_author` FOREIGN KEY (`author_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_announcement_priority` CHECK (`priority` IN ('NORMAL', 'IMPORTANT', 'URGENT')),
  CONSTRAINT `chk_announcement_status` CHECK (`status` IN ('DRAFT', 'PUBLISHED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications_notification` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `recipient_id` BIGINT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `notification_type` VARCHAR(32) NOT NULL DEFAULT 'SYSTEM',
  `link_url` VARCHAR(300) NOT NULL DEFAULT '',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `read_at` DATETIME(6) NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_notification_rec_read` (`recipient_id`, `is_read`, `created_at`),
  CONSTRAINT `fk_notification_recipient` FOREIGN KEY (`recipient_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications_support_message` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `student_id` BIGINT NOT NULL,
  `sender_id` BIGINT NULL,
  `is_from_staff` TINYINT(1) NOT NULL DEFAULT 0,
  `message_type` VARCHAR(16) NOT NULL DEFAULT 'text',
  `body` TEXT NOT NULL,
  `attachment` VARCHAR(500) NULL,
  `attachment_name` VARCHAR(255) NOT NULL DEFAULT '',
  `attachment_size` INT UNSIGNED NOT NULL DEFAULT 0,
  `mime_type` VARCHAR(120) NOT NULL DEFAULT '',
  `voice_duration` INT UNSIGNED NOT NULL DEFAULT 0,
  `sticker_id` VARCHAR(64) NOT NULL DEFAULT '',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `expires_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_supmsg_stu_exp_dt` (`student_id`, `expires_at`, `created_at`),
  KEY `idx_supmsg_stu_unread` (`student_id`, `is_from_staff`, `is_read`),
  CONSTRAINT `fk_supmsg_student` FOREIGN KEY (`student_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_supmsg_sender` FOREIGN KEY (`sender_id`) REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. KNOWLEDGE BASE, FAQ & PLATFORM SETTINGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `kb_faq` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `category_id` BIGINT NOT NULL,
  `question` VARCHAR(300) NOT NULL,
  `answer` LONGTEXT NOT NULL,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `view_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_by_id` BIGINT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_faq_category_published` (`category_id`, `is_published`),
  CONSTRAINT `fk_faq_category` FOREIGN KEY (`category_id`)
    REFERENCES `services_category` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_faq_created_by` FOREIGN KEY (`created_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `kb_article` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `category_id` BIGINT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(220) NOT NULL,
  `summary` VARCHAR(320) NOT NULL DEFAULT '',
  `body` LONGTEXT NOT NULL,
  `tags` VARCHAR(255) NOT NULL DEFAULT '',
  `status` VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  `view_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `author_id` BIGINT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kb_article_slug` (`slug`),
  KEY `idx_kb_article_cat_status` (`category_id`, `status`),
  CONSTRAINT `fk_kb_article_category` FOREIGN KEY (`category_id`)
    REFERENCES `services_category` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_kb_article_author` FOREIGN KEY (`author_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_kb_article_status` CHECK (`status` IN ('DRAFT', 'PUBLISHED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `kb_platform_setting` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `key` VARCHAR(100) NOT NULL,
  `value` TEXT NOT NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `is_public` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_by_id` BIGINT NULL,
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kb_platform_setting_key` (`key`),
  CONSTRAINT `fk_setting_updated_by` FOREIGN KEY (`updated_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. INTERNATIONAL STUDENT PROFILE & SECURE DOCUMENT MANAGEMENT
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sp_student_profile` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `profile_photo` VARCHAR(500) NULL,
  `full_legal_name` VARCHAR(180) NOT NULL DEFAULT '',
  `first_name` VARCHAR(80) NOT NULL DEFAULT '',
  `middle_name` VARCHAR(80) NOT NULL DEFAULT '',
  `last_name` VARCHAR(80) NOT NULL DEFAULT '',
  `chinese_name` VARCHAR(80) NOT NULL DEFAULT '',
  `gender` VARCHAR(24) NOT NULL DEFAULT '',
  `date_of_birth` DATE NULL,
  `nationality` VARCHAR(100) NOT NULL DEFAULT '',
  `country_of_birth` VARCHAR(100) NOT NULL DEFAULT '',
  `place_of_birth` VARCHAR(120) NOT NULL DEFAULT '',
  `marital_status` VARCHAR(16) NOT NULL DEFAULT '',
  `preferred_language` VARCHAR(40) NOT NULL DEFAULT 'English',
  `alternative_email` VARCHAR(254) NOT NULL DEFAULT '',
  `phone_country_code` VARCHAR(12) NOT NULL DEFAULT '+86',
  `primary_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `alternative_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `wechat_id` VARCHAR(80) NOT NULL DEFAULT '',
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_profile_user` (`user_id`),
  CONSTRAINT `fk_sp_profile_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_passport_info` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `passport_number` VARCHAR(64) NOT NULL DEFAULT '',
  `passport_type` VARCHAR(20) NOT NULL DEFAULT 'ORDINARY',
  `issuing_country` VARCHAR(100) NOT NULL DEFAULT '',
  `place_of_issue` VARCHAR(120) NOT NULL DEFAULT '',
  `issue_date` DATE NULL,
  `expiration_date` DATE NULL,
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_passport_user` (`user_id`),
  CONSTRAINT `fk_sp_passport_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_visa_info` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `visa_category` VARCHAR(16) NOT NULL DEFAULT 'X1',
  `visa_number` VARCHAR(64) NOT NULL DEFAULT '',
  `visa_issue_date` DATE NULL,
  `visa_expiration_date` DATE NULL,
  `entry_date` DATE NULL,
  `permitted_entries` VARCHAR(32) NOT NULL DEFAULT '',
  `residence_permit_number` VARCHAR(64) NOT NULL DEFAULT '',
  `residence_permit_issue_date` DATE NULL,
  `residence_permit_expiration_date` DATE NULL,
  `current_immigration_status` VARCHAR(80) NOT NULL DEFAULT '',
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_visa_user` (`user_id`),
  CONSTRAINT `fk_sp_visa_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_student_address` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `address_type` VARCHAR(24) NOT NULL,
  `country` VARCHAR(100) NOT NULL DEFAULT '',
  `province_or_state` VARCHAR(120) NOT NULL DEFAULT '',
  `city` VARCHAR(120) NOT NULL DEFAULT '',
  `district` VARCHAR(120) NOT NULL DEFAULT '',
  `street` VARCHAR(255) NOT NULL DEFAULT '',
  `building_name` VARCHAR(120) NOT NULL DEFAULT '',
  `apartment_or_room` VARCHAR(80) NOT NULL DEFAULT '',
  `dormitory_name` VARCHAR(120) NOT NULL DEFAULT '',
  `postal_code` VARCHAR(32) NOT NULL DEFAULT '',
  `full_address` TEXT NOT NULL,
  `registration_status` VARCHAR(40) NOT NULL DEFAULT '',
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_user_address_type` (`user_id`, `address_type`),
  CONSTRAINT `fk_sp_address_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_emergency_contact` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `relationship` VARCHAR(64) NOT NULL,
  `country` VARCHAR(100) NOT NULL DEFAULT '',
  `phone_country_code` VARCHAR(12) NOT NULL DEFAULT '+86',
  `primary_phone` VARCHAR(40) NOT NULL,
  `alternative_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `email` VARCHAR(254) NOT NULL DEFAULT '',
  `full_address` TEXT NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_sp_ec_user` (`user_id`),
  CONSTRAINT `fk_sp_ec_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_academic_info` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `university_name` VARCHAR(180) NOT NULL DEFAULT '',
  `university_student_id` VARCHAR(64) NOT NULL DEFAULT '',
  `college_or_school` VARCHAR(180) NOT NULL DEFAULT '',
  `department` VARCHAR(180) NOT NULL DEFAULT '',
  `major` VARCHAR(180) NOT NULL DEFAULT '',
  `degree_level` VARCHAR(64) NOT NULL DEFAULT '',
  `program_name` VARCHAR(180) NOT NULL DEFAULT '',
  `study_language` VARCHAR(60) NOT NULL DEFAULT 'English',
  `enrollment_year` SMALLINT UNSIGNED NULL,
  `expected_graduation_year` SMALLINT UNSIGNED NULL,
  `current_academic_year` VARCHAR(32) NOT NULL DEFAULT '',
  `current_semester` VARCHAR(32) NOT NULL DEFAULT '',
  `academic_status` VARCHAR(40) NOT NULL DEFAULT 'Active',
  `supervisor_name` VARCHAR(150) NOT NULL DEFAULT '',
  `supervisor_email` VARCHAR(254) NOT NULL DEFAULT '',
  `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_academic_user` (`user_id`),
  CONSTRAINT `fk_sp_academic_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_accommodation_info` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `arrival_date` DATE NULL,
  `arrival_airport` VARCHAR(120) NOT NULL DEFAULT '',
  `flight_number` VARCHAR(40) NOT NULL DEFAULT '',
  `arrival_time` VARCHAR(40) NOT NULL DEFAULT '',
  `accommodation_type` VARCHAR(60) NOT NULL DEFAULT 'On-Campus Dormitory',
  `dorm_or_apartment_name` VARCHAR(150) NOT NULL DEFAULT '',
  `building_number` VARCHAR(40) NOT NULL DEFAULT '',
  `room_number` VARCHAR(40) NOT NULL DEFAULT '',
  `accommodation_address` TEXT NOT NULL,
  `check_in_date` DATE NULL,
  `local_contact_number` VARCHAR(40) NOT NULL DEFAULT '',
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_accommodation_user` (`user_id`),
  CONSTRAINT `fk_sp_accommodation_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_insurance_info` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `provider` VARCHAR(160) NOT NULL DEFAULT '',
  `policy_number` VARCHAR(80) NOT NULL DEFAULT '',
  `start_date` DATE NULL,
  `expiration_date` DATE NULL,
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_insurance_user` (`user_id`),
  CONSTRAINT `fk_sp_insurance_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_student_document` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `category` VARCHAR(32) NOT NULL,
  `title` VARCHAR(180) NOT NULL DEFAULT '',
  `file` VARCHAR(500) NOT NULL,
  `original_name` VARCHAR(255) NOT NULL,
  `file_size` INT UNSIGNED NOT NULL DEFAULT 0,
  `content_type` VARCHAR(120) NOT NULL DEFAULT '',
  `checksum_sha256` VARCHAR(64) NOT NULL DEFAULT '',
  `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING_VERIFICATION',
  `rejection_reason` TEXT NOT NULL,
  `expiration_date` DATE NULL,
  `is_current` TINYINT(1) NOT NULL DEFAULT 1,
  `uploaded_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_sp_doc_user_cat_cur` (`user_id`, `category`, `is_current`),
  KEY `idx_sp_doc_status` (`status`),
  CONSTRAINT `fk_sp_doc_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_document_verification` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `document_id` BIGINT NOT NULL,
  `reviewer_id` BIGINT NULL,
  `status` VARCHAR(24) NOT NULL,
  `reason` TEXT NOT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_sp_doc_ver_doc` (`document_id`),
  CONSTRAINT `fk_sp_doc_ver_doc` FOREIGN KEY (`document_id`) REFERENCES `sp_student_document` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sp_doc_ver_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_profile_change_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `changed_by_id` BIGINT NULL,
  `section` VARCHAR(64) NOT NULL,
  `summary` VARCHAR(255) NOT NULL,
  `changed_fields` JSON NOT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `idx_sp_changelog_user_dt` (`user_id`, `created_at`),
  CONSTRAINT `fk_sp_changelog_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sp_changelog_by` FOREIGN KEY (`changed_by_id`) REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sp_expiration_reminder_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `doc_type` VARCHAR(40) NOT NULL,
  `days_threshold` SMALLINT UNSIGNED NOT NULL,
  `expiration_date` DATE NOT NULL,
  `sent_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_reminder_dedup` (`user_id`, `doc_type`, `days_threshold`, `expiration_date`),
  CONSTRAINT `fk_sp_reminder_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
