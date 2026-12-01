package com.findmyclass.teacher;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.findmyclass.account.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class TeacherPageService {
  private final AccountRepository accounts;
  private final TeacherProfileRepository profiles;
  private final TeacherMediaRepository media;
  private final TeacherInquiryRepository inquiries;
  private final ObjectMapper json;

  public TeacherPageService(
      AccountRepository a,
      TeacherProfileRepository p,
      TeacherMediaRepository m,
      TeacherInquiryRepository i,
      ObjectMapper j) {
    accounts = a;
    profiles = p;
    media = m;
    inquiries = i;
    json = j;
  }

  public record PageInput(
      @NotBlank @Size(max = 2000) String bio,
      @NotBlank @Size(max = 500) String subjects,
      @NotNull @Valid PageContent page) {}

  public record PageView(Long id, String name, String bio, String subjects, PageContent page) {}

  public record MediaView(String id, String url, String kind) {}

  public record InquiryInput(
      @NotBlank @Pattern(regexp = "[+0-9() .-]{7,30}") String phone,
      @NotBlank @Size(max = 2000) String message,
      @Size(max = 80) String source,
      @AssertTrue boolean contactConsent) {}

  public record InquiryView(
      Long id,
      Long teacherId,
      String teacherName,
      String studentName,
      String email,
      String phone,
      String message,
      String source,
      TeacherInquiry.Status status,
      java.time.LocalDateTime createdAt) {}

  public record InquiryUpdate(@NotNull TeacherInquiry.Status status) {}

  private static ResponseStatusException error(HttpStatus status, String text) {
    return new ResponseStatusException(status, text);
  }

  private Account user(String sub) {
    return accounts
        .findByGoogleSubject(sub)
        .orElseThrow(() -> error(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập lại."));
  }

  private Account teacher(String sub) {
    Account a = user(sub);
    if (a.getRole() != Role.TEACHER || !profiles.existsById(a.getId()))
      throw error(HttpStatus.FORBIDDEN, "Cần hoàn thiện hồ sơ giáo viên.");
    return a;
  }

  public PageContent content(TeacherProfile profile) {
    if (profile.getPageContent() == null) return PageContent.empty();
    try {
      return json.readValue(profile.getPageContent(), PageContent.class);
    } catch (JsonProcessingException ex) {
      throw new IllegalStateException("Invalid stored teacher page", ex);
    }
  }

  public PageView own(String sub) {
    Account a = teacher(sub);
    TeacherProfile p = profiles.findById(a.getId()).orElseThrow();
    return new PageView(a.getId(), a.getDisplayName(), p.getBio(), p.getSubjects(), content(p));
  }

  private void mediaOwner(String id, Long owner, String kind) {
    if (id == null || id.isBlank()) return;
    TeacherMedia m =
        media
            .findById(id)
            .filter(x -> x.teacherId.equals(owner) && x.kind.equals(kind))
            .orElseThrow(
                () -> error(HttpStatus.BAD_REQUEST, "Ảnh hoặc audio không thuộc hồ sơ của bạn."));
  }

  @Transactional
  public PageView save(String sub, PageInput input) {
    Account a = teacher(sub);
    accounts.lockBySubject(sub).orElseThrow();
    mediaOwner(input.page().portraitId(), a.getId(), "PORTRAIT");
    mediaOwner(input.page().introAudioId(), a.getId(), "AUDIO");
    TeacherProfile p = profiles.findById(a.getId()).orElseThrow();
    try {
      p.updatePage(
          input.bio().strip(), input.subjects().strip(), json.writeValueAsString(input.page()));
    } catch (JsonProcessingException ex) {
      throw new IllegalStateException(ex);
    }
    profiles.saveAndFlush(p);
    return own(sub);
  }

  @Transactional
  public MediaView upload(String sub, String kind, MultipartFile file) {
    Account a = teacher(sub);
    if (!Set.of("PORTRAIT", "AUDIO").contains(kind))
      throw error(HttpStatus.BAD_REQUEST, "Loại tệp không hợp lệ.");
    long max = kind.equals("PORTRAIT") ? 3 * 1024 * 1024 : 8 * 1024 * 1024;
    if (file.isEmpty() || file.getSize() > max)
      throw error(HttpStatus.BAD_REQUEST, "Ảnh tối đa 3 MB; audio tối đa 8 MB.");
    try {
      byte[] bytes = file.getBytes();
      String type;
      if (kind.equals("PORTRAIT")) {
        boolean png =
            bytes.length > 8
                && bytes[0] == (byte) 137
                && bytes[1] == 80
                && bytes[2] == 78
                && bytes[3] == 71;
        boolean jpg =
            bytes.length > 3
                && bytes[0] == (byte) 255
                && bytes[1] == (byte) 216
                && bytes[2] == (byte) 255;
        if (!png && !jpg) throw error(HttpStatus.BAD_REQUEST, "Chỉ nhận ảnh PNG hoặc JPEG.");
        try (var stream = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
          var readers = ImageIO.getImageReaders(stream);
          if (!readers.hasNext()) throw error(HttpStatus.BAD_REQUEST, "Không đọc được ảnh.");
          var reader = readers.next();
          try {
            reader.setInput(stream);
            int w = reader.getWidth(0), h = reader.getHeight(0);
            if (w < 1 || h < 1 || (long) w * h > 20000000)
              throw error(HttpStatus.BAD_REQUEST, "Ảnh tối đa 20 megapixel.");
            BufferedImage original = reader.read(0);
            int width = Math.min(1200, w), height = Math.max(1, (int) ((long) h * width / w));
            BufferedImage resized = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            var g = resized.createGraphics();
            g.setColor(java.awt.Color.WHITE);
            g.fillRect(0, 0, width, height);
            g.setRenderingHint(
                java.awt.RenderingHints.KEY_INTERPOLATION,
                java.awt.RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.drawImage(original, 0, 0, width, height, null);
            g.dispose();
            var out = new ByteArrayOutputStream();
            ImageIO.write(resized, "jpg", out);
            bytes = out.toByteArray();
            type = "image/jpeg";
          } finally {
            reader.dispose();
          }
        }
      } else {
        String first =
            new String(
                bytes, 0, Math.min(bytes.length, 16), java.nio.charset.StandardCharsets.ISO_8859_1);
        if (first.startsWith("ID3")
            || (bytes.length > 2 && bytes[0] == (byte) 255 && (bytes[1] & 0xE0) == 0xE0))
          type = "audio/mpeg";
        else if (first.startsWith("OggS")) type = "audio/ogg";
        else if (first.startsWith("RIFF")
            && first.length() >= 12
            && first.substring(8, 12).equals("WAVE")) type = "audio/wav";
        else if (first.length() >= 12
            && first.substring(4, 8).equals("ftyp")
            && Set.of("M4A ", "M4B ", "mp42", "isom").contains(first.substring(8, 12)))
          type = "audio/mp4";
        else throw error(HttpStatus.BAD_REQUEST, "Audio phải là MP3, M4A, OGG hoặc WAV hợp lệ.");
      }
      TeacherMedia m = new TeacherMedia();
      m.id = UUID.randomUUID().toString();
      m.teacherId = a.getId();
      m.kind = kind;
      m.contentType = type;
      m.bytes = bytes;
      media.save(m);
      return new MediaView(m.id, "/api/public/teacher-media/" + m.id, kind);
    } catch (IOException ex) {
      throw error(HttpStatus.BAD_REQUEST, "Không thể đọc tệp. Hãy thử tệp khác.");
    }
  }

  public TeacherMedia publishedMedia(String id) {
    TeacherMedia m =
        media.findById(id).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Không tìm thấy tệp."));
    PageContent p =
        profiles
            .findById(m.teacherId)
            .map(this::content)
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Không tìm thấy tệp."));
    if (!(m.kind.equals("PORTRAIT") && id.equals(p.portraitId()))
        && !(m.kind.equals("AUDIO") && id.equals(p.introAudioId())))
      throw error(HttpStatus.NOT_FOUND, "Tệp chưa được công khai.");
    return m;
  }

  @Transactional
  public InquiryView inquire(String sub, Long teacherId, InquiryInput input) {
    Account a = user(sub);
    if (a.getRole() != Role.STUDENT)
      throw error(HttpStatus.FORBIDDEN, "Chức năng này dành cho học viên.");
    var target =
        accounts
            .findById(teacherId)
            .filter(t -> t.getRole() == Role.TEACHER && profiles.existsById(t.getId()))
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Không tìm thấy giáo viên."));
    accounts.lockBySubject(sub).orElseThrow();
    if (inquiries.existsByTeacherIdAndStudentId(teacherId, a.getId()))
      throw error(HttpStatus.CONFLICT, "Bạn đã gửi lời nhắn. Giáo viên sẽ liên hệ với bạn.");
    TeacherInquiry i = new TeacherInquiry();
    i.teacherId = target.getId();
    i.studentId = a.getId();
    i.phone = input.phone().strip();
    i.message = input.message().strip();
    i.source =
        input.source() != null && input.source().matches("[a-zA-Z0-9_.-]{1,80}")
            ? input.source().toLowerCase(Locale.ROOT)
            : "direct";
    return inquiryView(inquiries.saveAndFlush(i));
  }

  private InquiryView inquiryView(TeacherInquiry i) {
    Account t = accounts.findById(i.teacherId).orElseThrow(),
        s = accounts.findById(i.studentId).orElseThrow();
    return new InquiryView(
        i.id,
        t.getId(),
        t.getDisplayName(),
        s.getDisplayName(),
        s.getEmail(),
        i.phone,
        i.message,
        i.source,
        i.status,
        i.createdAt);
  }

  public List<InquiryView> inbox(String sub, boolean asTeacher) {
    Account a = asTeacher ? teacher(sub) : user(sub);
    if (!asTeacher && a.getRole() != Role.STUDENT)
      throw error(HttpStatus.FORBIDDEN, "Chức năng này dành cho học viên.");
    return (asTeacher
            ? inquiries.findByTeacherIdOrderByCreatedAtDescIdDesc(a.getId())
            : inquiries.findByStudentIdOrderByCreatedAtDescIdDesc(a.getId()))
        .stream().map(this::inquiryView).toList();
  }

  @Transactional
  public InquiryView updateInquiry(String sub, Long id, TeacherInquiry.Status status) {
    Account a = teacher(sub);
    TeacherInquiry i =
        inquiries
            .findById(id)
            .filter(x -> x.teacherId.equals(a.getId()))
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Không tìm thấy lời nhắn."));
    i.status = status;
    return inquiryView(i);
  }
}
