// Nộp phiên bản mới của Vui Học Toán cho Apple duyệt qua App Store Connect API (chạy lại được).
//  1. Tạo/tìm phiên bản đang soạn (số phiên bản lấy từ app.json)
//  2. "Có gì mới" lấy từ docs/marketing.md (mục "### Version x.y.z"), Support/Marketing URL, ghi chú cho người duyệt
//  3. --screenshots: thay ảnh iPhone 6.9" (APP_IPHONE_67) và iPad 13" bằng store/screenshots/*, bỏ bộ 6.5" cũ
//  4. Chờ build xử lý xong, gắn build, phát hành ngay khi được duyệt, rồi nộp
// Chạy: node scripts/asc/submit.mjs [--screenshots] [--no-submit]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { api, APP } from './lib.mjs';

const root = new URL('../../', import.meta.url).pathname;
const appJson = JSON.parse(readFileSync(`${root}app.json`, 'utf8')).expo;
const VERSION = appJson.version;
const BUILD = appJson.ios.buildNumber;
const SITE = 'https://hoanggia87.github.io/mathfun/';
const args = process.argv.slice(2);
const step = (s) => console.log('•', s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const md = readFileSync(`${root}docs/marketing.md`, 'utf8');
const whatsNew = md.split(`### Version ${VERSION}`)[1]?.split('```')[1]?.replace(/^\n/, '').trimEnd();
if (!whatsNew) throw new Error(`Thiếu mục "### Version ${VERSION}" trong docs/marketing.md`);

const NOTES = `Hello Apple Review Team,

Thank you for reviewing "Vui Học Toán: Tiểu Học", a free, fully offline math practice app for Vietnamese elementary school students (grades 1–5, "Chân Trời Sáng Tạo" curriculum).

WHAT'S NEW IN ${VERSION}
A complete visual redesign (warm colors, larger text and buttons, new practice screen). Features, data handling and permissions are unchanged.

HOW TO TEST
1. Open the app. Tap the default profile tile "Học sinh".
2. On the home screen tap "Làm bài" (Practice), then choose "Học kỳ 1" (Semester 1).
3. All topics are pre-selected. Choose a question count (10) and tap "Bắt đầu" (Start).
4. Answer with the on-screen number pad and tap ✓, or tap one of the answer buttons for multiple-choice questions.
5. After the session you see 1–3 stars. Stars give spins on the "Vòng quay may mắn" (Lucky Wheel), which awards virtual points that can be exchanged in "Đổi quà" (Rewards).

PARENT AREA
On the profile screen tap "Phụ huynh" (bottom). Default PIN: 1234. Parents can manage profiles, rewards, the wheel, view history and change the PIN.

KEY FACTS
• 100% offline, no account, no sign-in
• No in-app purchases, no ads, no analytics, no third-party SDKs that collect data, no external links inside the app
• Points are virtual only; rewards (e.g. "30 minutes of TV") are set by the parent and given outside the app
• One optional permission: Photo Library, only when a parent picks a custom profile picture (emoji avatars are provided)

CONTACT
tranhoanggia1987@gmail.com · +84 793 737 387

Thank you!
Trần Hoàng Gia`;

// 1. Phiên bản đang soạn
const editable = 'PREPARE_FOR_SUBMISSION,DEVELOPER_REJECTED,REJECTED,METADATA_REJECTED';
let ver = (await api('GET', `/v1/apps/${APP}/appStoreVersions?filter[appStoreState]=${editable}&filter[platform]=IOS`)).data[0];
if (!ver) {
  ver = (await api('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions',
    attributes: { platform: 'IOS', versionString: VERSION },
    relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
  step(`Tạo phiên bản ${VERSION}`);
}
await api('PATCH', `/v1/appStoreVersions/${ver.id}`, { data: { type: 'appStoreVersions', id: ver.id,
  attributes: { versionString: VERSION, releaseType: 'AFTER_APPROVAL' } } });
step(`Phiên bản ${VERSION} (${ver.attributes.appStoreState}), phát hành ngay khi được duyệt`);

// 2. Nội dung
const vloc = (await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'vi');
await api('PATCH', `/v1/appStoreVersionLocalizations/${vloc.id}`, { data: { type: 'appStoreVersionLocalizations', id: vloc.id,
  attributes: { whatsNew, supportUrl: `${SITE}support.html`, marketingUrl: SITE } } });
step('Có gì mới, Support/Marketing URL');

const review = { contactFirstName: 'Gia', contactLastName: 'Trần Hoàng', contactPhone: '+84793737387',
  contactEmail: 'tranhoanggia1987@gmail.com', demoAccountRequired: false, notes: NOTES };
const rd = await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreReviewDetail`).catch(() => null);
if (rd?.data) {
  await api('PATCH', `/v1/appStoreReviewDetails/${rd.data.id}`, { data: { type: 'appStoreReviewDetails', id: rd.data.id, attributes: review } });
} else {
  await api('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes: review,
    relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } } });
}
step('Ghi chú cho người duyệt');

// Độ tuổi 4+: trả lời đủ các câu hỏi (Apple thêm câu mới thì phải điền mới nộp được).
const info = await api('GET', `/v1/apps/${APP}/appInfos?include=ageRatingDeclaration`);
const infoRec = info.data.find((i) => i.attributes.state !== 'READY_FOR_DISTRIBUTION') ?? info.data[0];
const ageId = infoRec.relationships?.ageRatingDeclaration?.data?.id ?? info.included.find((x) => x.type === 'ageRatingDeclarations').id;
const NONE = 'NONE';
await api('PATCH', `/v1/ageRatingDeclarations/${ageId}`, { data: { type: 'ageRatingDeclarations', id: ageId, attributes: {
  alcoholTobaccoOrDrugUseOrReferences: NONE, contests: NONE, gamblingSimulated: NONE, gunsOrOtherWeapons: NONE,
  horrorOrFearThemes: NONE, matureOrSuggestiveThemes: NONE, medicalOrTreatmentInformation: NONE, profanityOrCrudeHumor: NONE,
  sexualContentGraphicAndNudity: NONE, sexualContentOrNudity: NONE, violenceCartoonOrFantasy: NONE, violenceRealistic: NONE,
  violenceRealisticProlongedGraphicOrSadistic: NONE,
  gambling: false, lootBox: false, messagingAndChat: false, advertising: false, healthOrWellnessTopics: false,
  unrestrictedWebAccess: false, ageAssurance: false, userGeneratedContent: false, socialMedia: false,
  parentalControls: true, // khu phụ huynh có PIN: quản lý hồ sơ, quà, xem lịch sử
} } });
step('Độ tuổi: 4+');

// 3. Ảnh chụp
if (args.includes('--screenshots')) {
  const sets = { APP_IPHONE_67: 'iphone-69', APP_IPAD_PRO_3GEN_129: 'ipad-13' };
  const current = await api('GET', `/v1/appStoreVersionLocalizations/${vloc.id}/appScreenshotSets?include=appScreenshots&limit=50`);
  for (const old of current.data.filter((s) => s.attributes.screenshotDisplayType === 'APP_IPHONE_65')) {
    await api('DELETE', `/v1/appScreenshotSets/${old.id}`);
    step('Bỏ bộ ảnh iPhone 6.5" cũ');
  }
  for (const [type, dir] of Object.entries(sets)) {
    let set = current.data.find((s) => s.attributes.screenshotDisplayType === type);
    if (set) {
      for (const s of set.relationships.appScreenshots.data) await api('DELETE', `/v1/appScreenshots/${s.id}`);
    } else {
      set = (await api('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: type },
        relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: vloc.id } } } } })).data;
    }
    const files = readdirSync(`${root}store/screenshots/${dir}`).filter((f) => f.endsWith('.png')).sort();
    for (const f of files) {
      const path = `${root}store/screenshots/${dir}/${f}`;
      const bytes = readFileSync(path);
      const shot = (await api('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots',
        attributes: { fileName: f, fileSize: statSync(path).size },
        relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } })).data;
      for (const op of shot.attributes.uploadOperations) {
        const headers = Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value]));
        const res = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
        if (!res.ok) throw new Error(`upload ${f}: ${res.status}`);
      }
      await api('PATCH', `/v1/appScreenshots/${shot.id}`, { data: { type: 'appScreenshots', id: shot.id,
        attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(bytes).digest('hex') } } });
    }
    step(`Ảnh ${type}: ${files.length} ảnh`);
  }
}

// 4. Build
let build;
for (let i = 0; i < 60; i++) {
  build = (await api('GET', `/v1/builds?filter[app]=${APP}&filter[version]=${BUILD}&filter[preReleaseVersion.version]=${VERSION}`)).data[0];
  const state = build?.attributes.processingState ?? 'CHƯA HIỆN';
  if (state === 'VALID') break;
  if (state === 'FAILED' || state === 'INVALID') throw new Error(`Build ${BUILD}: ${state}`);
  console.log(`  chờ build ${VERSION} (${BUILD}): ${state}`);
  await sleep(30000);
}
if (build?.attributes.processingState !== 'VALID') throw new Error('Build chưa xử lý xong, chạy lại sau.');
await api('PATCH', `/v1/appStoreVersions/${ver.id}/relationships/build`, { data: { type: 'builds', id: build.id } });
step(`Gắn build ${VERSION} (${BUILD})`);

if (args.includes('--no-submit')) { console.log('Chưa nộp (--no-submit).'); process.exit(0); }

// 5. Nộp
const open = (await api('GET', `/v1/reviewSubmissions?filter[app]=${APP}&filter[state]=READY_FOR_REVIEW,UNRESOLVED_ISSUES&filter[platform]=IOS`)).data[0];
const sub = open ?? (await api('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' },
  relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
try {
  await api('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: {
    reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } },
    appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } } });
} catch (e) {
  if (!/already/i.test(e.message)) throw e;
}
const done = await api('PATCH', `/v1/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } });
step(`Đã nộp: ${done.data.attributes.state}`);
