Pod::Spec.new do |s|
  s.name           = 'ICloudKV'
  s.version        = '1.0.0'
  s.summary        = 'iCloud key-value store (NSUbiquitousKeyValueStore) for Vui Học Toán'
  s.description    = 'Đọc/ghi kho key-value iCloud của Apple ID đang đăng nhập và báo khi máy khác đồng bộ.'
  s.author         = ''
  s.homepage       = 'https://hoanggia87.github.io/mathfun/'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,swift}'
end
