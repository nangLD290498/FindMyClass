package com.findmyclass.teacher;

import jakarta.persistence.*;

@Entity
@Table(name = "teacher_media")
public class TeacherMedia {
  @Id
  @Column(length = 36)
  String id;

  @Column(name = "teacher_id", nullable = false)
  Long teacherId;

  @Column(nullable = false, length = 16)
  String kind;

  @Column(name = "content_type", nullable = false, length = 80)
  String contentType;

  @Lob
  @Column(name = "media_bytes", nullable = false, columnDefinition = "LONGBLOB")
  byte[] bytes;

  protected TeacherMedia() {}
}
