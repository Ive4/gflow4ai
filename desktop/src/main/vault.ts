/**
 * Proxy passwords are encrypted with the OS key (Windows DPAPI via Electron safeStorage).
 * Fail closed: when encryption is unavailable we refuse to store a password instead of writing it plain.
 */
import { StudioError } from "../../../src/studio/api";

export interface Vault {
  available(): boolean;
  encrypt(plain: string): Buffer;
  decrypt(blob: Uint8Array): string;
}

export interface SafeStorageLike {
  isEncryptionAvailable(): boolean;
  encryptString(plain: string): Buffer;
  decryptString(blob: Buffer): string;
}

export function safeStorageVault(ss: SafeStorageLike): Vault {
  const available = () => {
    try {
      return ss.isEncryptionAvailable();
    } catch {
      return false;
    }
  };
  return {
    available,
    encrypt(plain) {
      if (!available()) throw new StudioError("此电脑未启用 Windows 加密，无法保存代理密码", "vault");
      return ss.encryptString(plain);
    },
    decrypt(blob) {
      if (!available()) throw new StudioError("无法在此电脑上解密代理密码", "vault");
      return ss.decryptString(Buffer.from(blob));
    },
  };
}
