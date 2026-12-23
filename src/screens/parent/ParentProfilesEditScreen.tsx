import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';

import { Avatar, DEFAULT_AVATARS } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { CircleButton, Panel, Screen } from '@/components/ui';
import {
  createProfile,
  deleteProfile,
  listProfiles,
  updateProfile,
  type Profile,
} from '@/lib/db/profiles';
import { useProfileStore } from '@/store/profileStore';
import type { Grade } from '@/lib/questions/types';
import { centerText, colors, fonts, OUTLINE, radius, spacing, typography } from '@/theme';
import { useSyncStore } from '@/lib/sync/cloudSync';

const GRADES: Grade[] = [1, 2, 3, 4, 5];

export function ParentProfilesEditScreen() {
  const currentInStore = useProfileStore((s) => s.current);
  const setCurrent = useProfileStore((s) => s.setCurrent);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(DEFAULT_AVATARS[0]);
  const [grade, setGrade] = useState<Grade>(2);

  const reload = async () => setProfiles(await listProfiles());

  const syncVersion = useSyncStore((st) => st.version);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [syncVersion])
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setAvatarUri(DEFAULT_AVATARS[0]);
    setGrade(2);
    setShowModal(true);
  };

  const openEdit = (p: Profile) => {
    setEditing(p);
    setName(p.name);
    setAvatarUri(p.avatarUri ?? DEFAULT_AVATARS[0]);
    setGrade(p.grade);
    setShowModal(true);
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Cần quyền truy cập', 'Vui lòng cho phép app truy cập thư viện ảnh.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Thiếu thông tin', 'Hãy nhập tên học sinh.');
      return;
    }
    if (editing) {
      await updateProfile(editing.id, { name: trimmed, avatarUri, grade });
      if (currentInStore?.id === editing.id) {
        setCurrent({ ...editing, name: trimmed, avatarUri, grade });
      }
    } else {
      await createProfile(trimmed, avatarUri, grade);
    }
    setShowModal(false);
    reload();
  };

  const handleDelete = (p: Profile) => {
    if (profiles.length <= 1) {
      Alert.alert('Không thể xóa', 'Cần giữ ít nhất 1 hồ sơ.');
      return;
    }
    Alert.alert(
      'Xóa hồ sơ?',
      `Hồ sơ "${p.name}" và toàn bộ lịch sử sẽ bị xóa. Hành động này không thể hoàn tác.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            await deleteProfile(p.id);
            if (currentInStore?.id === p.id) setCurrent(null);
            reload();
          },
        },
      ]
    );
  };

  return (
    <Screen
      title="Hồ sơ học sinh"
      footer={<Button title="+ Thêm hồ sơ mới" onPress={openCreate} size="lg" fullWidth />}
      contentStyle={{ gap: 12 }}
    >
        {profiles.map((p) => (
          <Panel key={p.id} style={styles.row}>
            <Avatar uri={p.avatarUri} name={p.name} size={56} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{p.name}</Text>
              <Text style={styles.meta}>
                Lớp {p.grade} · ★ {p.totalPoints} điểm
              </Text>
            </View>
            <CircleButton icon="pencil" label={`Sửa ${p.name}`} onPress={() => openEdit(p)} size={40} />
            <CircleButton icon="trash" label={`Xoá ${p.name}`} onPress={() => handleDelete(p)} size={40} color={colors.coralSoft} iconColor={colors.coral} />
          </Panel>
        ))}

      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalWrap}>
          <ScrollView style={styles.modal} contentContainerStyle={{ paddingBottom: spacing.xl }} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>{editing ? 'Sửa hồ sơ' : 'Thêm hồ sơ mới'}</Text>

            <View style={styles.avatarSection}>
              <Avatar uri={avatarUri} name={name || 'Học sinh'} size={100} />
              <Pressable onPress={pickImage} style={styles.uploadBtn}>
                <Text style={styles.uploadBtnText}>Chọn ảnh từ thư viện</Text>
              </Pressable>
            </View>

            <Text style={styles.label}>Hoặc chọn avatar</Text>
            <View style={styles.emojiRow}>
              {DEFAULT_AVATARS.map((e) => (
                <Pressable
                  key={e}
                  onPress={() => setAvatarUri(e)}
                  style={[styles.emojiBtn, avatarUri === e && styles.emojiBtnOn]}
                >
                  <Text style={{ fontSize: 28 }}>{e}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Tên học sinh</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="VD: Bin, Cún, An..."
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={20}
            />

            <Text style={styles.label}>Lớp đang học</Text>
            <View style={styles.gradeRow}>
              {GRADES.map((g) => (
                <Pressable
                  key={g}
                  onPress={() => setGrade(g)}
                  style={[styles.gradeBtn, grade === g && styles.gradeBtnOn]}
                >
                  <Text style={[styles.gradeText, grade === g && { color: colors.textInverse }]}>
                    Lớp {g}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
              <Button title="Hủy" onPress={() => setShowModal(false)} variant="ghost" size="md" style={{ flex: 1 }} />
              <Button title="Lưu" onPress={handleSave} size="md" style={{ flex: 1 }} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  name: { fontFamily: fonts.extra, fontSize: 20, lineHeight: 26, color: colors.ink },
  meta: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.inkSoft },
  label: { fontFamily: fonts.extra, fontSize: 17, lineHeight: 22, color: colors.ink, marginTop: spacing.md, marginBottom: spacing.xs },

  modalWrap: { flex: 1, backgroundColor: 'rgba(38,43,40,0.55)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: colors.cream,
    padding: spacing.lg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: OUTLINE,
    borderBottomWidth: 0,
    borderColor: colors.ink,
    maxHeight: '90%',
  },
  modalTitle: { fontFamily: fonts.extra, fontSize: 26, lineHeight: 32, color: colors.ink },
  avatarSection: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  uploadBtn: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  uploadBtnText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: colors.green, ...centerText(16, 21) },

  emojiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  emojiBtn: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(38,43,40,0.15)',
  },
  emojiBtnOn: { borderColor: colors.green, borderWidth: 3, backgroundColor: colors.greenSoft },

  input: {
    ...typography.bodyLg,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: colors.ink,
    color: colors.ink,
  },

  gradeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gradeBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: 'rgba(38,43,40,0.22)',
  },
  gradeBtnOn: { backgroundColor: colors.green, borderColor: colors.greenDark },
  gradeText: { fontFamily: fonts.extra, fontSize: 16, lineHeight: 21, color: colors.ink },
});
