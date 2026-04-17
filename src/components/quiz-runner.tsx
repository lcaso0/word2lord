import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { appStorage } from "@/src/lib/storage";
import { Button, Card, Chip, Text, TextInput, useTheme } from "react-native-paper";
import { QuizQuestion } from "@/src/types/domain";
import { evaluateQuestion } from "@/src/utils/practice";

type Props = {
  questions: QuizQuestion[];
  variant: "daily" | "exam";
  onFinish: (score: number) => Promise<void> | void;
  persistKey?: string;
};

type PersistedState = {
  index: number;
  earnedCredits: number;
  attempts: number;
};

export function QuizRunner({ questions, variant, onFinish, persistKey }: Props) {
  const theme = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [earnedCredits, setEarnedCredits] = useState(0);
  const [choiceValue, setChoiceValue] = useState("");
  const [textValue, setTextValue] = useState("");
  const [tokenValue, setTokenValue] = useState<string[]>([]);
  const [bank, setBank] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<"idle" | "wrong" | "right" | "revealed">("idle");

  const question = questions[currentIndex];

  useEffect(() => {
    (async () => {
      if (!persistKey) return;
      const raw = await appStorage.getItem(persistKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as PersistedState;
      setCurrentIndex(saved.index);
      setEarnedCredits(saved.earnedCredits);
      setAttempts(saved.attempts);
    })();
  }, [persistKey]);

  useEffect(() => {
    if (!persistKey) return;
    appStorage.setItem(
      persistKey,
      JSON.stringify({ index: currentIndex, earnedCredits, attempts } satisfies PersistedState),
    );
  }, [attempts, currentIndex, earnedCredits, persistKey]);

  useEffect(() => {
    setFeedback("idle");
    setChoiceValue("");
    setTextValue("");
    if (question?.kind === "arrange_letters" || question?.kind === "arrange_sentence") {
      const tokens = [...question.answerTokens];
      setBank(tokens);
      setTokenValue(Array(tokens.length).fill(""));
    } else {
      setBank([]);
      setTokenValue([]);
    }
  }, [question]);

  const progressLabel = useMemo(() => `${currentIndex + 1} / ${questions.length}`, [currentIndex, questions.length]);

  async function finishQuiz(finalCredits: number) {
    if (persistKey) await appStorage.removeItem(persistKey);
    const score =
      variant === "daily" ? Math.round((finalCredits / Math.max(questions.length, 1)) * 100) : Math.round(finalCredits);
    await onFinish(score);
  }

  async function advance(nextCredits = earnedCredits) {
    if (currentIndex === questions.length - 1) {
      await finishQuiz(nextCredits);
      return;
    }
    setCurrentIndex((value) => value + 1);
    setAttempts(0);
  }

  function currentValue() {
    if (question.kind === "choice") return choiceValue;
    if (question.kind === "type_word") return textValue;
    return tokenValue;
  }

  function revealAnswer() {
    if (question.kind === "choice") setChoiceValue(question.answer);
    if (question.kind === "type_word") setTextValue(question.answer);
    if (question.kind === "arrange_letters" || question.kind === "arrange_sentence") {
      setTokenValue([...question.answerTokens]);
      setBank([]);
    }
    setFeedback("revealed");
  }

  async function submitAnswer() {
    const isCorrect = evaluateQuestion(question, currentValue());
    if (isCorrect) {
      const gain = variant === "daily" ? (attempts === 0 ? 1 : attempts === 1 ? 0.5 : 0) : 1;
      const nextCredits = earnedCredits + gain;
      setEarnedCredits(nextCredits);
      setFeedback("right");
      await advance(nextCredits);
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setFeedback("wrong");

    if (question.kind === "type_word" && nextAttempts === 1) {
      const letters = question.answer.split("");
      const revealIndex = Math.floor(Math.random() * letters.length);
      setTextValue((value) => {
        const chars = value.split("");
        chars[revealIndex] = letters[revealIndex];
        return chars.join("");
      });
    }

    if (nextAttempts >= 3) {
      revealAnswer();
    }
  }

  function pickToken(token: string, bankIndex: number) {
    const slotIndex = tokenValue.findIndex((value) => !value);
    if (slotIndex < 0) return;
    const nextAnswer = [...tokenValue];
    nextAnswer[slotIndex] = token;
    setTokenValue(nextAnswer);
    setBank(bank.filter((_, index) => index !== bankIndex));
  }

  function returnToken(slotIndex: number) {
    const token = tokenValue[slotIndex];
    if (!token) return;
    const nextAnswer = [...tokenValue];
    nextAnswer[slotIndex] = "";
    setTokenValue(nextAnswer);
    setBank([...bank, token]);
  }

  return (
    <View style={styles.root}>
      <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Card.Content style={styles.cardContent}>
          <Text variant="labelLarge">{progressLabel}</Text>
          <Text variant="titleLarge">{question.prompt}</Text>
          {"helper" in question && question.helper ? <Text>{question.helper}</Text> : null}
          {question.kind === "choice" ? (
            <View style={styles.choiceGrid}>
              {question.choices.map((choice) => (
                <Button
                  key={choice}
                  mode={choiceValue === choice ? "contained" : "outlined"}
                  onPress={() => setChoiceValue(choice)}
                >
                  {choice}
                </Button>
              ))}
            </View>
          ) : null}
          {question.kind === "type_word" ? (
            <TextInput mode="outlined" value={textValue} onChangeText={setTextValue} autoCapitalize="none" />
          ) : null}
          {question.kind === "arrange_letters" || question.kind === "arrange_sentence" ? (
            <>
              <View style={styles.tokenRow}>
                {tokenValue.map((token, index) => (
                  <Chip key={`${question.id}-slot-${index}`} onPress={() => returnToken(index)} style={styles.token}>
                    {token || " "}
                  </Chip>
                ))}
              </View>
              <View style={styles.tokenRow}>
                {bank.map((token, index) => (
                  <Chip key={`${question.id}-bank-${index}`} onPress={() => pickToken(token, index)} style={styles.token}>
                    {token}
                  </Chip>
                ))}
              </View>
            </>
          ) : null}
          <Button mode="contained" onPress={submitAnswer}>
            {feedback === "revealed" ? "Continue" : "Submit"}
          </Button>
          {feedback !== "idle" ? (
            <Text
              style={{
                color:
                  feedback === "right"
                    ? theme.colors.primary
                    : feedback === "revealed"
                      ? theme.colors.tertiary
                      : theme.colors.error,
              }}
            >
              {feedback === "right"
                ? "Correct."
                : feedback === "revealed"
                  ? "Answer revealed. No score added for this question."
                  : `Wrong answer. Attempt ${attempts} of 3.`}
            </Text>
          ) : null}
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 12,
  },
  card: {
    borderRadius: 24,
  },
  cardContent: {
    gap: 14,
  },
  choiceGrid: {
    gap: 10,
  },
  tokenRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  token: {
    borderRadius: 999,
  },
});
