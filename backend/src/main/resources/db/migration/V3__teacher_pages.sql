ALTER TABLE teacher_profiles ADD page_content LONGTEXT;
CREATE TABLE teacher_media (
 id VARCHAR(36) PRIMARY KEY,
 teacher_id BIGINT NOT NULL,
 kind VARCHAR(16) NOT NULL,
 content_type VARCHAR(80) NOT NULL,
 media_bytes LONGBLOB NOT NULL,
 CONSTRAINT fk_teacher_media_owner FOREIGN KEY (teacher_id) REFERENCES app_users(id),
 CONSTRAINT ck_teacher_media_kind CHECK (kind IN ('PORTRAIT','AUDIO'))
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
CREATE INDEX ix_teacher_media_owner ON teacher_media(teacher_id);
CREATE TABLE teacher_inquiries (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 teacher_id BIGINT NOT NULL,
 student_id BIGINT NOT NULL,
 phone VARCHAR(30) NOT NULL,
 message VARCHAR(2000) NOT NULL,
 source VARCHAR(80) NOT NULL,
 status VARCHAR(16) NOT NULL,
 created_at DATETIME(6) NOT NULL,
 CONSTRAINT fk_inquiry_teacher FOREIGN KEY (teacher_id) REFERENCES app_users(id),
 CONSTRAINT fk_inquiry_student FOREIGN KEY (student_id) REFERENCES app_users(id),
 CONSTRAINT uq_teacher_inquiry UNIQUE(teacher_id,student_id),
 CONSTRAINT ck_teacher_inquiry_status CHECK (status IN ('NEW','CONTACTED','CLOSED'))
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
CREATE INDEX ix_inquiry_teacher ON teacher_inquiries(teacher_id,created_at);
