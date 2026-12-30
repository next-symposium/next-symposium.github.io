export const categories = ["구두", "포스터", "교류", "운영"];
export const maxUniversities = 21;
export const maxPortraitBytes = 40 * 1024;
export const maxGalleryPhotoBytes = 220 * 1024;
export const maxContentBytes = 8 * 1024 * 1024;
export const defaultTitleHighlightColor = "#d9fa78";
export const textSizeLimits = { min: 12, max: 48 };
export const presentationTitleSizes = { ...textSizeLimits, default: 16 };

const universityLogos = new Map([
  ["서울대학교", "snu"],
  ["서울대", "snu"],
  ["서울시립대학교", "uos"],
  ["서울시립대", "uos"],
  ["연세대학교", "yonsei"],
  ["연세대", "yonsei"],
  ["차의과학대학교", "cha"],
  ["차의과학대", "cha"],
  ["CHAUniversity", "cha"],
  ["포항공과대학교", "postech"],
  ["포항공대", "postech"],
  ["POSTECH", "postech"],
  ["한국체육대학교", "knsu"],
  ["한국체대", "knsu"],
]);

export function universityLogo(name) {
  return universityLogos.get(name.trim().replace(/\s+/g, "").replace(/\(POSTECH\)$/i, ""));
}

export function nextUniversityId(preferred, used) {
  let id = preferred;
  for (let suffix = 2; used.has(id); suffix++) {
    id = preferred.slice(0, 59) + "-" + suffix;
  }
  used.add(id);
  return id;
}

export function universityPageHref(id, preview = false) {
  const query = new URLSearchParams({ school: id });
  if (preview) query.set("preview", "1");
  return "./university.html?" + query.toString();
}

export function emptyPerson() {
  return { name: "", position: "", description: "", photo: "" };
}

function defaultFacultySections() {
  return [{ title: "주요 약력", content: "" }, { title: "연구 분야", content: "" }];
}

export function emptyUniversityProfile() {
  return {
    labName: "",
    description: "",
    website: "",
    pi: { ...emptyPerson(), sections: defaultFacultySections() },
    students: [],
  };
}

export function secureLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

export function validEmail(value) {
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(value);
}

export function validTitleColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function checkedText(value, label, max, { required = false, preserveWhitespace = false } = {}) {
  const text = typeof value === "string" ? (preserveWhitespace ? value : value.trim()) : "";
  if (typeof value !== "string" || text.length > max || (required && !text.trim())) {
    throw new Error(label + " 항목을 확인해주세요. " + (required ? "1–" : "최대 ") + max + "자까지 입력할 수 있습니다.");
  }
  return text;
}

function checkedHighlight(value, label, max) {
  const color = value?.color ?? defaultTitleHighlightColor;
  if (!validTitleColor(color)) throw new Error(label + "의 강조 색상을 확인해주세요.");
  return {
    text: checkedText(value?.text ?? "", label + "에서 강조할 글자", max),
    color: color.toLowerCase(),
  };
}

function checkedList(value, label, max, validateEntry) {
  if (!Array.isArray(value) || value.length > max) {
    throw new Error(label + " 항목은 최대 " + max + "개까지 입력할 수 있습니다.");
  }
  return value.map((entry) => validateEntry(entry ?? {}));
}

function checkedApplication(value, label) {
  const url = checkedText(value?.url, label + " 링크", 1200);
  if (url && !secureLink(url)) throw new Error(label + " 링크는 https:// 주소를 입력해주세요.");
  return {
    deadline: checkedText(value?.deadline, label + " 마감일", 90),
    url,
    note: checkedText(value?.note, label + " 안내", 450),
  };
}

function checkedPhoto(value, label, maxBytes) {
  if (value === "" || value == null) return "";
  const maxEncodedLength = Math.ceil(maxBytes / 3) * 4;
  const error = () => new Error(label + " 사진 형식 또는 용량을 확인해주세요.");
  if (typeof value !== "string" || value.length > maxEncodedLength + 32) throw error();
  const match = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw error();

  const [, type, encoded] = match;
  const padding = encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0;
  if (encoded.length % 4 || encoded.length / 4 * 3 - padding > maxBytes) throw error();

  const header = atob(encoded.slice(0, 16));
  const matchesType = {
    jpeg: header.startsWith("\xff\xd8\xff"),
    png: header.startsWith("\x89PNG\r\n\x1a\n"),
    webp: header.startsWith("RIFF") && header.slice(8, 12) === "WEBP",
  };
  if (!matchesType[type]) throw error();
  return value;
}

function checkedPerson(value, label) {
  return {
    name: checkedText(value?.name ?? "", label + " 이름", 65),
    position: checkedText(value?.position ?? "", label + " 소속 또는 과정", 115),
    description: checkedText(value?.description ?? "", label + " 소개", 500, { preserveWhitespace: true }),
    photo: checkedPhoto(value?.photo, label, maxPortraitBytes),
  };
}

function checkedFacultySections(value) {
  const sections = value ?? defaultFacultySections();
  if (!Array.isArray(sections)) throw new Error("교수 소개 항목을 확인해주세요.");
  return sections.map((section) => ({
    title: checkedText(section?.title ?? "", "교수 소개 항목명", 75),
    content: checkedText(section?.content ?? "", "교수 소개 항목 내용", 3000, { preserveWhitespace: true }),
    titleSize: textSizeOrNull(section?.titleSize),
    contentSize: textSizeOrNull(section?.contentSize),
  })).filter(({ title, content }) => title || content.trim());
}

function checkedUniversityProfile(value) {
  const website = checkedText(value?.website ?? "", "연구실 홈페이지", 1200);
  if (website && !secureLink(website)) throw new Error("연구실 홈페이지는 https:// 주소를 입력해주세요.");
  const students = value?.students ?? [];
  if (!Array.isArray(students)) throw new Error("참여 학생 목록의 형식을 확인해주세요.");
  return {
    labName: checkedText(value?.labName ?? "", "연구실 이름", 100),
    description: checkedText(value?.description ?? "", "연구실 소개", 700, { preserveWhitespace: true }),
    website,
    pi: {
      ...checkedPerson(value?.pi, "PI 교수님"),
      sections: checkedFacultySections(value?.pi?.sections),
    },
    students: students.map((student) => checkedPerson(student, "학생"))
      .filter(({ name, position, description, photo }) => name || position || description.trim() || photo),
  };
}

export function contentWithPagePhotos(content, schoolId) {
  return {
    ...content,
    gallery: schoolId ? [] : (content.gallery ?? []),
    universities: content.universities.map((university) => {
      const { id, profile } = university;
      if (id === schoolId || !profile || (!profile.pi?.photo && !profile.students?.some((student) => student.photo))) {
        return university;
      }
      return {
        ...university,
        profile: {
          ...profile,
          pi: profile.pi?.photo ? { ...profile.pi, photo: "" } : profile.pi,
          students: (profile.students ?? []).map((student) => student.photo ? { ...student, photo: "" } : student),
        },
      };
    }),
  };
}

function checkedPresentations(value) {
  const list = value ?? [];
  if (!Array.isArray(list)) throw new Error("세션의 발표 목록을 확인해주세요.");
  return list.map((presentation) => ({
    title: checkedText(presentation?.title ?? "", "발표 제목", 180),
    presenter: checkedText(presentation?.presenter ?? "", "발표자", 115),
  })).filter(({ title, presenter }) => title || presenter);
}

export function textSizeOrNull(value) {
  const { min, max } = textSizeLimits;
  return Number.isInteger(value) && value >= min && value <= max ? value : null;
}

export function presentationTitleSize(value) {
  return textSizeOrNull(value) ?? presentationTitleSizes.default;
}

function checkedGallery(value) {
  const photos = value ?? [];
  if (!Array.isArray(photos)) throw new Error("갤러리 사진 목록을 확인해주세요.");
  return photos.map((entry) => ({
    photo: checkedPhoto(entry?.photo, "활동", maxGalleryPhotoBytes),
    title: checkedText(entry?.title ?? "", "사진 제목", 100),
    caption: checkedText(entry?.caption ?? "", "사진 설명", 500, { preserveWhitespace: true }),
  })).filter(({ photo, title, caption }) => photo || title || caption.trim());
}

export function validateContent(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("홈페이지 정보 형식을 확인해주세요.");
  }
  const email = checkedText(value.contact?.email, "문의 이메일", 160);
  if (email && !validEmail(email)) throw new Error("문의 이메일 주소를 확인해주세요.");
  const universityIds = new Set();

  return {
    title: checkedText(value.title, "행사명", 85, { required: true }),
    heroTitle: checkedText(value.heroTitle ?? "", "첫 화면 큰 제목", 85),
    heroSubtitle: checkedText(value.heroSubtitle ?? "", "첫 화면 부제", 180),
    titleHighlight: checkedHighlight(value.titleHighlight, "큰 제목", 85),
    subtitleHighlight: checkedHighlight(value.subtitleHighlight, "부제", 180),
    descriptionHighlight: checkedHighlight(value.descriptionHighlight, "행사 소개", 550),
    edition: checkedText(value.edition, "행사 회차", 45),
    description: checkedText(value.description, "행사 소개", 550, { preserveWhitespace: true }),
    date: checkedText(value.date, "행사 일정", 90, { required: true }),
    venue: checkedText(value.venue, "행사 장소", 120, { required: true }),
    draft: false,
    universities: checkedList(value.universities, "참여 대학", maxUniversities, (entry) => {
      const name = checkedText(entry.name, "대학명", 65, { required: true });
      const preferred = typeof entry.id === "string" && /^[a-z0-9][a-z0-9-]{0,63}$/.test(entry.id)
        ? entry.id : universityLogo(name) || "university";
      return {
        id: nextUniversityId(preferred, universityIds),
        name,
        role: checkedText(entry.role, "참여 구분", 50),
        profile: checkedUniversityProfile(entry.profile),
      };
    }),
    program: checkedList(value.program, "프로그램", 45, (entry) => {
      if (!categories.includes(entry.category)) throw new Error("프로그램 유형을 확인해주세요.");
      return {
        time: checkedText(entry.time, "발표 시간", 45, { required: true }),
        title: checkedText(entry.title, "세션 제목", 115, { required: true }),
        detail: checkedText(entry.detail, "세션 안내", 450),
        category: entry.category,
        presentations: checkedPresentations(entry.presentations),
        presentationAlignment: entry.presentationAlignment === "가운데" ? "가운데" : "왼쪽",
        presentationTitleSize: presentationTitleSize(entry.presentationTitleSize),
      };
    }),
    registration: checkedApplication(value.registration, "참가 등록"),
    abstract: checkedApplication(value.abstract, "초록 제출"),
    gallery: checkedGallery(value.gallery),
    notices: checkedList(value.notices, "공지사항", 30, (entry) => ({
      date: checkedText(entry.date, "공지 날짜", 55),
      title: checkedText(entry.title, "공지 제목", 115, { required: true }),
      body: checkedText(entry.body, "공지 내용", 1800),
    })),
    contact: { name: checkedText(value.contact?.name, "담당자 또는 운영진", 100), email },
  };
}
