// Bật iCloud (kho key-value, để đồng bộ dữ liệu) cho App ID com.mathsth.app rồi tạo lại profile
// App Store "VuiHocToan App Store" (profile phải tạo lại mỗi khi App ID đổi quyền hoặc đổi chứng chỉ)
// và cài vào Xcode. scripts/release.sh ký bằng profile này theo tên.
// Chạy: node scripts/asc/profile.mjs
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { api } from './lib.mjs';

const BUNDLE = '9PH9HD4Q39'; // com.mathsth.app
const CERT = 'SSVHB982M8'; // Apple Distribution
const NAME = 'VuiHocToan App Store';

const caps = await api('GET', `/v1/bundleIds/${BUNDLE}/bundleIdCapabilities`);
if (!caps.data.some((c) => c.attributes.capabilityType === 'ICLOUD')) {
  await api('POST', '/v1/bundleIdCapabilities', {
    data: {
      type: 'bundleIdCapabilities',
      attributes: {
        capabilityType: 'ICLOUD',
        settings: [{ key: 'ICLOUD_VERSION', options: [{ key: 'XCODE_6' }] }],
      },
      relationships: { bundleId: { data: { type: 'bundleIds', id: BUNDLE } } },
    },
  });
  console.log('• Đã bật iCloud cho App ID');
} else console.log('• App ID đã có iCloud');

const old = await api('GET', `/v1/profiles?filter[name]=${encodeURIComponent(NAME)}`);
for (const p of old.data) {
  await api('DELETE', `/v1/profiles/${p.id}`);
  console.log(`• Đã xoá profile cũ ${p.id} (${p.attributes.uuid})`);
}

const created = await api('POST', '/v1/profiles', {
  data: {
    type: 'profiles',
    attributes: { name: NAME, profileType: 'IOS_APP_STORE' },
    relationships: {
      bundleId: { data: { type: 'bundleIds', id: BUNDLE } },
      certificates: { data: [{ type: 'certificates', id: CERT }] },
    },
  },
});
const { uuid, profileContent, expirationDate } = created.data.attributes;
const path = `${homedir()}/Library/Developer/Xcode/UserData/Provisioning Profiles/${uuid}.mobileprovision`;
writeFileSync(path, Buffer.from(profileContent, 'base64'));
console.log(`• Profile mới ${created.data.id} (${uuid}), hết hạn ${expirationDate}\n  đã cài: ${path}`);
