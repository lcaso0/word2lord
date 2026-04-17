import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, View } from "react-native";
import { Avatar, Button, RadioButton, Snackbar, Text, TextInput } from "react-native-paper";
import { AppScreen, ScreenHeader, SectionCard } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { AccountType } from "@/src/types/domain";

const baseRoles: AccountType[] = ["student", "teacher", "self"];

export default function SettingsScreen() {
  const { user, profile, refresh } = useRequireSignedIn();
  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [accountType, setAccountType] = useState<AccountType>(profile?.accountType ?? "student");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatarUrl ?? null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const availableRoles = profile?.isAdmin ? [...baseRoles, "admin" as const] : baseRoles;

  async function pickAvatar() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setMessage("Photo access is required to choose an avatar.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUrl(result.assets[0]?.uri ?? null);
    }
  }

  async function saveProfile() {
    if (!user) return;
    if (!fullName.trim()) {
      setMessage("Display name is required.");
      return;
    }

    try {
      setSavingProfile(true);
      await repository.updateProfile(user.id, {
        fullName: fullName.trim(),
        accountType,
        avatarUrl,
      });
      await refresh();
      setMessage("Profile updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword() {
    if (!user) return;
    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setSavingPassword(true);
      await repository.changePassword(user.id, password);
      setPassword("");
      setConfirmPassword("");
      setMessage("Password updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update password.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <AppScreen>
      <ScreenHeader
        title="Profile settings"
        subtitle="Manage your account details, role, avatar, and password from one place."
        backHref="/(app)/home"
      />
      <SectionCard title="Profile">
        <View style={{ alignItems: "center", gap: 12 }}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={{ width: 96, height: 96, borderRadius: 48 }} />
          ) : (
            <Avatar.Text
              size={96}
              label={(fullName.trim() || user?.email || "U").slice(0, 2).toUpperCase()}
            />
          )}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button mode="contained-tonal" onPress={pickAvatar}>
              Choose avatar
            </Button>
            <Button mode="text" onPress={() => setAvatarUrl(null)}>
              Remove
            </Button>
          </View>
        </View>
        <TextInput mode="outlined" label="Display name" value={fullName} onChangeText={setFullName} />
        <TextInput mode="outlined" label="Email" value={user?.email ?? ""} disabled />
        <View style={{ gap: 8 }}>
          <Text variant="titleMedium">Account type</Text>
          <RadioButton.Group value={accountType} onValueChange={(value) => setAccountType(value as AccountType)}>
            {availableRoles.map((role) => (
              <RadioButton.Item
                key={role}
                label={role === "self" ? "Self education" : role[0].toUpperCase() + role.slice(1)}
                value={role}
              />
            ))}
          </RadioButton.Group>
        </View>
        <Text variant="bodySmall">
          Avatar images currently store the selected image URI directly. This is suitable for local/dev use until a full storage upload flow is added.
        </Text>
        <Button mode="contained" loading={savingProfile} onPress={saveProfile}>
          Save profile
        </Button>
      </SectionCard>
      <SectionCard title="Security">
        <TextInput
          mode="outlined"
          label="New password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <TextInput
          mode="outlined"
          label="Confirm new password"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <Button mode="contained-tonal" loading={savingPassword} onPress={savePassword}>
          Change password
        </Button>
      </SectionCard>
      <Snackbar visible={Boolean(message)} onDismiss={() => setMessage(null)}>
        {message}
      </Snackbar>
    </AppScreen>
  );
}
