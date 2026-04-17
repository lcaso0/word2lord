import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppScreen, RouteTile, ScreenHeader, SectionCard } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { Button, TextInput } from "react-native-paper";

const emptyForm = {
  id: "",
  english: "",
  arabic: "",
  sentence: "",
  englishMeaning: "",
  imageUrl: "",
  day: "1",
  book: "1",
};

export default function AdminWordsScreen() {
  const [book, setBook] = useState("1");
  const [form, setForm] = useState(emptyForm);
  const wordsQuery = useQuery({
    queryKey: ["admin-words", book],
    queryFn: () => repository.listWords(Number(book)),
  });

  async function saveWord() {
    await repository.saveWord({
      id: form.id || undefined,
      english: form.english,
      arabic: form.arabic,
      sentence: form.sentence,
      englishMeaning: form.englishMeaning,
      imageUrl: form.imageUrl || null,
      day: Number(form.day),
      book: Number(form.book),
    });
    setForm(emptyForm);
    await wordsQuery.refetch();
  }

  return (
    <AppScreen>
      <ScreenHeader title="Word catalog" subtitle="Create, edit, and delete words with a dedicated native admin screen." backHref="/(app)/home" />
      <SectionCard title="Filters">
        <TextInput mode="outlined" label="Book" value={book} onChangeText={setBook} keyboardType="number-pad" />
      </SectionCard>
      <SectionCard title={form.id ? "Edit word" : "Add word"}>
        <TextInput mode="outlined" label="English" value={form.english} onChangeText={(english) => setForm((value) => ({ ...value, english }))} />
        <TextInput mode="outlined" label="Arabic" value={form.arabic} onChangeText={(arabic) => setForm((value) => ({ ...value, arabic }))} />
        <TextInput mode="outlined" label="Sentence" value={form.sentence} onChangeText={(sentence) => setForm((value) => ({ ...value, sentence }))} />
        <TextInput mode="outlined" label="English meaning" value={form.englishMeaning} onChangeText={(englishMeaning) => setForm((value) => ({ ...value, englishMeaning }))} />
        <TextInput mode="outlined" label="Image URL" value={form.imageUrl} onChangeText={(imageUrl) => setForm((value) => ({ ...value, imageUrl }))} />
        <TextInput mode="outlined" label="Day" value={form.day} onChangeText={(day) => setForm((value) => ({ ...value, day }))} keyboardType="number-pad" />
        <TextInput mode="outlined" label="Book" value={form.book} onChangeText={(nextBook) => setForm((value) => ({ ...value, book: nextBook }))} keyboardType="number-pad" />
        <Button mode="contained" onPress={saveWord}>
          Save word
        </Button>
      </SectionCard>
      {wordsQuery.data?.map((word) => (
        <RouteTile
          key={word.id}
          title={`${word.english} · day ${word.day}`}
          subtitle={word.arabic}
          action={() =>
            setForm({
              id: word.id,
              english: word.english,
              arabic: word.arabic,
              sentence: word.sentence,
              englishMeaning: word.englishMeaning,
              imageUrl: word.imageUrl ?? "",
              day: String(word.day),
              book: String(word.book),
            })
          }
          tone="secondary"
        />
      ))}
      {wordsQuery.data?.length ? (
        <Button
          mode="outlined"
          onPress={async () => {
            if (!form.id) return;
            await repository.deleteWord(form.id);
            setForm(emptyForm);
            await wordsQuery.refetch();
          }}
        >
          Delete selected word
        </Button>
      ) : null}
    </AppScreen>
  );
}
