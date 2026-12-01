package com.findmyclass;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.findmyclass.account.*;
import com.findmyclass.teacher.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TeacherPageFlowTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  @Autowired AccountService accounts;
  @Autowired JdbcTemplate jdbc;

  org.springframework.test.web.servlet.request.RequestPostProcessor login(String sub) {
    return oidcLogin().idToken(t -> t.subject(sub));
  }

  @BeforeEach
  void setup() {
    clean();
    for (String s : List.of("teacher", "other", "student", "student2")) {
      accounts.signIn(s, s + "@example.test", s);
      accounts.chooseRole(s, s.startsWith("student") ? Role.STUDENT : Role.TEACHER);
      if (!s.startsWith("student")) accounts.completeProfile(s, "Giới thiệu cũ", "Toán");
    }
  }

  @AfterEach
  void clean() {
    for (String t :
        List.of(
            "teacher_inquiries",
            "teacher_media",
            "enrollment_history",
            "enrollments",
            "page_views",
            "course_meetings",
            "courses",
            "teacher_profiles",
            "app_users")) jdbc.update("delete from " + t);
  }

  long teacherId() {
    return accounts.current("teacher").id();
  }

  ObjectNode input() {
    ObjectNode r = json.createObjectNode();
    r.put("bio", "Dạy từ nền tảng, cùng học viên tiến bộ mỗi ngày.");
    r.put("subjects", "Toán, tư duy logic");
    ObjectNode p = json.valueToTree(PageContent.empty());
    p.put("publicName", "Cô Mai");
    p.put("tagline", "Đồng hành cùng bạn trên hành trình học Toán");
    p.put("yearsExperience", 8);
    p.put("qualifications", "Cử nhân Sư phạm Toán");
    p.put("certifications", "Chứng chỉ nghiệp vụ sư phạm");
    p.put("teachingStyle", "Học qua ví dụ và thực hành.");
    p.putArray("faqs")
        .addObject()
        .put("question", "Mất gốc có học được không?")
        .put("answer", "Có, nội dung được điều chỉnh theo nền tảng của bạn.");
    p.putArray("sessionHighlights")
        .addObject()
        .put("title", "Ôn tập đầu giờ")
        .put("description", "Cùng kiểm tra kiến thức buổi trước.");
    p.putArray("testimonials")
        .addObject()
        .put("name", "Học viên A")
        .put("course", "Toán cơ bản")
        .put("quote", "Em đã tự tin hơn khi giải bài.");
    r.set("page", p);
    return r;
  }

  void save(ObjectNode input) throws Exception {
    mvc.perform(
            put("/api/teacher/page")
                .with(login("teacher"))
                .with(csrf())
                .contentType("application/json")
                .content(json.writeValueAsString(input)))
        .andExpect(status().isOk());
  }

  String upload(String sub, String kind, String name, String type, byte[] data) throws Exception {
    return json.readTree(
            mvc.perform(
                    multipart("/api/teacher/media")
                        .file(new MockMultipartFile("file", name, type, data))
                        .param("kind", kind)
                        .with(login(sub))
                        .with(csrf()))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString())
        .get("id")
        .asText();
  }

  byte[] portrait() throws Exception {
    var out = new ByteArrayOutputStream();
    ImageIO.write(new BufferedImage(10, 12, BufferedImage.TYPE_INT_RGB), "png", out);
    return out.toByteArray();
  }

  @Test
  void fullPagePersistsAndLegacyProfileChangesPreserveIt() throws Exception {
    save(input());
    mvc.perform(get("/api/public/teachers/" + teacherId()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.page.publicName").value("Cô Mai"))
        .andExpect(jsonPath("$.page.yearsExperience").value(8))
        .andExpect(jsonPath("$.page.faqs[0].question").value("Mất gốc có học được không?"))
        .andExpect(jsonPath("$.email").doesNotExist());
    accounts.completeProfile("teacher", "Giới thiệu mới", "Toán");
    mvc.perform(get("/api/teacher/page").with(login("teacher")))
        .andExpect(jsonPath("$.bio").value("Giới thiệu mới"))
        .andExpect(jsonPath("$.page.testimonials[0].name").value("Học viên A"));
    mvc.perform(get("/api/teacher/page").with(login("other")))
        .andExpect(jsonPath("$.page.publicName").value(""));
  }

  @Test
  void limitsRolesAndCsrfAreEnforced() throws Exception {
    var bad = input();
    ((ObjectNode) bad.get("page")).put("yearsExperience", -1);
    mvc.perform(
            put("/api/teacher/page")
                .with(login("teacher"))
                .with(csrf())
                .contentType("application/json")
                .content(json.writeValueAsString(bad)))
        .andExpect(status().isBadRequest());
    bad = input();
    var faqs = ((ObjectNode) bad.get("page")).putArray("faqs");
    for (int i = 0; i < 9; i++) faqs.addObject().put("question", "Q").put("answer", "A");
    mvc.perform(
            put("/api/teacher/page")
                .with(login("teacher"))
                .with(csrf())
                .contentType("application/json")
                .content(json.writeValueAsString(bad)))
        .andExpect(status().isBadRequest());
    mvc.perform(
            put("/api/teacher/page")
                .with(login("teacher"))
                .contentType("application/json")
                .content(json.writeValueAsString(input())))
        .andExpect(status().isForbidden());
    mvc.perform(get("/api/teacher/page").with(login("student"))).andExpect(status().isForbidden());
    mvc.perform(get("/api/teacher/page")).andExpect(status().isUnauthorized());
  }

  @Test
  void portraitsAreValidatedAndPrivateUntilLinkedAndUnlinkingRevokesAccess() throws Exception {
    String id = upload("teacher", "PORTRAIT", "portrait.png", "image/png", portrait());
    mvc.perform(get("/api/public/teacher-media/" + id)).andExpect(status().isNotFound());
    ObjectNode input = input();
    ((ObjectNode) input.get("page")).put("portraitId", id);
    save(input);
    mvc.perform(get("/api/public/teacher-media/" + id))
        .andExpect(status().isOk())
        .andExpect(content().contentType("image/jpeg"))
        .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    String foreign = upload("other", "PORTRAIT", "other.png", "image/png", portrait());
    ((ObjectNode) input.get("page")).put("portraitId", foreign);
    mvc.perform(
            put("/api/teacher/page")
                .with(login("teacher"))
                .with(csrf())
                .contentType("application/json")
                .content(json.writeValueAsString(input)))
        .andExpect(status().isBadRequest());
    save(input());
    mvc.perform(get("/api/public/teacher-media/" + id)).andExpect(status().isNotFound());
    mvc.perform(
            multipart("/api/teacher/media")
                .file(
                    new MockMultipartFile(
                        "file", "bad.png", "image/png", "<svg onload='bad()'/>".getBytes()))
                .param("kind", "PORTRAIT")
                .with(login("teacher"))
                .with(csrf()))
        .andExpect(status().isBadRequest());
    mvc.perform(
            multipart("/api/teacher/media")
                .file(
                    new MockMultipartFile(
                        "file", "big.png", "image/png", new byte[3 * 1024 * 1024 + 1]))
                .param("kind", "PORTRAIT")
                .with(login("teacher"))
                .with(csrf()))
        .andExpect(status().isBadRequest());
    mvc.perform(
            multipart("/api/teacher/media")
                .file(new MockMultipartFile("file", "p.png", "image/png", portrait()))
                .param("kind", "PORTRAIT")
                .with(login("student"))
                .with(csrf()))
        .andExpect(status().isForbidden());
  }

  @Test
  void audioSupportsRangeRequestsAndCannotBeUsedAsPortrait() throws Exception {
    byte[] wav = new byte[44];
    System.arraycopy("RIFF".getBytes(), 0, wav, 0, 4);
    System.arraycopy("WAVE".getBytes(), 0, wav, 8, 4);
    String id = upload("teacher", "AUDIO", "intro.wav", "audio/wav", wav);
    ObjectNode input = input();
    ((ObjectNode) input.get("page")).put("introAudioId", id);
    save(input);
    mvc.perform(get("/api/public/teacher-media/" + id).header("Range", "bytes=0-3"))
        .andExpect(status().isPartialContent())
        .andExpect(content().bytes("RIFF".getBytes()));
    ((ObjectNode) input.get("page")).put("portraitId", id);
    mvc.perform(
            put("/api/teacher/page")
                .with(login("teacher"))
                .with(csrf())
                .contentType("application/json")
                .content(json.writeValueAsString(input)))
        .andExpect(status().isBadRequest());
  }

  @Test
  void inquiriesRequireConsentStayPrivateAndReachTeacherInbox() throws Exception {
    String route = "/api/student/teachers/" + teacherId() + "/inquiries";
    mvc.perform(
            post(route)
                .with(login("student"))
                .with(csrf())
                .contentType("application/json")
                .content("{\"phone\":\"0901234567\",\"message\":\"Em muốn học Toán.\"}"))
        .andExpect(status().isBadRequest());
    String body =
        "{\"phone\":\"0901234567\",\"message\":\"Em muốn học"
            + " Toán.\",\"source\":\"Zalo\",\"contactConsent\":true}";
    var result =
        mvc.perform(
                post(route)
                    .with(login("student"))
                    .with(csrf())
                    .contentType("application/json")
                    .content(body))
            .andExpect(status().isCreated())
            .andReturn();
    long id = json.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    mvc.perform(get("/api/teacher/inquiries").with(login("teacher")))
        .andExpect(jsonPath("$[0].phone").value("0901234567"))
        .andExpect(jsonPath("$[0].source").value("zalo"));
    mvc.perform(get("/api/teacher/inquiries").with(login("other")))
        .andExpect(jsonPath("$.length()").value(0));
    mvc.perform(get("/api/student/inquiries").with(login("student2")))
        .andExpect(jsonPath("$.length()").value(0));
    mvc.perform(
            post(route)
                .with(login("student"))
                .with(csrf())
                .contentType("application/json")
                .content(body))
        .andExpect(status().isConflict());
    mvc.perform(
            put("/api/teacher/inquiries/" + id)
                .with(login("other"))
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"CONTACTED\"}"))
        .andExpect(status().isNotFound());
    mvc.perform(
            put("/api/teacher/inquiries/" + id)
                .with(login("teacher"))
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"CONTACTED\"}"))
        .andExpect(status().isOk());
    mvc.perform(get("/api/student/inquiries").with(login("student")))
        .andExpect(jsonPath("$[0].status").value("CONTACTED"));
  }
}
