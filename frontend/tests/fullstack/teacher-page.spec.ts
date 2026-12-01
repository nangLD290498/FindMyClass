import { test, expect, type BrowserContext } from "@playwright/test";
async function login(
  c: BrowserContext,
  subject: string,
  role: "TEACHER" | "STUDENT",
) {
  const csrf = await (
    await c.request.get("http://localhost:8081/api/auth/csrf")
  ).json();
  const r = await c.request.post(
    `http://localhost:8081/__test/login?subject=${subject}&role=${role}`,
    { headers: { [csrf.headerName]: csrf.token } },
  );
  expect(r.ok()).toBeTruthy();
  return r.json();
}
async function mutate(
  c: BrowserContext,
  path: string,
  data: unknown,
  method = "POST",
) {
  const csrf = await (await c.request.get("/api/auth/csrf")).json();
  const r = await c.request.fetch(path, {
    method,
    headers: { [csrf.headerName]: csrf.token },
    data,
  });
  expect(r.ok()).toBeTruthy();
  return r.json();
}
function wav() {
  const samples = 8000;
  const b = Buffer.alloc(44 + samples * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + samples * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++)
    b.writeInt16LE(
      Math.round(Math.sin((i / 8000) * 2 * Math.PI * 440) * 500),
      44 + i * 2,
    );
  return b;
}

test("teacher edits rich profile, publishes media, and receives a private consultation request", async ({
  browser,
}) => {
  const suffix = Date.now();
  const teacher = await browser.newContext({
    baseURL: "http://localhost:5174",
  });
  const identity = await login(
    teacher,
    "test-page-teacher-" + suffix,
    "TEACHER",
  );
  for (const [i, title] of [
    "Toán nền tảng — bắt đầu từ sự tự tin",
    "Toán lớp 10 — vững kiến thức, chắc tư duy",
  ].entries()) {
    const c = await mutate(teacher, "/api/teacher/courses", {
      title,
      description:
        "Từng bước hiểu bản chất, luyện tập qua ví dụ thực tế và xây dựng phương pháp tự học.",
      subject: "Toán",
      level: i ? "Lớp 10" : "Cơ bản",
      area: "TP. Hồ Chí Minh",
      location: i ? "Trung tâm học tập Quận 3" : "Zoom",
      mode: i ? "OFFLINE" : "ONLINE",
      tuition: i ? 1800000 : 1200000,
      capacity: i ? 12 : 8,
      startDate: "2030-01-01",
      endDate: "2030-04-01",
      meetings: [{ weekday: i ? 3 : 1, startTime: "18:00", endTime: "19:30" }],
    });
    await mutate(
      teacher,
      `/api/teacher/courses/${c.id}/status`,
      { status: "PUBLISHED" },
      "PUT",
    );
  }
  const p = await teacher.newPage();
  await p.goto("/teacher/profile/edit");
  await p.getByLabel("Tên hiển thị trên trang", { exact: true }).fill("Cô Mai");
  await p
    .getByLabel("Dòng giới thiệu ngắn")
    .fill("Cùng bạn tìm niềm vui trong từng bài Toán.");
  await p.getByLabel("Họ và tên đầy đủ").fill("Nguyễn Hoàng Mai");
  await p.getByLabel("Số năm giảng dạy").fill("8");
  await p.getByLabel("Môn học bạn giảng dạy").fill("Toán nền tảng & Toán THPT");
  await p.getByLabel("Bằng cấp", { exact: true }).fill("Cử nhân Sư phạm Toán");
  await p.getByLabel("Chứng chỉ", { exact: true }).fill("Nghiệp vụ sư phạm");
  await p
    .getByRole("textbox", { name: "Giới thiệu về bạn", exact: true })
    .fill(
      "Mình tin rằng ai cũng có thể học tốt Toán khi được hướng dẫn đúng cách. Cùng mình xây nền tảng vững chắc, học từ những điều nhỏ nhất và tự tin tiến bộ mỗi ngày nhé.",
    );
  await p
    .getByLabel("Phong cách giảng dạy")
    .fill(
      "Chậm một chút để hiểu sâu hơn. Mỗi bài học bắt đầu bằng một câu hỏi gần gũi, đi qua những ví dụ dễ hiểu và kết thúc bằng điều bạn có thể tự làm.",
    );
  await p
    .getByLabel("Lớp học dành cho ai?", { exact: true })
    .fill(
      "Học sinh cần củng cố kiến thức, những bạn chưa tự tin với môn Toán và muốn xây dựng thói quen tự học.",
    );
  await p
    .getByLabel("Hình thức & quy mô lớp")
    .fill("Lớp nhỏ 8–12 học viên · Trực tuyến và trực tiếp");
  await p
    .getByLabel("Hỗ trợ ngoài giờ học")
    .fill("Giải đáp bài tập trong nhóm lớp và gửi nhận xét sau mỗi tuần.");
  const image = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 600;
    const g = c.getContext("2d")!;
    const gradient = g.createLinearGradient(0, 0, 480, 600);
    gradient.addColorStop(0, "#f2d9d6");
    gradient.addColorStop(1, "#e4e6d6");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 480, 600);
    g.fillStyle = "#fff8e8";
    g.beginPath();
    g.arc(355, 130, 90, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ad3657";
    g.font = "italic 230px Georgia";
    g.textAlign = "center";
    g.fillText("M", 240, 350);
    g.font = "20px Georgia";
    g.fillStyle = "#694b50";
    g.fillText("Cùng học, cùng tiến bộ.", 240, 455);
    return c.toDataURL("image/png").split(",")[1];
  });
  await p
    .getByLabel("Ảnh đại diện (PNG/JPEG, tối đa 3 MB)", { exact: true })
    .setInputFiles({
      name: "teacher-fixture.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    });
  await expect(
    p.getByAltText("Ảnh đại diện xem trước", { exact: true }),
  ).toBeVisible();
  await p
    .getByLabel("Audio giới thiệu (MP3/M4A/OGG/WAV, tối đa 8 MB)", {
      exact: true,
    })
    .setInputFiles({ name: "intro.wav", mimeType: "audio/wav", buffer: wav() });
  await expect(
    p.getByRole("button", { name: "Gỡ audio", exact: true }),
  ).toBeVisible();
  for (const [title, description] of [
    ["Khởi động nhẹ nhàng", "Ôn lại kiến thức cũ bằng những câu hỏi ngắn."],
    ["Hiểu từ bản chất", "Cùng khám phá ý tưởng qua ví dụ gần gũi."],
    ["Tự tin thực hành", "Thử sức, trao đổi và nhận góp ý ngay trong lớp."],
  ]) {
    await p
      .getByRole("button", { name: "+ Thêm hoạt động", exact: true })
      .click();
    const i = await p.getByLabel(/Tiêu đề hoạt động/).count();
    await p.getByLabel("Tiêu đề hoạt động " + i, { exact: true }).fill(title);
    await p
      .getByLabel("Mô tả hoạt động " + i, { exact: true })
      .fill(description);
  }
  for (const [question, answer] of [
    [
      "Mất gốc có học được không?",
      "Có nhé. Mình sẽ cùng bạn kiểm tra nền tảng và bắt đầu từ phần kiến thức phù hợp.",
    ],
    [
      "Lớp học online hay trực tiếp?",
      "Bạn có thể chọn lớp online qua Zoom hoặc lớp trực tiếp theo thông tin từng khóa học.",
    ],
    [
      "Có được hỏi bài ngoài giờ học không?",
      "Bạn có thể gửi câu hỏi trong nhóm lớp. Mình sẽ phản hồi theo thời gian hỗ trợ đã thống nhất.",
    ],
  ]) {
    await p
      .getByRole("button", { name: "+ Thêm câu hỏi", exact: true })
      .click();
    const i = await p.getByLabel(/^Câu hỏi \d/).count();
    await p.getByLabel("Câu hỏi " + i, { exact: true }).fill(question);
    await p.getByLabel("Trả lời " + i, { exact: true }).fill(answer);
  }
  await p.getByRole("button", { name: "+ Thêm cảm nhận", exact: true }).click();
  await p.getByLabel("Tên học viên 1", { exact: true }).fill("Học viên A");
  await p
    .getByLabel("Khóa học của học viên 1", { exact: true })
    .fill("Toán nền tảng");
  await p
    .getByLabel("Cảm nhận 1", { exact: true })
    .fill(
      "Em không còn ngại đặt câu hỏi. Mỗi buổi học đều giúp em hiểu thêm một chút và tự tin hơn.",
    );
  await p.getByRole("button", { name: "Điện thoại", exact: true }).click();
  await expect(p.locator(".mobile-preview .tp-intro h1")).toHaveText("Cô Mai");
  await p
    .getByRole("heading", { name: "Thiết kế trang giáo viên", exact: true })
    .scrollIntoViewIfNeeded();
  await p.screenshot({
    path: "test-results/screenshots/teacher-page-editor.png",
    fullPage: false,
  });
  await p.getByRole("button", { name: "Lưu hồ sơ", exact: true }).click();
  await expect(p).toHaveURL(/\/teacher\/share$/);
  const student = await browser.newContext({
    baseURL: "http://localhost:5174",
  });
  await login(student, "test-page-student-" + suffix, "STUDENT");
  const s = await student.newPage();
  await s.goto(`/teachers/${identity.id}?utm_source=facebook`);
  await expect(
    s.getByRole("heading", { name: "Cô Mai", exact: true }),
  ).toBeVisible();
  await expect(
    s.getByText("Cử nhân Sư phạm Toán", { exact: true }),
  ).toBeVisible();
  await expect(s.getByAltText("Ảnh của Cô Mai", { exact: true })).toBeVisible();
  await expect(
    s.getByText("chưa được FindMyClass xác minh độc lập.", { exact: false }),
  ).toBeVisible();
  const audio = s.locator("audio");
  await audio.evaluate((a) => {
    a.load();
  });
  await expect.poll(() => audio.evaluate((a) => a.duration)).toBe(1);
  await s
    .locator("summary")
    .filter({ hasText: "Mất gốc có học được không?" })
    .click();
  await expect(
    s.getByText(
      "Có nhé. Mình sẽ cùng bạn kiểm tra nền tảng và bắt đầu từ phần kiến thức phù hợp.",
      { exact: true },
    ),
  ).toBeVisible();
  await s.screenshot({
    path: "test-results/screenshots/teacher-page-desktop.png",
    fullPage: true,
  });
  await s
    .locator(".tp-hero")
    .screenshot({ path: "test-results/screenshots/teacher-page-hero.png" });
  await s.setViewportSize({ width: 375, height: 812 });
  expect(
    await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  await s.screenshot({
    path: "test-results/screenshots/teacher-page-mobile.png",
    fullPage: true,
  });
  await s
    .getByLabel("Số điện thoại liên hệ", { exact: true })
    .fill("0901234567");
  await s
    .getByLabel("Bạn muốn tìm hiểu điều gì?", { exact: true })
    .fill("Em muốn tìm lớp Toán phù hợp với nền tảng hiện tại.");
  await s
    .getByLabel(
      "Tôi đồng ý chia sẻ tên, email và số điện thoại với giáo viên để được tư vấn.",
      { exact: true },
    )
    .check();
  await s.getByRole("button", { name: "Gửi lời nhắn", exact: true }).click();
  await expect(
    s.getByRole("heading", { name: "Đã gửi lời nhắn!", exact: true }),
  ).toBeVisible();
  await p.goto("/teacher/inquiries");
  await expect(
    p.getByText("Em muốn tìm lớp Toán phù hợp với nền tảng hiện tại.", {
      exact: true,
    }),
  ).toBeVisible();
  await p
    .getByRole("combobox", { name: "Trạng thái tư vấn", exact: true })
    .selectOption("CONTACTED");
  await expect(p.locator(".management-list .pill")).toHaveText("Đã liên hệ");
  await s.goto("/student/inquiries");
  await expect(s.locator(".management-list .pill")).toHaveText("Đã liên hệ");
  await teacher.close();
  await student.close();
});
