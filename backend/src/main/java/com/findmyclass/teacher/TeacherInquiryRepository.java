package com.findmyclass.teacher;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeacherInquiryRepository extends JpaRepository<TeacherInquiry, Long> {
  boolean existsByTeacherIdAndStudentId(Long teacherId, Long studentId);

  List<TeacherInquiry> findByTeacherIdOrderByCreatedAtDescIdDesc(Long teacherId);

  List<TeacherInquiry> findByStudentIdOrderByCreatedAtDescIdDesc(Long studentId);
}
