# 6개 대학 연합 학술회 홈페이지

서울대학교, 서울시립대학교, 연세대학교, 차 의과학대학교, 포항공과대학교, 한국체육대학교의 로고를 적용했습니다. 참여 대학은 국문 명칭 기준 가나다순으로 표시됩니다. 상단 사진은 시안용으로 제작한 이미지입니다.

## GitHub Pages에 처음 올리기

1. ZIP 압축을 풉니다. 행사 정보와 사진은 함께 들어 있는 content.json에 담겨 있습니다.
2. GitHub에 **Public** 저장소를 만들고 압축에서 나온 파일과 assets 폴더를 올립니다. 저장소의 가장 위에 index.html과 content.json이 보여야 합니다.
3. 저장소의 **Settings → Pages**에서 **Deploy from a branch**를 고릅니다. **main**과 **/(root)**를 선택하고 **Save**를 누릅니다.
4. 배포가 완료되면 **Settings → Pages → Visit site**에서 방문자에게 보낼 주소를 복사합니다.

[GitHub Pages 공식 게시 가이드](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 주소와 편집 방법

| 용도 | 프로젝트 사이트의 기본 주소 예시 |
| --- | --- |
| 방문 화면 | OWNER.github.io/REPO/ |
| 입력 폼과 미리보기 | OWNER.github.io/REPO/editor.html |
| 권한이 있는 운영자의 파일 편집 | github.com/OWNER/REPO/edit/main/content.json |

OWNER와 REPO를 실제 GitHub 계정 또는 조직명과 저장소명으로 바꿉니다. 저장소 이름이 OWNER.github.io인 사이트는 방문 주소와 입력 폼 주소에서 REPO 경로를 뺍니다.

1. **editor.html**에서 행사 정보, 대학, 프로그램, 참가 안내나 공지를 바꿉니다. 입력한 내용은 오른쪽 미리보기에 바로 표시됩니다. 첫 화면 큰 제목, 부제와 행사 소개에서 강조할 글자와 색상을 정할 수 있습니다. NEXT에서 EX를 강조하려면 **큰 제목에서 강조할 글자**에 EX를 입력합니다. 부제와 행사 소개에 여러 구절을 강조할 때는 한 줄에 하나씩 입력합니다.
2. **JSON 복사**를 누른 뒤 **GitHub에서 편집**을 엽니다. 저장소의 content.json을 복사한 내용으로 교체하고 **Commit changes**를 누릅니다. 또는 내려받은 content.json을 같은 위치에 업로드합니다. 맞춤 주소를 쓰는 경우 GitHub의 저장소에서 content.json을 열고 연필 버튼으로 편집합니다.
3. GitHub Pages가 main의 변경 사항을 게시합니다. 방문 화면 반영에는 최대 10분이 걸릴 수 있습니다.

**편집 권한**은 GitHub 저장소에서 관리합니다. editor.html의 미리보기와 다운로드는 누구나 사용할 수 있으며, 홈페이지를 수정하려면 저장소 쓰기 권한이 있는 GitHub 계정으로 커밋해야 합니다.

[GitHub 파일 편집 방법](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files) · [게시된 사이트 확인하기](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site#viewing-your-published-site)

편집 중인 내용은 **content.json 다운로드**로 백업하고, **content.json 불러오기**로 다시 열 수 있습니다. 행사 소개와 연구실·구성원 소개에 입력한 줄바꿈은 방문 화면에 반영됩니다.

상단의 **참여 대학**, **프로그램**, **공지사항**, **갤러리**는 각각 별도 페이지로 열립니다. 홈 화면에서 참가 안내를 열 수 있습니다.

## 프로그램과 세션별 발표 목록

편집 화면의 **프로그램**에서 해당 세션의 **발표 목록**을 열고 **발표 추가**를 누르면 발표 제목과 발표자를 입력할 수 있습니다. **발표 제목 정렬**에서 왼쪽 또는 가운데를 선택하고 **발표 제목 글자 크기 (px)**에 12~48 사이의 값을 입력할 수 있습니다. 기본 크기는 16입니다. 저장하면 방문 화면에서 세션을 눌러 발표 제목과 발표자 두 열로 된 목록을 펼쳐 볼 수 있습니다.

## 참여 대학 연구실 소개

**참여 대학**에서 대학 로고나 카드를 누르면 해당 대학의 연구실 소개가 열립니다. 편집 화면의 **참여 대학 → 연구실·구성원 소개**에서 연구실명, 웹사이트, 책임교수 정보를 입력하고 **학생 추가**로 학생의 이름·과정·간단한 소개를 추가합니다. 교수와 학생의 **프로필 사진**에서 파일을 선택하면 웹용 크기로 줄여 미리보기에 표시합니다. **소개글**에 입력한 내용은 방문 화면의 사진 오른쪽에 표시됩니다. 사진은 저장 및 content.json 내보내기에도 함께 포함됩니다. **책임교수(PI) → 교수 소개 항목**에서 주요 약력과 연구 분야를 입력하거나 새 항목을 추가할 수 있습니다. 방문 화면은 내용이 있는 항목을 굵은 제목과 본문으로 보여줍니다. **소개 페이지 미리보기**를 누르면 편집 중인 내용을 오른쪽에서 확인할 수 있습니다.

교수 소개의 각 항목에서 **항목명 글자 크기 (px)**와 **본문 글자 크기 (px)**를 각각 12~48 사이의 값으로 설정할 수 있습니다. 칸을 비우면 기본 크기가 적용됩니다.

## 참가 신청 및 초록 접수

응답자용 Google Forms처럼 게시된 HTTPS 링크를 **참가 안내**에 입력하면 사이트에 접수 버튼이 나타납니다. 마감일, 장소, 문의 이메일도 같은 편집 화면에서 변경할 수 있습니다.

## 갤러리

편집 화면의 **갤러리 → 사진 추가**에서 활동 사진을 한 장 또는 여러 장 선택할 수 있습니다. 선택한 사진은 각각 항목으로 추가되며, 사진마다 제목과 설명을 붙일 수 있습니다. 사진은 웹에 맞게 줄어들고 미리보기에 표시됩니다. 방문자는 홈 메뉴의 **갤러리**에서 사진을 누르면 크게 볼 수 있습니다. 내려받은 content.json에는 갤러리 사진도 함께 포함됩니다.

## 내 컴퓨터에서 보기

Python 3이 있다면 압축을 푼 폴더에서 아래 명령을 실행한 뒤 브라우저에서 localhost:8000을 열 수 있습니다.

    python -m http.server 8000

## 대학 로고 출처

- [서울대학교 정장](https://snu.ac.kr/about/symbol/ui)
- [서울시립대학교 심볼마크](https://www.uos.ac.kr/kor/html/auos/symbol/ui/ui.do?identified=anonymous)
- [연세대학교 심벌](https://gwoty.yonsei.ac.kr/assets/theme/images/basic.png)
- [차 의과학대학교 교표](https://www.studyinkorea.go.kr/public/new/univ_logo/100373_logo.jpg)
- [포항공과대학교 A타입 기본 엠블럼](https://www.postech.ac.kr/kor/university-introduction/emblem.do)
- [한국체육대학교 엠블럼](https://www.knsu.ac.kr/knsu/info/symbols001.do)

