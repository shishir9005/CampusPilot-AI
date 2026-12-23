# Data dictionary (D-1 appendix / D-2 schema reference)

**Revision:** 2026-12-23. Field-by-field reference for the 26 business tables declared in [`database/schema.sql`](../database/schema.sql), plus the two Django call-signalling tables introduced in notifications migration 0004. The SQL-derived definitions state the actual reference DDL types and constraints; the Django models/migrations remain the runtime authority. This is a documentation snapshot, not proof of a live MySQL import. Framework-managed migration, token and permission tables are outside the standalone business DDL. The standalone DDL does not yet include the two call-signalling tables, so use migrations for the current runtime schema; do not import the DDL over migrated data.

Field meaning, type/length and null/default are listed per column. The exact composite keys, foreign keys, indexes and checks follow each table. An empty-string default is written as `''`.

## `accounts_user` — Authentication and role-bearing account

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `password` | Hashed account password | `VARCHAR(128)` | `NOT NULL` |
| `last_login` | Most recent successful sign-in time | `DATETIME(6)` | `NULL` |
| `is_superuser` | Django superuser privilege | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `username` | Username | `VARCHAR(150)` | `NOT NULL` |
| `email` | Email | `VARCHAR(254)` | `NOT NULL` |
| `full_name` | Full name | `VARCHAR(150)` | `NOT NULL DEFAULT ''` |
| `student_id` | Student identifier; FK where declared | `VARCHAR(64)` | `NULL` |
| `nationality` | Nationality | `VARCHAR(100)` | `NOT NULL DEFAULT ''` |
| `university` | University | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `phone` | Phone | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `role` | STUDENT or ADMIN | `VARCHAR(16)` | `NOT NULL DEFAULT 'STUDENT'` |
| `avatar_url` | Avatar url | `VARCHAR(500)` | `NOT NULL DEFAULT ''` |
| `bio` | Bio | `TEXT` | `NOT NULL` |
| `can_access_sensitive_docs` | Sensitive-document access privilege | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `is_active` | Whether record or account is active | `TINYINT(1)` | `NOT NULL DEFAULT 1` |
| `is_staff` | Staff designation | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `date_joined` | Account creation timestamp | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_accounts_user_username` (`username`),
  UNIQUE KEY `uq_accounts_user_email` (`email`),
  UNIQUE KEY `uq_accounts_user_student_id` (`student_id`),
  KEY `idx_accounts_user_role_active` (`role`, `is_active`),
  CONSTRAINT `chk_accounts_user_role` CHECK (`role` IN ('STUDENT', 'ADMIN'))
```

## `accounts_admin_audit_log` — Administrative action history

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `actor_id` | Acting user account | `BIGINT` | `NULL` |
| `action` | Action | `VARCHAR(64)` | `NOT NULL` |
| `entity_type` | Entity type | `VARCHAR(64)` | `NOT NULL` |
| `entity_id` | Entity identifier | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `description` | Description | `TEXT` | `NOT NULL` |
| `ip_address` | Ip address | `VARCHAR(45)` | `NULL` |
| `metadata` | Structured event metadata | `JSON` | `NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_audit_actor_created` (`actor_id`, `created_at`),
  KEY `idx_audit_entity` (`entity_type`, `entity_id`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `services_category` — Service directory category

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `name` | Name | `VARCHAR(120)` | `NOT NULL` |
| `slug` | URL-friendly record identifier | `VARCHAR(140)` | `NOT NULL` |
| `description` | Description | `TEXT` | `NOT NULL` |
| `icon` | Icon | `VARCHAR(64)` | `NOT NULL DEFAULT 'compass'` |
| `sort_order` | Display order | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `is_active` | Whether record or account is active | `TINYINT(1)` | `NOT NULL DEFAULT 1` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_services_category_name` (`name`),
  UNIQUE KEY `uq_services_category_slug` (`slug`)
```

## `services_service` — Individual campus service

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `category_id` | Associated service category identifier | `BIGINT` | `NOT NULL` |
| `title` | Title | `VARCHAR(180)` | `NOT NULL` |
| `slug` | URL-friendly record identifier | `VARCHAR(200)` | `NOT NULL` |
| `summary` | Summary | `VARCHAR(320)` | `NOT NULL DEFAULT ''` |
| `description` | Description | `LONGTEXT` | `NOT NULL` |
| `eligibility` | Eligibility | `TEXT` | `NOT NULL` |
| `required_documents` | Required documents | `TEXT` | `NOT NULL` |
| `office_location` | Office location | `VARCHAR(200)` | `NOT NULL DEFAULT ''` |
| `contact_email` | Contact email | `VARCHAR(254)` | `NOT NULL DEFAULT ''` |
| `contact_phone` | Contact phone | `VARCHAR(60)` | `NOT NULL DEFAULT ''` |
| `availability_hours` | Availability hours | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `processing_time` | Processing time | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `external_url` | External url | `VARCHAR(500)` | `NOT NULL DEFAULT ''` |
| `cover_image_url` | Cover image url | `VARCHAR(500)` | `NOT NULL DEFAULT ''` |
| `is_featured` | Is featured | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `is_active` | Whether record or account is active | `TINYINT(1)` | `NOT NULL DEFAULT 1` |
| `created_by_id` | Account that created the record | `BIGINT` | `NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_services_service_slug` (`slug`),
  KEY `idx_services_category_active` (`category_id`, `is_active`),
  KEY `idx_services_featured` (`is_featured`, `is_active`),
  CONSTRAINT `fk_service_category` FOREIGN KEY (`category_id`)
    REFERENCES `services_category` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_service_created_by` FOREIGN KEY (`created_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `requests_service_request` — Confirmed student service request

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `reference_code` | Unique human-readable ticket reference | `VARCHAR(32)` | `NOT NULL` |
| `student_id` | Student identifier; FK where declared | `BIGINT` | `NOT NULL` |
| `service_id` | Referenced directory service record | `BIGINT` | `NULL` |
| `category_id` | Associated service category identifier | `BIGINT` | `NOT NULL` |
| `assigned_to_id` | Assigned administrator account | `BIGINT` | `NULL` |
| `subject` | Subject | `VARCHAR(180)` | `NOT NULL` |
| `description` | Description | `LONGTEXT` | `NOT NULL` |
| `priority` | Priority | `VARCHAR(16)` | `NOT NULL DEFAULT 'NORMAL'` |
| `status` | Current state defined by the table/model | `VARCHAR(20)` | `NOT NULL DEFAULT 'PENDING'` |
| `admin_remarks` | Admin remarks | `TEXT` | `NOT NULL` |
| `submitted_via` | Submitted via | `VARCHAR(20)` | `NOT NULL DEFAULT 'PORTAL'` |
| `idempotency_key` | Client confirmation retry key; scoped to the student | `VARCHAR(100)` | `NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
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
```

## `requests_attachment` — File associated with a request

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `request_id` | Referenced service-request record | `BIGINT` | `NOT NULL` |
| `uploaded_by_id` | Uploader account | `BIGINT` | `NULL` |
| `file` | Stored/private file reference | `VARCHAR(500)` | `NOT NULL` |
| `original_name` | Original upload filename | `VARCHAR(255)` | `NOT NULL` |
| `file_size` | Upload size in bytes | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `content_type` | Content type | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_attachment_request` (`request_id`),
  CONSTRAINT `fk_attachment_request` FOREIGN KEY (`request_id`)
    REFERENCES `requests_service_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_attachment_uploaded_by` FOREIGN KEY (`uploaded_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `requests_status_log` — Ticket status transition history

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `request_id` | Referenced service-request record | `BIGINT` | `NOT NULL` |
| `changed_by_id` | Account that changed the record | `BIGINT` | `NULL` |
| `from_status` | From status | `VARCHAR(20)` | `NOT NULL DEFAULT ''` |
| `to_status` | To status | `VARCHAR(20)` | `NOT NULL` |
| `remark` | Remark | `TEXT` | `NOT NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_status_log_request_created` (`request_id`, `created_at`),
  CONSTRAINT `fk_status_log_request` FOREIGN KEY (`request_id`)
    REFERENCES `requests_service_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_status_log_changed_by` FOREIGN KEY (`changed_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `requests_comment` — Ticket discussion reply

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `request_id` | Referenced service-request record | `BIGINT` | `NOT NULL` |
| `author_id` | Author account | `BIGINT` | `NULL` |
| `body` | Notice, article or message text | `TEXT` | `NOT NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_comment_request_created` (`request_id`, `created_at`),
  CONSTRAINT `fk_comment_request` FOREIGN KEY (`request_id`)
    REFERENCES `requests_service_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_author` FOREIGN KEY (`author_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `announcements_announcement` — Administrative notice

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `title` | Title | `VARCHAR(200)` | `NOT NULL` |
| `summary` | Summary | `VARCHAR(320)` | `NOT NULL DEFAULT ''` |
| `body` | Notice, article or message text | `LONGTEXT` | `NOT NULL` |
| `priority` | Priority | `VARCHAR(16)` | `NOT NULL DEFAULT 'NORMAL'` |
| `status` | Current state defined by the table/model | `VARCHAR(16)` | `NOT NULL DEFAULT 'DRAFT'` |
| `is_pinned` | Is pinned | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `publish_at` | Publish at | `DATETIME(6)` | `NULL` |
| `author_id` | Author account | `BIGINT` | `NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_announcement_stat_pin` (`status`, `is_pinned`, `publish_at`),
  KEY `idx_announcement_priority` (`priority`),
  CONSTRAINT `fk_announcement_author` FOREIGN KEY (`author_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_announcement_priority` CHECK (`priority` IN ('NORMAL', 'IMPORTANT', 'URGENT')),
  CONSTRAINT `chk_announcement_status` CHECK (`status` IN ('DRAFT', 'PUBLISHED'))
```

## `notifications_notification` — Recipient-specific notification

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `recipient_id` | Recipient account | `BIGINT` | `NOT NULL` |
| `title` | Title | `VARCHAR(200)` | `NOT NULL` |
| `message` | Message | `TEXT` | `NOT NULL` |
| `notification_type` | Notification event category | `VARCHAR(32)` | `NOT NULL DEFAULT 'SYSTEM'` |
| `link_url` | Link url | `VARCHAR(300)` | `NOT NULL DEFAULT ''` |
| `is_read` | Whether recipient has read the item | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `read_at` | When item was marked read | `DATETIME(6)` | `NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_notification_rec_read` (`recipient_id`, `is_read`, `created_at`),
  CONSTRAINT `fk_notification_recipient` FOREIGN KEY (`recipient_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `notifications_support_message` — Student-to-staff support message

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `student_id` | Student identifier; FK where declared | `BIGINT` | `NOT NULL` |
| `sender_id` | Sending account | `BIGINT` | `NULL` |
| `is_from_staff` | Whether sender is a staff member | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `message_type` | Message type | `VARCHAR(16)` | `NOT NULL DEFAULT 'text'` |
| `body` | Notice, article or message text | `TEXT` | `NOT NULL` |
| `attachment` | Stored attachment reference | `VARCHAR(500)` | `NULL` |
| `attachment_name` | Attachment name | `VARCHAR(255)` | `NOT NULL DEFAULT ''` |
| `attachment_size` | Attachment size in bytes | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `mime_type` | Mime type | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `voice_duration` | Recorded voice message duration | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `sticker_id` | Sticker identifier | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `is_read` | Whether recipient has read the item | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `expires_at` | Expiry timestamp | `DATETIME(6)` | `NOT NULL` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_supmsg_stu_exp_dt` (`student_id`, `expires_at`, `created_at`),
  KEY `idx_supmsg_stu_unread` (`student_id`, `is_from_staff`, `is_read`),
  CONSTRAINT `fk_supmsg_student` FOREIGN KEY (`student_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_supmsg_sender` FOREIGN KEY (`sender_id`) REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `kb_faq` — Frequently asked question

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `category_id` | Associated service category identifier | `BIGINT` | `NOT NULL` |
| `question` | Question | `VARCHAR(300)` | `NOT NULL` |
| `answer` | Answer | `LONGTEXT` | `NOT NULL` |
| `sort_order` | Display order | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `is_published` | Publication flag | `TINYINT(1)` | `NOT NULL DEFAULT 1` |
| `view_count` | Recorded view count | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `created_by_id` | Account that created the record | `BIGINT` | `NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_faq_category_published` (`category_id`, `is_published`),
  CONSTRAINT `fk_faq_category` FOREIGN KEY (`category_id`)
    REFERENCES `services_category` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_faq_created_by` FOREIGN KEY (`created_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `kb_article` — Published or draft knowledge article

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `category_id` | Associated service category identifier | `BIGINT` | `NOT NULL` |
| `title` | Title | `VARCHAR(200)` | `NOT NULL` |
| `slug` | URL-friendly record identifier | `VARCHAR(220)` | `NOT NULL` |
| `summary` | Summary | `VARCHAR(320)` | `NOT NULL DEFAULT ''` |
| `body` | Notice, article or message text | `LONGTEXT` | `NOT NULL` |
| `tags` | Tags | `VARCHAR(255)` | `NOT NULL DEFAULT ''` |
| `status` | Current state defined by the table/model | `VARCHAR(16)` | `NOT NULL DEFAULT 'DRAFT'` |
| `view_count` | Recorded view count | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `author_id` | Author account | `BIGINT` | `NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kb_article_slug` (`slug`),
  KEY `idx_kb_article_cat_status` (`category_id`, `status`),
  CONSTRAINT `fk_kb_article_category` FOREIGN KEY (`category_id`)
    REFERENCES `services_category` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_kb_article_author` FOREIGN KEY (`author_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_kb_article_status` CHECK (`status` IN ('DRAFT', 'PUBLISHED'))
```

## `kb_platform_setting` — Platform configuration setting

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `key` | Key | `VARCHAR(100)` | `NOT NULL` |
| `value` | Value | `TEXT` | `NOT NULL` |
| `description` | Description | `VARCHAR(255)` | `NOT NULL DEFAULT ''` |
| `is_public` | Is public | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `updated_by_id` | Account that updated the record | `BIGINT` | `NULL` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kb_platform_setting_key` (`key`),
  CONSTRAINT `fk_setting_updated_by` FOREIGN KEY (`updated_by_id`)
    REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `sp_student_profile` — Student personal profile

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `profile_photo` | Profile photo | `VARCHAR(500)` | `NULL` |
| `full_legal_name` | Full legal name | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `first_name` | First name | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `middle_name` | Middle name | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `last_name` | Last name | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `chinese_name` | Chinese name | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `gender` | Gender | `VARCHAR(24)` | `NOT NULL DEFAULT ''` |
| `date_of_birth` | Date of birth | `DATE` | `NULL` |
| `nationality` | Nationality | `VARCHAR(100)` | `NOT NULL DEFAULT ''` |
| `country_of_birth` | Country of birth | `VARCHAR(100)` | `NOT NULL DEFAULT ''` |
| `place_of_birth` | Place of birth | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `marital_status` | Marital status | `VARCHAR(16)` | `NOT NULL DEFAULT ''` |
| `preferred_language` | Preferred language | `VARCHAR(40)` | `NOT NULL DEFAULT 'English'` |
| `alternative_email` | Alternative email | `VARCHAR(254)` | `NOT NULL DEFAULT ''` |
| `phone_country_code` | Phone country code | `VARCHAR(12)` | `NOT NULL DEFAULT '+86'` |
| `primary_phone` | Primary phone | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `alternative_phone` | Alternative phone | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `wechat_id` | Wechat identifier | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_profile_user` (`user_id`),
  CONSTRAINT `fk_sp_profile_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_passport_info` — Passport details

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `passport_number` | Passport number | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `passport_type` | Passport type | `VARCHAR(20)` | `NOT NULL DEFAULT 'ORDINARY'` |
| `issuing_country` | Issuing country | `VARCHAR(100)` | `NOT NULL DEFAULT ''` |
| `place_of_issue` | Place of issue | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `issue_date` | Issue date | `DATE` | `NULL` |
| `expiration_date` | Expiration date | `DATE` | `NULL` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_passport_user` (`user_id`),
  CONSTRAINT `fk_sp_passport_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_visa_info` — Visa and residence permit details

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `visa_category` | Visa category | `VARCHAR(16)` | `NOT NULL DEFAULT 'X1'` |
| `visa_number` | Visa number | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `visa_issue_date` | Visa issue date | `DATE` | `NULL` |
| `visa_expiration_date` | Visa expiration date | `DATE` | `NULL` |
| `entry_date` | Entry date | `DATE` | `NULL` |
| `permitted_entries` | Permitted entries | `VARCHAR(32)` | `NOT NULL DEFAULT ''` |
| `residence_permit_number` | Residence permit number | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `residence_permit_issue_date` | Residence permit issue date | `DATE` | `NULL` |
| `residence_permit_expiration_date` | Residence permit expiration date | `DATE` | `NULL` |
| `current_immigration_status` | Current immigration status | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_visa_user` (`user_id`),
  CONSTRAINT `fk_sp_visa_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_student_address` — Student address records

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `address_type` | Address type | `VARCHAR(24)` | `NOT NULL` |
| `country` | Country | `VARCHAR(100)` | `NOT NULL DEFAULT ''` |
| `province_or_state` | Province or state | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `city` | City | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `district` | District | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `street` | Street | `VARCHAR(255)` | `NOT NULL DEFAULT ''` |
| `building_name` | Building name | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `apartment_or_room` | Apartment or room | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `dormitory_name` | Dormitory name | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `postal_code` | Postal code | `VARCHAR(32)` | `NOT NULL DEFAULT ''` |
| `full_address` | Full address | `TEXT` | `NOT NULL` |
| `registration_status` | Registration status | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_user_address_type` (`user_id`, `address_type`),
  CONSTRAINT `fk_sp_address_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_emergency_contact` — Emergency contact record

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `full_name` | Full name | `VARCHAR(150)` | `NOT NULL` |
| `relationship` | Relationship | `VARCHAR(64)` | `NOT NULL` |
| `country` | Country | `VARCHAR(100)` | `NOT NULL DEFAULT ''` |
| `phone_country_code` | Phone country code | `VARCHAR(12)` | `NOT NULL DEFAULT '+86'` |
| `primary_phone` | Primary phone | `VARCHAR(40)` | `NOT NULL` |
| `alternative_phone` | Alternative phone | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `email` | Email | `VARCHAR(254)` | `NOT NULL DEFAULT ''` |
| `full_address` | Full address | `TEXT` | `NOT NULL` |
| `is_primary` | Is primary | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_sp_ec_user` (`user_id`),
  CONSTRAINT `fk_sp_ec_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_academic_info` — Academic enrolment information

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `university_name` | University name | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `university_student_id` | University student identifier | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `college_or_school` | College or school | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `department` | Department | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `major` | Major | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `degree_level` | Degree level | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `program_name` | Program name | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `study_language` | Study language | `VARCHAR(60)` | `NOT NULL DEFAULT 'English'` |
| `enrollment_year` | Enrollment year | `SMALLINT UNSIGNED` | `NULL` |
| `expected_graduation_year` | Expected graduation year | `SMALLINT UNSIGNED` | `NULL` |
| `current_academic_year` | Current academic year | `VARCHAR(32)` | `NOT NULL DEFAULT ''` |
| `current_semester` | Current semester | `VARCHAR(32)` | `NOT NULL DEFAULT ''` |
| `academic_status` | Academic status | `VARCHAR(40)` | `NOT NULL DEFAULT 'Active'` |
| `supervisor_name` | Supervisor name | `VARCHAR(150)` | `NOT NULL DEFAULT ''` |
| `supervisor_email` | Supervisor email | `VARCHAR(254)` | `NOT NULL DEFAULT ''` |
| `is_verified` | Is verified | `TINYINT(1)` | `NOT NULL DEFAULT 0` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_academic_user` (`user_id`),
  CONSTRAINT `fk_sp_academic_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_accommodation_info` — Arrival and accommodation information

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `arrival_date` | Arrival date | `DATE` | `NULL` |
| `arrival_airport` | Arrival airport | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `flight_number` | Flight number | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `arrival_time` | Arrival time | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `accommodation_type` | Accommodation type | `VARCHAR(60)` | `NOT NULL DEFAULT 'On-Campus Dormitory'` |
| `dorm_or_apartment_name` | Dorm or apartment name | `VARCHAR(150)` | `NOT NULL DEFAULT ''` |
| `building_number` | Building number | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `room_number` | Room number | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `accommodation_address` | Accommodation address | `TEXT` | `NOT NULL` |
| `check_in_date` | Check in date | `DATE` | `NULL` |
| `local_contact_number` | Local contact number | `VARCHAR(40)` | `NOT NULL DEFAULT ''` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_accommodation_user` (`user_id`),
  CONSTRAINT `fk_sp_accommodation_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_insurance_info` — Insurance information

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `provider` | Provider | `VARCHAR(160)` | `NOT NULL DEFAULT ''` |
| `policy_number` | Policy number | `VARCHAR(80)` | `NOT NULL DEFAULT ''` |
| `start_date` | Start date | `DATE` | `NULL` |
| `expiration_date` | Expiration date | `DATE` | `NULL` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_insurance_user` (`user_id`),
  CONSTRAINT `fk_sp_insurance_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_student_document` — Private student document metadata

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `category` | Category | `VARCHAR(32)` | `NOT NULL` |
| `title` | Title | `VARCHAR(180)` | `NOT NULL DEFAULT ''` |
| `file` | Stored/private file reference | `VARCHAR(500)` | `NOT NULL` |
| `original_name` | Original upload filename | `VARCHAR(255)` | `NOT NULL` |
| `file_size` | Upload size in bytes | `INT UNSIGNED` | `NOT NULL DEFAULT 0` |
| `content_type` | Content type | `VARCHAR(120)` | `NOT NULL DEFAULT ''` |
| `checksum_sha256` | SHA-256 content digest | `VARCHAR(64)` | `NOT NULL DEFAULT ''` |
| `status` | Current state defined by the table/model | `VARCHAR(24)` | `NOT NULL DEFAULT 'PENDING_VERIFICATION'` |
| `rejection_reason` | Rejection reason | `TEXT` | `NOT NULL` |
| `expiration_date` | Expiration date | `DATE` | `NULL` |
| `is_current` | Whether this is the current document record | `TINYINT(1)` | `NOT NULL DEFAULT 1` |
| `uploaded_at` | Uploaded at | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |
| `updated_at` | Last update time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_sp_doc_user_cat_cur` (`user_id`, `category`, `is_current`),
  KEY `idx_sp_doc_status` (`status`),
  CONSTRAINT `fk_sp_doc_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## `sp_document_verification` — Document verification action

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `document_id` | Referenced student-document record | `BIGINT` | `NOT NULL` |
| `reviewer_id` | Reviewing account | `BIGINT` | `NULL` |
| `status` | Current state defined by the table/model | `VARCHAR(24)` | `NOT NULL` |
| `reason` | Reason | `TEXT` | `NOT NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_sp_doc_ver_doc` (`document_id`),
  CONSTRAINT `fk_sp_doc_ver_doc` FOREIGN KEY (`document_id`) REFERENCES `sp_student_document` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sp_doc_ver_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `sp_profile_change_log` — Profile change audit entry

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `changed_by_id` | Account that changed the record | `BIGINT` | `NULL` |
| `section` | Section | `VARCHAR(64)` | `NOT NULL` |
| `summary` | Summary | `VARCHAR(255)` | `NOT NULL` |
| `changed_fields` | Changed fields | `JSON` | `NOT NULL` |
| `created_at` | Record creation time | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  KEY `idx_sp_changelog_user_dt` (`user_id`, `created_at`),
  CONSTRAINT `fk_sp_changelog_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sp_changelog_by` FOREIGN KEY (`changed_by_id`) REFERENCES `accounts_user` (`id`) ON DELETE SET NULL
```

## `sp_expiration_reminder_log` — Document expiry reminder record

| Field | Meaning | SQL type / length | Null, default and column constraints |
|---|---|---|---|
| `id` | Unique record identifier | `BIGINT` | `NOT NULL AUTO_INCREMENT` · PK |
| `user_id` | Associated account identifier | `BIGINT` | `NOT NULL` |
| `doc_type` | Doc type | `VARCHAR(40)` | `NOT NULL` |
| `days_threshold` | Days threshold | `SMALLINT UNSIGNED` | `NOT NULL` |
| `expiration_date` | Expiration date | `DATE` | `NOT NULL` |
| `sent_at` | Sent at | `DATETIME(6)` | `NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` |

Table-level constraints and indexes (from the reference DDL):

```sql
PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sp_reminder_dedup` (`user_id`, `doc_type`, `days_threshold`, `expiration_date`),
  CONSTRAINT `fk_sp_reminder_user` FOREIGN KEY (`user_id`) REFERENCES `accounts_user` (`id`) ON DELETE CASCADE
```

## Django migration-only call signalling tables

These two models are defined in [notifications migration 0004](../backend/apps/notifications/migrations/0004_alter_supportmessage_message_type_callsession_and_more.py). Types below are Django field types, which Django translates to the configured database engine.

### `notifications_call_session`

| Field | Meaning | Django type / length | Constraints |
|---|---|---|---|
| id | Session identifier | BigAutoField | PK |
| student_id | Student account | ForeignKey | NOT NULL, CASCADE |
| caller_id | Calling account | ForeignKey | NOT NULL, CASCADE |
| callee_id | Receiving account | ForeignKey | Nullable, SET NULL |
| caller_is_staff | Whether caller is staff | BooleanField | Default false |
| status | Call state | CharField(16) | Default ringing; ringing, accepted, connected, declined, missed, busy, ended; indexed |
| sdp_offer | WebRTC session offer | TextField | Blank allowed, default empty string |
| sdp_answer | WebRTC session answer | TextField | Blank allowed, default empty string |
| duration_seconds | Recorded call duration | PositiveIntegerField | Default 0 |
| logged_to_chat | Whether call was added to chat history | BooleanField | Default false |
| started_at | Start time | DateTimeField | Auto-created, indexed |
| answered_at | Answer time | DateTimeField | Nullable |
| ended_at | End time | DateTimeField | Nullable |
| updated_at | Last update time | DateTimeField | Auto-updated |

Composite indexes: student/status and status/started_at. Account foreign keys reference the configured user model.

### `notifications_call_ice`

| Field | Meaning | Django type / length | Constraints |
|---|---|---|---|
| id | Candidate identifier | BigAutoField | PK |
| call_id | Call session | ForeignKey | NOT NULL, CASCADE |
| sender_id | Candidate sender | ForeignKey | NOT NULL, CASCADE |
| candidate | WebRTC ICE candidate data | TextField | Required |
| created_at | Candidate creation time | DateTimeField | Auto-created |

## Data flows and security boundary

Account credentials enter the authentication API; access and refresh tokens are returned to browser memory. Service requests derive student identity from authentication and persist only on explicit confirmation; attachments and replies link to that request. Administrative updates generate status logs and notifications. Published guidance is retrieved from the knowledge base and reviewed index; the assistant creates editable drafts only. Private profile and document data is not forwarded to external LLMs. Document downloads require permission checks. Support messages and call-signalling records are scoped to the relevant thread/participants.

See [SRS](SRS.md), [API contract](api-documentation.md), [system design](system-design.md), and [D-3 verification report](test-report.md).
