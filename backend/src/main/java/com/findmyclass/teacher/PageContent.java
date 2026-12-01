package com.findmyclass.teacher;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record PageContent(
    @Size(max = 100) String publicName,
    @Size(max = 160) String tagline,
    @Size(max = 160) String fullName,
    @Min(0) @Max(80) Integer yearsExperience,
    @Size(max = 1000) String qualifications,
    @Size(max = 1000) String certifications,
    @Size(max = 2000) String teachingStyle,
    @Size(max = 1000) String targetStudents,
    @Size(max = 300) String classFormat,
    @Size(max = 1000) String supportPolicy,
    @Pattern(regexp = "|[+0-9() .-]{7,30}") String publicPhone,
    @Size(max = 36) String portraitId,
    @Size(max = 36) String introAudioId,
    @Pattern(regexp = "rose|sage") String theme,
    @NotNull @Size(max = 8) List<@NotNull @Valid Faq> faqs,
    @NotNull @Size(max = 6) List<@NotNull @Valid Highlight> sessionHighlights,
    @NotNull @Size(max = 6) List<@NotNull @Valid Testimonial> testimonials) {
  public record Faq(
      @NotBlank @Size(max = 200) String question, @NotBlank @Size(max = 1000) String answer) {}

  public record Highlight(
      @NotBlank @Size(max = 80) String title, @NotBlank @Size(max = 500) String description) {}

  public record Testimonial(
      @NotBlank @Size(max = 100) String name,
      @Size(max = 100) String course,
      @NotBlank @Size(max = 1000) String quote) {}

  public static PageContent empty() {
    return new PageContent(
        "", "", "", null, "", "", "", "", "", "", "", "", "", "rose", List.of(), List.of(),
        List.of());
  }
}
