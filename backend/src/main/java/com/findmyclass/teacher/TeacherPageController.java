package com.findmyclass.teacher;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.core.io.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class TeacherPageController {
  private final TeacherPageService service;

  public TeacherPageController(TeacherPageService s) {
    service = s;
  }

  @GetMapping("/api/teacher/page")
  public TeacherPageService.PageView own(@AuthenticationPrincipal OidcUser u) {
    return service.own(u.getSubject());
  }

  @PutMapping("/api/teacher/page")
  public TeacherPageService.PageView save(
      @AuthenticationPrincipal OidcUser u, @Valid @RequestBody TeacherPageService.PageInput input) {
    return service.save(u.getSubject(), input);
  }

  @PostMapping(value = "/api/teacher/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @ResponseStatus(HttpStatus.CREATED)
  public TeacherPageService.MediaView upload(
      @AuthenticationPrincipal OidcUser u,
      @RequestParam String kind,
      @RequestParam MultipartFile file) {
    return service.upload(u.getSubject(), kind, file);
  }

  @GetMapping("/api/public/teacher-media/{id}")
  public ResponseEntity<Resource> media(@PathVariable String id) {
    var m = service.publishedMedia(id);
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(m.contentType))
        .cacheControl(CacheControl.noStore())
        .header("Content-Disposition", "inline")
        .body(new ByteArrayResource(m.bytes));
  }

  @PostMapping("/api/student/teachers/{id}/inquiries")
  @ResponseStatus(HttpStatus.CREATED)
  public TeacherPageService.InquiryView inquire(
      @AuthenticationPrincipal OidcUser u,
      @PathVariable Long id,
      @Valid @RequestBody TeacherPageService.InquiryInput input) {
    return service.inquire(u.getSubject(), id, input);
  }

  @GetMapping("/api/teacher/inquiries")
  public List<TeacherPageService.InquiryView> teacherInbox(@AuthenticationPrincipal OidcUser u) {
    return service.inbox(u.getSubject(), true);
  }

  @GetMapping("/api/student/inquiries")
  public List<TeacherPageService.InquiryView> studentInbox(@AuthenticationPrincipal OidcUser u) {
    return service.inbox(u.getSubject(), false);
  }

  @PutMapping("/api/teacher/inquiries/{id}")
  public TeacherPageService.InquiryView update(
      @AuthenticationPrincipal OidcUser u,
      @PathVariable Long id,
      @Valid @RequestBody TeacherPageService.InquiryUpdate input) {
    return service.updateInquiry(u.getSubject(), id, input.status());
  }
}
