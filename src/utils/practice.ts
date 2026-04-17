import { QuizQuestion, Word } from "@/src/types/domain";

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
}

function sampleChoices(words: Word[], correct: string, key: "english" | "arabic") {
  const pool = shuffle(words.filter((word) => word[key] !== correct))
    .slice(0, 4)
    .map((word) => word[key]);
  return shuffle([...pool, correct]);
}

export function createDailyPracticeQuestions(words: Word[]) {
  const questions: QuizQuestion[] = [];

  words.forEach((word, index) => {
    if (word.imageUrl) {
      questions.push({
        id: `${word.id}-image`,
        kind: "choice",
        prompt: "Choose the correct English word for the image",
        helper: word.arabic,
        imageUrl: word.imageUrl,
        choices: sampleChoices(words, word.english, "english"),
        answer: word.english,
      });
    }

    questions.push(
      {
        id: `${word.id}-e2a`,
        kind: "choice",
        prompt: word.english,
        helper: "Choose the Arabic meaning",
        choices: sampleChoices(words, word.arabic, "arabic"),
        answer: word.arabic,
      },
      {
        id: `${word.id}-a2e`,
        kind: "choice",
        prompt: word.arabic,
        helper: "Choose the English word",
        choices: sampleChoices(words, word.english, "english"),
        answer: word.english,
      },
      {
        id: `${word.id}-order`,
        kind: "arrange_letters",
        prompt: word.arabic,
        helper: "Arrange the letters into the English word",
        answerTokens: shuffle(word.english.replace(/\s+/g, "").split("")),
      },
      {
        id: `${word.id}-sentence`,
        kind: "arrange_sentence",
        prompt: "Arrange the sentence",
        answerTokens: shuffle(word.sentence.trim().split(/\s+/)),
      },
      {
        id: `${word.id}-type`,
        kind: "type_word",
        prompt: word.arabic,
        helper: "Type the English word",
        answer: word.english,
      },
    );
  });

  return questions.map((question, index) => ({
    ...question,
    id: `${index + 1}-${question.id}`,
  }));
}

export function createWeeklyExamQuestions(words: Word[]) {
  const pool = shuffle(words).slice(0, Math.min(30, words.length));
  return pool.map<QuizQuestion>((word, index) => {
    const type = shuffle(["choice-e2a", "choice-a2e", "letters", "sentence", "type"])[0];
    if (type === "choice-e2a") {
      return {
        id: `${index}-${word.id}-e2a`,
        kind: "choice",
        prompt: word.english,
        helper: "Choose the Arabic meaning",
        choices: sampleChoices(pool, word.arabic, "arabic"),
        answer: word.arabic,
      };
    }
    if (type === "choice-a2e") {
      return {
        id: `${index}-${word.id}-a2e`,
        kind: "choice",
        prompt: word.arabic,
        helper: "Choose the English word",
        choices: sampleChoices(pool, word.english, "english"),
        answer: word.english,
      };
    }
    if (type === "letters") {
      return {
        id: `${index}-${word.id}-letters`,
        kind: "arrange_letters",
        prompt: word.arabic,
        helper: "Arrange the letters",
        answerTokens: shuffle(word.english.replace(/\s+/g, "").split("")),
      };
    }
    if (type === "sentence") {
      return {
        id: `${index}-${word.id}-sentence`,
        kind: "arrange_sentence",
        prompt: "Arrange the sentence",
        answerTokens: shuffle(word.sentence.trim().split(/\s+/)),
      };
    }
    return {
      id: `${index}-${word.id}-type`,
      kind: "type_word",
      prompt: word.arabic,
      helper: "Type the English word",
      answer: word.english,
    };
  });
}

export function evaluateQuestion(question: QuizQuestion, value: string | string[]) {
  if (question.kind === "choice") return value === question.answer;
  if (question.kind === "type_word") return String(value).trim().toLowerCase() === question.answer.trim().toLowerCase();

  const candidate = Array.isArray(value) ? value : String(value).split(" ");
  if (question.kind === "arrange_letters") {
    return candidate.join("") === question.answerTokens.join("");
  }
  return candidate.join(" ") === question.answerTokens.join(" ");
}
