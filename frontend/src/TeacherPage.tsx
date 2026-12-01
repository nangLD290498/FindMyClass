import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { useUser, Loading, Retry, ErrorNotice } from "./session";
import { CourseCard, TeacherNav, useTrack } from "./Features";
import {
  type Teacher,
  type Course,
  sourceQuery,
  sourceSuffix,
  timestamp,
} from "./learning-api";
import {
  type PageContent,
  type EditablePage,
  type Inquiry,
  emptyPage,
  mediaUrl,
  inquiryStatus,
} from "./teacher-page-types";
import "./teacher-page.css";

export function TeacherPage() {
  const { id } = useParams();
  const q = useQuery({
    queryKey: ["public-teacher", id],
    queryFn: () => api<Teacher>("/api/public/teachers/" + id),
  });
  useTrack("teacherId", Number(id), q.isSuccess);
  if (q.isPending) return <Loading />;
  if (q.error) return <Retry error={q.error} retry={() => void q.refetch()} />;
  return <TeacherPageView teacher={q.data} />;
}
function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="tp-section-title">
      {eyebrow && <p className="tp-kicker">{eyebrow}</p>}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}
export function TeacherPageView({
  teacher: t,
  preview = false,
  portraitPreview,
  audioPreview,
}: {
  teacher: Teacher;
  preview?: boolean;
  portraitPreview?: string;
  audioPreview?: string;
}) {
  const p = { ...emptyPage, ...t.page };
  const name = p.publicName?.trim() || t.name;
  const portrait = portraitPreview || mediaUrl(p.portraitId);
  const audio = audioPreview || mediaUrl(p.introAudioId);
  const nav = [
    ["teacher-about", "Giới thiệu"],
    ...(p.faqs.length ? [["teacher-faq", "Hỏi đáp"]] : []),
    ["teacher-courses", "Khóa học"],
    ...(p.sessionHighlights.length ? [["teacher-session", "Buổi học"]] : []),
    ...(p.testimonials.length ? [["teacher-stories", "Cảm nhận"]] : []),
  ];
  return (
    <div
      className={`teacher-landing theme-${p.theme || "rose"} ${preview ? "is-preview" : ""}`}
      onClickCapture={
        preview
          ? (event) => {
              const link = (event.target as HTMLElement).closest("a");
              if (link && !link.getAttribute("href")?.startsWith("#"))
                event.preventDefault();
            }
          : undefined
      }
    >
      <nav className="tp-nav" aria-label="Trang thông tin giáo viên">
        <a className="tp-brand" href="#teacher-about">
          <span aria-hidden="true">✿</span>
          {name}
        </a>
        <div>
          {nav.map(([id, label]) => (
            <a key={id} href={"#" + id}>
              {label}
            </a>
          ))}
        </div>
        <a className="tp-button" href="#teacher-contact">
          Liên hệ
        </a>
      </nav>
      <section id="teacher-about" className="tp-hero">
        <div className="tp-portrait">
          <span className="tp-flower flower-one" aria-hidden="true">
            ✿
          </span>
          <span className="tp-flower flower-two" aria-hidden="true">
            ✳
          </span>
          {portrait ? (
            <img src={portrait} alt={`Ảnh của ${name}`} />
          ) : (
            <div className="tp-portrait-placeholder">
              <span>{name.trim().charAt(0)}</span>
              <p>
                Mỗi hành trình học tập
                <br />
                bắt đầu từ một kết nối.
              </p>
            </div>
          )}
          <span className="tp-photo-caption">GẶP GỠ GIÁO VIÊN CỦA BẠN</span>
          {p.yearsExperience != null && (
            <div className="tp-experience">
              <strong>{p.yearsExperience}</strong>
              <span>
                năm
                <br />
                giảng dạy
              </span>
            </div>
          )}
        </div>
        <div className="tp-intro">
          <p className="tp-kicker">Chào bạn, mình là</p>
          <h1>{name}</h1>
          <p className="tp-tagline">{p.tagline || t.subjects}</p>
          {audio && (
            <div className="tp-audio">
              <span aria-hidden="true">♫</span>
              <div>
                <strong>Nghe lời chào của giáo viên</strong>
                <audio
                  controls
                  preload="none"
                  src={audio}
                  aria-label="Audio giới thiệu giáo viên"
                />
              </div>
            </div>
          )}
          <dl className="tp-facts">
            {[
              ["Họ tên", p.fullName],
              ["Chuyên môn", t.subjects],
              ["Bằng cấp", p.qualifications],
              ["Chứng chỉ", p.certifications],
            ]
              .filter(([, v]) => !!v)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
          <p className="tp-bio">{t.bio}</p>
          <div className="tp-actions">
            <a className="tp-button" href="#teacher-courses">
              Khám phá khóa học{" "}
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M6 18 18 6M6 6h12v12" />
              </svg>
            </a>
            <a className="tp-button tp-outline" href="#teacher-contact">
              Nhắn cho giáo viên
            </a>
          </div>
        </div>
      </section>
      {(p.teachingStyle ||
        p.targetStudents ||
        p.classFormat ||
        p.supportPolicy) && (
        <section className="tp-section tp-quick">
          <div>
            <SectionTitle
              eyebrow="CÙNG HỌC THEO CÁCH CỦA BẠN"
              title="Một chút về lớp học"
            />
            {p.teachingStyle && <p className="tp-prose">{p.teachingStyle}</p>}
            {p.targetStudents && (
              <>
                <h3>Lớp học dành cho ai?</h3>
                <p className="tp-prose">{p.targetStudents}</p>
              </>
            )}
          </div>
          <div className="tp-paper">
            <span className="tp-mini-icon" aria-hidden="true">
              ✎
            </span>
            <h3>Thông tin nhanh</h3>
            {p.classFormat && (
              <>
                <h4>Hình thức & quy mô lớp</h4>
                <p className="tp-prose">{p.classFormat}</p>
              </>
            )}
            {p.supportPolicy && (
              <>
                <h4>Đồng hành ngoài giờ học</h4>
                <p className="tp-prose">{p.supportPolicy}</p>
              </>
            )}
            <a href="#teacher-contact" className="tp-text-link">
              Hỏi thêm về lớp học →
            </a>
          </div>
        </section>
      )}
      {p.faqs.length > 0 && (
        <section id="teacher-faq" className="tp-section tp-faq-layout">
          <div>
            <span className="tp-question-mark" aria-hidden="true">
              ?
            </span>
            <SectionTitle
              title="Những câu hỏi bạn có thể đang băn khoăn"
              description="Cùng tìm hiểu trước khi bắt đầu hành trình học tập nhé."
            />
            <a className="tp-button tp-outline" href="#teacher-contact">
              Mình có câu hỏi khác
            </a>
          </div>
          <div className="tp-faqs">
            {p.faqs.map((faq, i) => (
              <details key={i}>
                <summary>
                  {faq.question}
                  <span aria-hidden="true">+</span>
                </summary>
                <p className="tp-prose">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
      <section id="teacher-courses" className="tp-section">
        <SectionTitle
          eyebrow="CHỌN HÀNH TRÌNH PHÙ HỢP"
          title="Thông tin khóa học"
          description="Lịch học, học phí và số chỗ được cập nhật từ các khóa học đang tuyển sinh."
        />
        {t.courses.length ? (
          <div className="course-grid">
            {t.courses.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        ) : (
          <div className="tp-empty">
            <p>Giáo viên chưa có khóa học công khai.</p>
            <a href="#teacher-contact" className="tp-text-link">
              Gửi lời nhắn để tìm hiểu thêm →
            </a>
          </div>
        )}
      </section>
      {p.sessionHighlights.length > 0 && (
        <section id="teacher-session" className="tp-section">
          <SectionTitle
            eyebrow="KHÔNG CHỈ LÀ KIẾN THỨC"
            title="Một buổi học có gì?"
            description="Tìm hiểu cách giáo viên đồng hành cùng bạn trong từng buổi học."
          />
          <div className="tp-highlights">
            {p.sessionHighlights.map((h, i) => (
              <article key={i}>
                <span className="tp-step">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3>{h.title}</h3>
                <p className="tp-prose">{h.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      {p.testimonials.length > 0 && (
        <section id="teacher-stories" className="tp-section">
          <SectionTitle
            eyebrow="NHỮNG CÂU CHUYỆN ĐƯỢC CHIA SẺ"
            title="Cảm nhận học viên"
            description="Nội dung do giáo viên cung cấp, chưa được FindMyClass xác minh độc lập."
          />
          <div className="tp-testimonials">
            {p.testimonials.map((r, i) => (
              <figure key={i}>
                <span className="tp-quote" aria-hidden="true">
                  “
                </span>
                <blockquote>{r.quote}</blockquote>
                <figcaption>
                  <span className="tp-student-initial" aria-hidden="true">
                    {r.name.charAt(0)}
                  </span>
                  <div>
                    <strong>{r.name}</strong>
                    {r.course && <span>{r.course}</span>}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <section id="teacher-contact" className="tp-section tp-contact">
        <div>
          <p className="tp-kicker">CÙNG BẮT ĐẦU NHÉ</p>
          <h2>
            Chưa biết lớp nào
            <br />
            phù hợp với bạn?
          </h2>
          <p>
            Cứ để lại lời nhắn về mục tiêu học tập. Giáo viên sẽ liên hệ để cùng
            bạn tìm hướng đi phù hợp.
          </p>
          {p.publicPhone && (
            <a className="tp-phone" href={"tel:" + p.publicPhone}>
              ☎ {p.publicPhone}
            </a>
          )}
          <span className="tp-contact-flower" aria-hidden="true">
            ✿
          </span>
        </div>
        <div className="tp-paper">
          {preview ? (
            <>
              <h3>Gửi lời nhắn cho giáo viên</h3>
              <p>
                Biểu mẫu sẽ nhận lời nhắn từ học viên sau khi bạn lưu trang. Lời
                nhắn nằm trong hộp thư riêng của bạn.
              </p>
              <button type="button" className="tp-button" disabled>
                Xem trước biểu mẫu
              </button>
            </>
          ) : (
            <ContactForm teacher={t} />
          )}
        </div>
      </section>
      <div className="tp-signoff">
        Một kết nối nhỏ. Một hành trình học tập mới.{" "}
        <span aria-hidden="true">✿</span>
      </div>
    </div>
  );
}
function ContactForm({ teacher }: { teacher: Teacher }) {
  const user = useUser();
  const [sent, setSent] = useState(false);
  const client = useQueryClient();
  const message = useMutation({
    mutationFn: (body: unknown) =>
      api("/api/student/teachers/" + teacher.id + "/inquiries", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      setSent(true);
      void client.invalidateQueries({ queryKey: ["student-inquiries"] });
    },
  });
  if (user.isPending) return <Loading />;
  if (user.error)
    return <Retry error={user.error} retry={() => void user.refetch()} />;
  if (sent)
    return (
      <div role="status">
        <h3>Đã gửi lời nhắn!</h3>
        <p>
          Giáo viên sẽ liên hệ qua thông tin bạn đã cung cấp. Đây là yêu cầu tư
          vấn, chưa phải đăng ký nhập học.
        </p>
        <Link className="tp-text-link" to="/student/inquiries">
          Xem lời nhắn của tôi →
        </Link>
      </div>
    );
  if (!user.data)
    return (
      <>
        <h3>Gửi lời nhắn cho giáo viên</h3>
        <p>
          Đăng nhập bằng tài khoản học viên để gửi câu hỏi và theo dõi phản hồi.
        </p>
        <Link
          className="tp-button"
          to="/login"
          onClick={() => {
            sessionStorage.removeItem("pending-course");
            sessionStorage.setItem(
              "pending-teacher",
              String(teacher.id) + sourceSuffix(),
            );
          }}
        >
          Đăng nhập để nhắn tin
        </Link>
      </>
    );
  if (user.data.role !== "STUDENT")
    return (
      <>
        <h3>Gửi lời nhắn cho giáo viên</h3>
        <p>Biểu mẫu này dành cho tài khoản học viên.</p>
        {user.data.id === teacher.id && (
          <Link className="tp-text-link" to="/teacher/profile/edit">
            Chỉnh sửa trang của bạn →
          </Link>
        )}
      </>
    );
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    message.mutate({
      phone: f.get("phone"),
      message: f.get("message"),
      source: sourceQuery(),
      contactConsent: f.get("contactConsent") === "on",
    });
  }
  return (
    <form className="stack" onSubmit={submit}>
      <h3>Gửi lời nhắn cho giáo viên</h3>
      <label>
        Họ tên
        <input readOnly value={user.data.displayName} />
      </label>
      <label>
        Số điện thoại liên hệ
        <input
          name="phone"
          type="tel"
          required
          minLength={7}
          maxLength={30}
          autoComplete="tel"
        />
      </label>
      <label>
        Bạn muốn tìm hiểu điều gì?
        <textarea
          name="message"
          required
          maxLength={2000}
          rows={4}
          placeholder="Mục tiêu học tập, khóa học quan tâm hoặc câu hỏi của bạn…"
        />
      </label>
      <label className="check">
        <input type="checkbox" name="contactConsent" required />
        Tôi đồng ý chia sẻ tên, email và số điện thoại với giáo viên để được tư
        vấn.
      </label>
      <ErrorNotice error={message.error} />
      <button className="tp-button" disabled={message.isPending}>
        {message.isPending ? "Đang gửi…" : "Gửi lời nhắn"}
      </button>
      <small>
        Mỗi học viên có thể gửi một yêu cầu tư vấn cho mỗi giáo viên.
      </small>
    </form>
  );
}
export function TeacherPageEditor() {
  const q = useQuery({
    queryKey: ["teacher-page-edit"],
    queryFn: () => api<EditablePage>("/api/teacher/page"),
  });
  if (q.isPending) return <Loading />;
  if (q.error) return <Retry error={q.error} retry={() => void q.refetch()} />;
  return <PageEditor initial={q.data} />;
}
function PageEditor({ initial }: { initial: EditablePage }) {
  const [draft, setDraft] = useState({
    ...initial,
    page: { ...emptyPage, ...initial.page },
  });
  const [mode, setMode] = useState<"desktop" | "mobile">("desktop");
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<Error | null>(null);
  const [por, setPor] = useState("");
  const [audio, setAudio] = useState("");
  const urls = useRef<string[]>([]);
  const nav = useNavigate();
  const client = useQueryClient();
  useEffect(
    () => () => {
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );
  const q = useQuery({
    queryKey: ["teacher-courses"],
    queryFn: () => api<Course[]>("/api/teacher/courses"),
  });
  const change = <K extends keyof PageContent>(key: K, value: PageContent[K]) =>
    setDraft((d) => ({ ...d, page: { ...d.page, [key]: value } }));
  const save = useMutation({
    mutationFn: () =>
      api("/api/teacher/page", {
        method: "PUT",
        body: JSON.stringify({
          bio: draft.bio,
          subjects: draft.subjects,
          page: draft.page,
        }),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["teacher-page-edit"] });
      void client.invalidateQueries({ queryKey: ["public-teacher"] });
      void client.invalidateQueries({ queryKey: ["profile-edit"] });
      nav("/teacher/share");
    },
  });
  async function upload(kind: "PORTRAIT" | "AUDIO", file?: File) {
    if (!file) return;
    setUploading(kind);
    setUploadError(null);
    try {
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file);
      const result = await api<{ id: string }>("/api/teacher/media", {
        method: "POST",
        body: form,
      });
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      if (kind === "PORTRAIT") {
        change("portraitId", result.id);
        setPor(url);
      } else {
        change("introAudioId", result.id);
        setAudio(url);
      }
    } catch (e) {
      setUploadError(e as Error);
    } finally {
      setUploading(null);
    }
  }
  const text = (
    key: keyof Pick<
      PageContent,
      | "publicName"
      | "tagline"
      | "fullName"
      | "qualifications"
      | "certifications"
      | "teachingStyle"
      | "targetStudents"
      | "classFormat"
      | "supportPolicy"
      | "publicPhone"
    >,
    label: string,
    max: number,
    multiline = false,
  ) => (
    <label>
      {label}
      {multiline ? (
        <textarea
          rows={3}
          maxLength={max}
          value={draft.page[key] || ""}
          onChange={(e) => change(key, e.target.value)}
        />
      ) : (
        <input
          maxLength={max}
          value={draft.page[key] || ""}
          onChange={(e) => change(key, e.target.value)}
        />
      )}
    </label>
  );
  return (
    <section className="feature-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">TRANG TUYỂN SINH CỦA BẠN</p>
          <h1>Thiết kế trang giáo viên</h1>
          <p>
            Điền thông tin của bạn. Bản xem trước cập nhật ngay khi chỉnh sửa.
          </p>
        </div>
        <Link to="/teacher/share">← Chia sẻ trang</Link>
      </div>
      <TeacherNav />
      <div className="tp-editor-layout">
        <form
          className="panel stack tp-editor-form"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <nav className="tp-editor-jumps" aria-label="Các phần chỉnh sửa">
            <a href="#edit-intro">Giới thiệu</a>
            <a href="#edit-media">Ảnh & audio</a>
            <a href="#edit-class">Lớp học</a>
            <a href="#edit-faq">Hỏi đáp</a>
            <a href="#edit-stories">Cảm nhận</a>
          </nav>
          <fieldset id="edit-intro">
            <legend>1. Giới thiệu giáo viên</legend>
            <div className="stack">
              {text("publicName", "Tên hiển thị trên trang", 100)}
              {text("tagline", "Dòng giới thiệu ngắn", 160)}
              {text("fullName", "Họ và tên đầy đủ (công khai)", 160)}
              <label>
                Số năm giảng dạy
                <input
                  type="number"
                  min="0"
                  max="80"
                  value={draft.page.yearsExperience ?? ""}
                  onChange={(e) =>
                    change(
                      "yearsExperience",
                      e.target.value === "" ? null : Number(e.target.value),
                    )
                  }
                />
              </label>
              <label>
                Môn học bạn giảng dạy
                <input
                  required
                  maxLength={500}
                  value={draft.subjects}
                  onChange={(e) =>
                    setDraft({ ...draft, subjects: e.target.value })
                  }
                />
              </label>
              {text("qualifications", "Bằng cấp", 1000, true)}
              {text("certifications", "Chứng chỉ", 1000, true)}
              <label>
                Giới thiệu về bạn
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                />
              </label>
              <label>
                Màu trang
                <select
                  value={draft.page.theme || "rose"}
                  onChange={(e) =>
                    change("theme", e.target.value as "rose" | "sage")
                  }
                >
                  <option value="rose">Hồng & kem</option>
                  <option value="sage">Xanh lá & kem</option>
                </select>
              </label>
            </div>
          </fieldset>
          <fieldset id="edit-media">
            <legend>2. Ảnh & lời chào bằng audio</legend>
            <div className="stack">
              <label>
                Ảnh đại diện (PNG/JPEG, tối đa 3 MB)
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  disabled={!!uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void upload("PORTRAIT", f);
                  }}
                />
              </label>
              {draft.page.portraitId && (
                <>
                  <img
                    className="tp-editor-photo"
                    src={por || mediaUrl(draft.page.portraitId)}
                    alt="Ảnh đại diện xem trước"
                  />
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => {
                      change("portraitId", "");
                      setPor("");
                    }}
                  >
                    Gỡ ảnh
                  </button>
                </>
              )}
              <label>
                Audio giới thiệu (MP3/M4A/OGG/WAV, tối đa 8 MB)
                <input
                  type="file"
                  accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,.m4a"
                  disabled={!!uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void upload("AUDIO", f);
                  }}
                />
              </label>
              {draft.page.introAudioId && (
                <>
                  <audio
                    controls
                    src={audio || mediaUrl(draft.page.introAudioId)}
                    aria-label="Audio xem trước"
                  />
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => {
                      change("introAudioId", "");
                      setAudio("");
                    }}
                  >
                    Gỡ audio
                  </button>
                </>
              )}
              {uploading && <p role="status">Đang tải tệp…</p>}
              <ErrorNotice error={uploadError} />
              <small>
                Chỉ tải nội dung bạn có quyền sử dụng. Tệp được lưu ở bước tải
                lên và chỉ công khai khi bạn lưu hồ sơ.
              </small>
            </div>
          </fieldset>
          <fieldset id="edit-class">
            <legend>3. Cách giảng dạy & thông tin lớp</legend>
            <div className="stack">
              {text("teachingStyle", "Phong cách giảng dạy", 2000, true)}
              {text("targetStudents", "Lớp học dành cho ai?", 1000, true)}
              {text("classFormat", "Hình thức & quy mô lớp", 300, true)}
              {text("supportPolicy", "Hỗ trợ ngoài giờ học", 1000, true)}
              {text(
                "publicPhone",
                "Số điện thoại công khai (không bắt buộc)",
                30,
              )}
              <small>
                Chỉ nhập số điện thoại nếu bạn muốn mọi người xem được trên
                trang.
              </small>
              <h3>Một buổi học có gì?</h3>
              {draft.page.sessionHighlights.map((h, i) => (
                <div className="tp-editor-item" key={i}>
                  <label>
                    Tiêu đề hoạt động {i + 1}
                    <input
                      required
                      maxLength={80}
                      value={h.title}
                      onChange={(e) =>
                        change(
                          "sessionHighlights",
                          draft.page.sessionHighlights.map((v, j) =>
                            j === i ? { ...v, title: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Mô tả hoạt động {i + 1}
                    <textarea
                      required
                      maxLength={500}
                      value={h.description}
                      onChange={(e) =>
                        change(
                          "sessionHighlights",
                          draft.page.sessionHighlights.map((v, j) =>
                            j === i ? { ...v, description: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      change(
                        "sessionHighlights",
                        draft.page.sessionHighlights.filter((_, j) => j !== i),
                      )
                    }
                  >
                    Xóa hoạt động {i + 1}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="secondary"
                disabled={draft.page.sessionHighlights.length >= 6}
                onClick={() =>
                  change("sessionHighlights", [
                    ...draft.page.sessionHighlights,
                    { title: "", description: "" },
                  ])
                }
              >
                + Thêm hoạt động
              </button>
            </div>
          </fieldset>
          <fieldset id="edit-faq">
            <legend>4. Câu hỏi thường gặp</legend>
            <div className="stack">
              {draft.page.faqs.map((f, i) => (
                <div className="tp-editor-item" key={i}>
                  <label>
                    Câu hỏi {i + 1}
                    <input
                      required
                      maxLength={200}
                      value={f.question}
                      onChange={(e) =>
                        change(
                          "faqs",
                          draft.page.faqs.map((v, j) =>
                            j === i ? { ...v, question: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Trả lời {i + 1}
                    <textarea
                      required
                      maxLength={1000}
                      value={f.answer}
                      onChange={(e) =>
                        change(
                          "faqs",
                          draft.page.faqs.map((v, j) =>
                            j === i ? { ...v, answer: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      change(
                        "faqs",
                        draft.page.faqs.filter((_, j) => j !== i),
                      )
                    }
                  >
                    Xóa câu hỏi {i + 1}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="secondary"
                disabled={draft.page.faqs.length >= 8}
                onClick={() =>
                  change("faqs", [
                    ...draft.page.faqs,
                    { question: "", answer: "" },
                  ])
                }
              >
                + Thêm câu hỏi
              </button>
            </div>
          </fieldset>
          <fieldset id="edit-stories">
            <legend>5. Cảm nhận học viên</legend>
            <div className="stack">
              <p>
                Chỉ đăng nội dung đã được học viên đồng ý chia sẻ. Đây là nội
                dung do bạn cung cấp, không phải đánh giá được nền tảng xác
                minh.
              </p>
              {draft.page.testimonials.map((r, i) => (
                <div className="tp-editor-item" key={i}>
                  <label>
                    Tên học viên {i + 1}
                    <input
                      required
                      maxLength={100}
                      value={r.name}
                      onChange={(e) =>
                        change(
                          "testimonials",
                          draft.page.testimonials.map((v, j) =>
                            j === i ? { ...v, name: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Khóa học của học viên {i + 1}
                    <input
                      maxLength={100}
                      value={r.course}
                      onChange={(e) =>
                        change(
                          "testimonials",
                          draft.page.testimonials.map((v, j) =>
                            j === i ? { ...v, course: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Cảm nhận {i + 1}
                    <textarea
                      required
                      maxLength={1000}
                      value={r.quote}
                      onChange={(e) =>
                        change(
                          "testimonials",
                          draft.page.testimonials.map((v, j) =>
                            j === i ? { ...v, quote: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      change(
                        "testimonials",
                        draft.page.testimonials.filter((_, j) => j !== i),
                      )
                    }
                  >
                    Xóa cảm nhận {i + 1}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="secondary"
                disabled={draft.page.testimonials.length >= 6}
                onClick={() =>
                  change("testimonials", [
                    ...draft.page.testimonials,
                    { name: "", course: "", quote: "" },
                  ])
                }
              >
                + Thêm cảm nhận
              </button>
            </div>
          </fieldset>
          <ErrorNotice error={save.error} />
          <div className="tp-editor-save">
            <button
              className="primary"
              disabled={save.isPending || !!uploading}
            >
              {save.isPending ? "Đang lưu…" : "Lưu hồ sơ"}
            </button>
            <span>Các thay đổi chỉ công khai sau khi lưu.</span>
          </div>
        </form>
        <aside className="tp-editor-preview">
          <div className="tp-preview-toolbar">
            <strong>Xem trước trực tiếp</strong>
            <div>
              <button
                type="button"
                aria-pressed={mode === "desktop"}
                onClick={() => setMode("desktop")}
              >
                Máy tính
              </button>
              <button
                type="button"
                aria-pressed={mode === "mobile"}
                onClick={() => setMode("mobile")}
              >
                Điện thoại
              </button>
            </div>
          </div>
          <div
            className={
              "tp-preview-scroll " + (mode === "mobile" ? "mobile-preview" : "")
            }
          >
            <TeacherPageView
              preview
              teacher={{
                id: initial.id,
                name: initial.name,
                bio: draft.bio,
                subjects: draft.subjects,
                page: draft.page,
                courses: q.data?.filter((c) => c.status === "PUBLISHED") || [],
              }}
              portraitPreview={por}
              audioPreview={audio}
            />
          </div>
        </aside>
      </div>
    </section>
  );
}
export function TeacherInquiries({ student = false }: { student?: boolean }) {
  const key = student ? "student-inquiries" : "teacher-inquiries";
  const client = useQueryClient();
  const q = useQuery({
    queryKey: [key],
    queryFn: () =>
      api<Inquiry[]>(
        "/api/" + (student ? "student" : "teacher") + "/inquiries",
      ),
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Inquiry["status"] }) =>
      api("/api/teacher/inquiries/" + id, {
        method: "PUT",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => void client.invalidateQueries({ queryKey: [key] }),
  });
  return (
    <section className="feature-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">FINDMYCLASS</p>
          <h1>{student ? "Lời nhắn của tôi" : "Lời nhắn tư vấn"}</h1>
          <p>
            Các yêu cầu tư vấn gửi từ trang giáo viên. Đây chưa phải đăng ký
            nhập học.
          </p>
        </div>
      </div>
      {!student && <TeacherNav />}
      {student && <Link to="/student">← Trang học viên</Link>}
      {q.isPending ? (
        <Loading />
      ) : q.error ? (
        <Retry error={q.error} retry={() => void q.refetch()} />
      ) : (
        <div className="management-list">
          {!q.data.length && (
            <div className="empty-state">Chưa có lời nhắn.</div>
          )}
          {q.data.map((i) => (
            <article className="panel" key={i.id}>
              <span className="pill">{inquiryStatus[i.status]}</span>
              <h2>{student ? i.teacherName : i.studentName}</h2>
              <p>{timestamp(i.createdAt)}</p>
              {!student && (
                <p>
                  <a href={"mailto:" + i.email}>{i.email}</a> ·{" "}
                  <a href={"tel:" + i.phone}>{i.phone}</a> · Nguồn: {i.source}
                </p>
              )}
              <p className="preserve-lines">{i.message}</p>
              {!student && (
                <label>
                  Trạng thái tư vấn
                  <select
                    value={i.status}
                    disabled={update.isPending}
                    onChange={(e) =>
                      update.mutate({
                        id: i.id,
                        status: e.target.value as Inquiry["status"],
                      })
                    }
                  >
                    {Object.entries(inquiryStatus).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </article>
          ))}
        </div>
      )}
      <ErrorNotice error={update.error} />
    </section>
  );
}
