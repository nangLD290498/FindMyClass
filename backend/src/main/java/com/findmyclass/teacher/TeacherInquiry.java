package com.findmyclass.teacher;

import jakarta.persistence.*;
import java.time.*;

@Entity
@Table(name = "teacher_inquiries")
public class TeacherInquiry {
  public enum Status {
    NEW,
    CONTACTED,
    CLOSED
  }

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @Column(name = "teacher_id", nullable = false)
  Long teacherId;

  @Column(name = "student_id", nullable = false)
  Long studentId;

  @Column(nullable = false, length = 30)
  String phone;

  @Column(nullable = false, length = 2000)
  String message;

  @Column(nullable = false, length = 80)
  String source;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 16)
  Status status = Status.NEW;

  @Column(name = "created_at", nullable = false)
  LocalDateTime createdAt = LocalDateTime.now(ZoneOffset.UTC);

  protected TeacherInquiry() {}
}
