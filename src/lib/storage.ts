import AsyncStorage from "@react-native-async-storage/async-storage";

const memoryStorage = new Map<string, string>();

async function safeCall<T>(operation: () => Promise<T>, fallback: () => T | Promise<T>) {
  try {
    return await operation();
  } catch {
    return await fallback();
  }
}

export const appStorage = {
  async getItem(key: string) {
    return safeCall(() => AsyncStorage.getItem(key), () => memoryStorage.get(key) ?? null);
  },
  async setItem(key: string, value: string) {
    return safeCall(
      () => AsyncStorage.setItem(key, value),
      () => {
        memoryStorage.set(key, value);
      },
    );
  },
  async removeItem(key: string) {
    return safeCall(
      () => AsyncStorage.removeItem(key),
      () => {
        memoryStorage.delete(key);
      },
    );
  },
};
