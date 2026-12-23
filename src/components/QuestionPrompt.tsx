import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Question } from '@/lib/questions/types';
import { centerText, colors, fonts } from '@/theme';

export type SlotState = 'idle' | 'correct' | 'wrong';

const OPERATORS = new Set(['+', '−', '-', '×', '÷', ':', '=', '<', '>']);
const UNITS = new Set(['cm', 'mm', 'dm', 'km', 'kg', 'đ', 'đồng', 'm²', 'cm²', 'dm²', 'km²', 'giờ', 'phút', 'giây', 'ngày', 'tấn', 'tạ', 'yến', 'ml']);
const BLANK = '...';

/** Phép tính thuần (chỉ số, dấu, đơn vị) thì in thật to như "4 × 3 = ?". */
function isExpression(tokens: string[]): boolean {
  return tokens.every((t) => !/[A-Za-zÀ-ỹ]{2,}/.test(t) || UNITS.has(t));
}

function exprFontSize(prompt: string): number {
  const n = prompt.replace(/\s/g, '').length;
  if (n <= 8) return 58;
  if (n <= 12) return 50;
  if (n <= 16) return 42;
  return 36;
}

/** Ô đáp án: nét đứt màu nâu vàng khi chờ, xanh khi đúng, đỏ cam khi sai. */
export function AnswerSlot({ text, state, size }: { text: string; state: SlotState; size: number }) {
  const look =
    state === 'correct'
      ? { bg: colors.green, border: colors.greenDark, fg: colors.white, dashed: false }
      : state === 'wrong'
      ? { bg: colors.coralSoft, border: colors.coral, fg: colors.coral, dashed: false }
      : { bg: 'rgba(252,227,189,0.55)', border: colors.ochre, fg: text ? colors.ink : colors.ochre, dashed: true };
  return (
    <View
      style={[
        styles.slot,
        {
          minWidth: size * 1.35,
          height: size * 1.3,
          borderRadius: Math.min(16, size * 0.3),
          backgroundColor: look.bg,
          borderColor: look.border,
          borderStyle: look.dashed ? 'dashed' : 'solid',
          paddingHorizontal: size * 0.22,
        },
      ]}
    >
      <Text
        style={{ fontFamily: fonts.extra, fontSize: size, lineHeight: size * 1.25, color: look.fg, ...centerText(size, size * 1.25) }}
        numberOfLines={1}
      >
        {text || '?'}
      </Text>
    </View>
  );
}

/** Đề bài: thay "..." bằng ô đáp án, tô xanh các dấu phép tính. */
export function QuestionPrompt({
  question,
  slotText,
  slotState,
}: {
  question: Question;
  slotText: string;
  slotState: SlotState;
}) {
  const { prompt, type } = question;

  if (type === 'word-problem' || !prompt.includes(BLANK)) {
    const showSlot = type !== 'multiple-choice' || slotState !== 'idle' || !!slotText;
    return (
      <View style={{ alignItems: 'center', gap: 18 }}>
        <Text style={styles.wordText}>{prompt}</Text>
        {showSlot && <AnswerSlot text={slotText} state={slotState} size={40} />}
      </View>
    );
  }

  const tokens = prompt.split(/\s+/).filter(Boolean);
  const expr = isExpression(tokens);
  const size = expr ? exprFontSize(prompt) : 30;

  return (
    <View
      style={[styles.row, { columnGap: expr ? size * 0.2 : 7, rowGap: 6 }]}
      accessible
      accessibilityLabel={prompt.replace(BLANK, slotText || 'mấy')}
    >
      {tokens.map((t, i) => {
        if (t === BLANK) return <AnswerSlot key={i} text={slotText} state={slotState} size={size} />;
        const op = OPERATORS.has(t);
        return (
          <Text
            key={i}
            style={{
              fontFamily: expr || /\d/.test(t) ? fonts.extra : fonts.bold,
              fontSize: size,
              lineHeight: size * 1.3,
              color: op ? colors.green : colors.ink,
              ...centerText(size, size * 1.3),
            }}
          >
            {t}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordText: {
    fontFamily: fonts.bold,
    fontSize: 25,
    lineHeight: 35,
    color: colors.ink,
    textAlign: 'center',
  },
});
