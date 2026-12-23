import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

type ChangeEvent = { reason: number; keys: string[] };

type ICloudKVNative = {
  isSignedIn(): boolean;
  getString(key: string): string | null;
  setString(key: string, value: string): void;
  synchronize(): boolean;
  addListener(event: 'onChange', listener: (e: ChangeEvent) => void): EventSubscription;
};

/** null khi không có module native (Android, Expo Go, web): app vẫn chạy, chỉ không đồng bộ. */
export const ICloudKV = requireOptionalNativeModule<ICloudKVNative>('ICloudKV');

/** Lý do thay đổi (NSUbiquitousKeyValueStoreChangeReasonKey). */
export const ChangeReason = { server: 0, initialSync: 1, quotaViolation: 2, accountChange: 3 } as const;
