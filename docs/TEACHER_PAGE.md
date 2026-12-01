# Teacher Information Page

Updated: 1 December 2026.

The uploaded reference video was used for the page structure and visual direction: a cream/pink personal introduction, large portrait, introductory audio, quick facts, FAQs, course cards, lesson highlights, student stories, and a contact form. The page uses each teacher's own data; the video creator's identity, artwork, credentials, prices, and student quotes are not copied into application data.

## Public page and editor

- Public route remains `/teachers/:id`; existing share links, source tracking, and QR codes continue to work.
- `/teacher/profile/edit` now opens the richer page editor, with live desktop/mobile previews. Changes are published only after saving. Outside-page links in the preview do not navigate away from unsaved edits.
- Optional fields: public display name, tagline, full name, years of teaching, qualifications, certificates, teaching style, target students, class format/size, support policy, and public phone number.
- Add up to eight FAQs, six lesson highlights, and six teacher-supplied student stories. List entries have bounded text lengths. Empty optional sections are hidden.
- Student stories are explicitly labeled as supplied by the teacher and not independently verified by FindMyClass. The editor asks teachers to obtain permission before sharing a student's name or quote. There are no fabricated ratings or verification badges.
- Teachers can choose cream/pink or cream/sage themes. Course details, tuition, available seats, dates, and enrollment continue to come from actual published courses.
- Existing profiles without new content still render. The original biography/subject onboarding endpoint preserves rich page content on subsequent updates.

## Portrait and audio

- Upload requires a signed-in teacher with a completed profile and a CSRF token.
- Portrait: PNG/JPEG, up to 3 MiB and 20 megapixels. The server checks the image signature, decodes it, resizes width to at most 1200 pixels, and re-encodes it as JPEG, dropping uploaded metadata.
- Intro audio: MP3/M4A/OGG/WAV, up to 8 MiB. The server checks supported container signatures; this is not a comprehensive codec/malware scan. Public delivery uses an explicit audio MIME type and supports byte ranges for playback.
- Media is stored in MySQL LONGBLOBs (and BLOBs in H2 tests) by Flyway V3, not in frontend assets or external image/QR services. The upload returns an opaque media ID.
- An upload becomes public only when linked to the uploader's saved profile, with the matching asset kind. Linking another teacher's upload, or an audio asset as a portrait, is rejected.
- Removing/replacing a saved reference makes its old public URL return 404. Unlinked bytes remain in the database; automatic cleanup, storage quotas, and large-scale object storage remain future operational work. Include BLOB data in database backup/capacity planning.
- The editor uses temporary local previews before publication. No raw HTML, user-supplied executable markup, or arbitrary remote media URL is rendered.

## Consultation messages

- The form on the teacher page creates a consultation inquiry, distinct from a course application and not a promise of enrollment.
- Existing policy remains: visitors can browse, but only signed-in students may send inquiries, with explicit contact-sharing consent.
- Name/email come from the signed-in account; phone and message are validated. The source uses the current page's `utm_source`, sanitized as for applications.
- One inquiry per student/teacher pair, including after closure. Duplicate creation is rejected, with database uniqueness and student-row locking. This first version is not an ongoing chat or notification service.
- Teachers see their own inquiries at `/teacher/inquiries` and can mark them New, Contacted, or Closed. Students see only their own inquiries at `/student/inquiries`.
- No public endpoint exposes inquiry data. A teacher cannot read or update another teacher's inbox.
- No email, SMS, or Zalo message is sent automatically. The optional public phone number is displayed only when explicitly entered by the teacher.
- Existing application/conversion analytics continue to count course applications, not consultation inquiries; the two workflows are not mixed.

## API additions

| Method | Endpoint | Access |
|---|---|---|
| GET / PUT | `/api/teacher/page` | Current teacher's own profile |
| POST multipart | `/api/teacher/media` (`kind`, `file`) | Current teacher; CSRF required |
| GET | `/api/public/teacher-media/:id` | Only assets linked to a saved public profile |
| POST | `/api/student/teachers/:id/inquiries` | Student; CSRF and consent required |
| GET | `/api/teacher/inquiries` | Owning teacher |
| PUT | `/api/teacher/inquiries/:id` | Owning teacher; CSRF required |
| GET | `/api/student/inquiries` | Owning student |

The existing public teacher DTO gains `page` while retaining `id`, `name`, `bio`, `subjects`, and `courses`.

## Local setup and verification

No new dependency installation is required for this increment. Follow the README; the backend applies V3 automatically on startup. Back up useful data before migrations. Spring multipart limits are 8 MiB per file and 9 MiB per request; portrait validation enforces the smaller 3 MiB limit.

```bash
cd backend
./mvnw verify
cd ..
# For MySQL validation, follow README to provision a dedicated test database
# and set SPRING_DATASOURCE_URL/USERNAME/PASSWORD securely, then run:
cd backend
./mvnw verify
cd ..
cd frontend
npm run build
npm run format:check
npm test
npm run test:fullstack
```

Use `CHROMIUM_PATH` when a system Chromium is available. Full-stack tests use the previously established test-only OIDC fixture and a real HTTP backend with an isolated H2 database; they do not establish real Google login or physical iPhone/Safari behavior. The new scenario covers editing, image/audio upload, actual WAV metadata decoding in Chromium, FAQs, mobile-width layout, persistence, and teacher/student inbox flow. Portrait illustrations and identities in screenshots are synthetic test data.

## Validation results — 1 December 2026

- Frontend production build and Prettier checks passed.
- Before integration of the remote MySQL change: 21 tests passed on H2 and 21 on Oracle. Those Oracle results describe the earlier implementation, not the current MySQL configuration.
- Browser-to-real-backend suite: all three scenarios passed, including the new rich-profile/media/inquiry scenario. The new scenario was rerun successfully after the final visual adjustment.
- Existing mocked authentication UI suite: all ten tests passed.
- Inspected desktop, editor, and 375px-wide mobile screenshots; no horizontal overflow was observed at that viewport. This is a Chromium viewport check, not a physical iPhone/Safari certification.
- Confirmed that production packaging excludes test login fixtures and test classes. Genuine Google OAuth remains a separate manual check.

### Validation after integrating the MySQL switch

The remote MySQL migration was retained. V3 now uses MySQL `LONGTEXT`/`LONGBLOB`, `BIGINT`, and named foreign keys. After integration, all 21 backend tests passed on H2 in MySQL mode and all 21 passed on a separate MySQL 8.4 test database, including migration/schema validation, media round trips, and private inquiries. All three full-stack browser scenarios also passed.
