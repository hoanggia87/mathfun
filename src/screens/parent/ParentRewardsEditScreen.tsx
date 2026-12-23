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

import { Button } from '@/components/Button';
import { CircleButton, Panel, Screen } from '@/components/ui';
import {
  createReward,
  deleteReward,
  listRewards,
  updateReward,
  type Reward,
} from '@/lib/db/rewards';
import { colors, fonts, OUTLINE, radius, spacing, typography } from '@/theme';
import { useSyncStore } from '@/lib/sync/cloudSync';

const EMOJI_CHOICES = ['🎁', '📺', '🎮', '🍦', '🍫', '🍔', '🎡', '🎬', '🚲', '⚽', '📱', '💝'];

export function ParentRewardsEditScreen() {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [editing, setEditing] = useState<Reward | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [emoji, setEmoji] = useState('🎁');

  const reload = async () => setRewards(await listRewards());

  const syncVersion = useSyncStore((st) => st.version);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [syncVersion])
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCost('');
    setEmoji('🎁');
    setShowModal(true);
  };

  const openEdit = (r: Reward) => {
    setEditing(r);
    setName(r.name);
    setCost(String(r.cost));
    setEmoji(r.emoji);
    setShowModal(true);
  };

  const handleSave = async () => {
    const c = parseInt(cost, 10);
    if (!name.trim() || isNaN(c) || c <= 0) {
      Alert.alert('Thiếu thông tin', 'Hãy nhập tên và điểm hợp lệ.');
      return;
    }
    if (editing) {
      await updateReward(editing.id, { name: name.trim(), cost: c, emoji });
    } else {
      await createReward({ name: name.trim(), cost: c, emoji });
    }
    setShowModal(false);
    reload();
  };

  const handleDelete = (r: Reward) => {
    Alert.alert('Xóa quà?', `Xóa "${r.name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          await deleteReward(r.id);
          reload();
        },
      },
    ]);
  };

  return (
    <Screen
      title="Danh sách quà"
      footer={<Button title="+ Thêm quà mới" onPress={openCreate} size="lg" fullWidth />}
      contentStyle={{ gap: 12 }}
    >
        {rewards.map((r) => (
          <Panel key={r.id} style={styles.row}>
            <View style={styles.emojiBox}>
              <Text style={styles.emoji}>{r.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{r.name}</Text>
              <Text style={styles.cost}>★ {r.cost} điểm</Text>
            </View>
            <CircleButton icon="pencil" label={`Sửa ${r.name}`} onPress={() => openEdit(r)} size={40} />
            <CircleButton icon="trash" label={`Xoá ${r.name}`} onPress={() => handleDelete(r)} size={40} color={colors.coralSoft} iconColor={colors.coral} />
          </Panel>
        ))}

      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalWrap}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editing ? 'Sửa quà' : 'Thêm quà mới'}</Text>

            <Text style={styles.label}>Biểu tượng</Text>
            <View style={styles.emojiRow}>
              {EMOJI_CHOICES.map((e) => (
                <Pressable
                  key={e}
                  onPress={() => setEmoji(e)}
                  style={[styles.emojiBtn, emoji === e && styles.emojiBtnOn]}
                >
                  <Text style={{ fontSize: 28 }}>{e}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Tên quà</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="VD: Xem TV 30 phút"
              placeholderTextColor={colors.inkSoft}
              style={styles.input}
              maxLength={40}
            />

            <Text style={styles.label}>Điểm cần đổi</Text>
            <TextInput
              value={cost}
              onChangeText={setCost}
              keyboardType="number-pad"
              placeholder="VD: 100"
              placeholderTextColor={colors.inkSoft}
              style={styles.input}
              maxLength={6}
            />

            <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
              <Button title="Hủy" onPress={() => setShowModal(false)} variant="ghost" size="md" style={{ flex: 1 }} />
              <Button title="Lưu" onPress={handleSave} size="md" style={{ flex: 1 }} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  emojiBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 30, lineHeight: 38 },
  name: { fontFamily: fonts.extra, fontSize: 18, lineHeight: 23, color: colors.ink },
  cost: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.orangeDark },
  label: { fontFamily: fonts.extra, fontSize: 17, lineHeight: 22, color: colors.ink, marginTop: spacing.md },
  modalWrap: { flex: 1, backgroundColor: 'rgba(38,43,40,0.55)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: colors.cream,
    padding: spacing.lg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: OUTLINE,
    borderBottomWidth: 0,
    borderColor: colors.ink,
  },
  modalTitle: { fontFamily: fonts.extra, fontSize: 26, lineHeight: 32, color: colors.ink },
  emojiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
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
    ...typography.body,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: colors.ink,
    color: colors.ink,
    marginTop: spacing.xs,
  },
});
