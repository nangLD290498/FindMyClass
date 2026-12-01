export type PageContent = {
  publicName: string;
  tagline: string;
  fullName: string;
  yearsExperience: number | null;
  qualifications: string;
  certifications: string;
  teachingStyle: string;
  targetStudents: string;
  classFormat: string;
  supportPolicy: string;
  publicPhone: string;
  portraitId: string;
  introAudioId: string;
  theme: "rose" | "sage";
  faqs: { question: string; answer: string }[];
  sessionHighlights: { title: string; description: string }[];
  testimonials: { name: string; course: string; quote: string }[];
};
export type EditablePage = {
  id: number;
  name: string;
  bio: string;
  subjects: string;
  page: PageContent;
};
export const emptyPage: PageContent = {
  publicName: "",
  tagline: "",
  fullName: "",
  yearsExperience: null,
  qualifications: "",
  certifications: "",
  teachingStyle: "",
  targetStudents: "",
  classFormat: "",
  supportPolicy: "",
  publicPhone: "",
  portraitId: "",
  introAudioId: "",
  theme: "rose",
  faqs: [],
  sessionHighlights: [],
  testimonials: [],
};
export type Inquiry = {
  id: number;
  teacherId: number;
  teacherName: string;
  studentName: string;
  email: string;
  phone: string;
  message: string;
  source: string;
  status: "NEW" | "CONTACTED" | "CLOSED";
  createdAt: string;
};
export const inquiryStatus = {
  NEW: "Mới",
  CONTACTED: "Đã liên hệ",
  CLOSED: "Đã đóng",
};
export const mediaUrl = (id: string | null | undefined) =>
  id ? "/api/public/teacher-media/" + encodeURIComponent(id) : "";
