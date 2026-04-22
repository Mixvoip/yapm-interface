import sodium from "libsodium-wrappers-sumo";
import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";

export interface EncryptionKeyPair {
  publicKey: string;
  privateKey: string;
}

export class EncryptionService {
  private static instance: EncryptionService;
  private keyPair: EncryptionKeyPair | null = null;
  private serverPublicKey: string | null = null;
  private isInitialized = false;

  // Password caching key (session-specific)
  private passwordCacheKey: Uint8Array | null = null;

  private static ARGON2_TIME_LIMIT = 3;
  private static ARGON2_MEMORY_LIMIT = 64 * 1024 * 1024;

  private constructor() {}

  public static getInstance(): EncryptionService {
    if (!EncryptionService.instance) {
      EncryptionService.instance = new EncryptionService();
    }
    return EncryptionService.instance;
  }

  /**
   * Initialize the encryption service
   */
  public async init(serverPublicKey?: string): Promise<void> {
    await sodium.ready;

    if (serverPublicKey) {
      this.serverPublicKey = serverPublicKey;
    } else {
      this.serverPublicKey = process.env.SERVER_PUBLIC_KEY || null;
    }

    if (!this.serverPublicKey) {
      throw new Error("SERVER_PUBLIC_KEY not provided and not found in environment variables");
    }

    this.generateKeyPair();
    this.generatePasswordCacheKey();
    this.isInitialized = true;
  }

  /**
   * Convert base64 string to Uint8Array
   */
  public base64ToUint8Array(base64: string): Uint8Array {
    try {
      const binaryString = atob(base64.trim());
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes;
    } catch (error) {
      throw new Error(`Failed to decode base64: ${(error as Error).message}`);
    }
  }

  /**
   * Convert Uint8Array to base64 string
   */
  public uint8ArrayToBase64(uint8Array: Uint8Array): string {
    try {
      let binaryString = "";
      for (let i = 0; i < uint8Array.length; i++) {
        if (uint8Array[i] !== undefined) {
          binaryString += String.fromCharCode(uint8Array[i]!);
        }
      }
      return btoa(binaryString);
    } catch (error) {
      throw new Error(`Failed to encode base64: ${(error as Error).message}`);
    }
  }

  /**
   * Generate a new key pair for this session
   */
  private generateKeyPair(): void {
    const keypair = sodium.crypto_box_keypair();
    this.keyPair = {
      publicKey: this.uint8ArrayToBase64(keypair.publicKey),
      privateKey: this.uint8ArrayToBase64(keypair.privateKey),
    };
  }

  /**
   * Generate a session-specific key for password caching
   */
  private generatePasswordCacheKey(): void {
    this.passwordCacheKey = sodium.randombytes_buf(sodium.crypto_secretbox_KEYBYTES);
  }

  /**
   * Ensure the service is initialized
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.init();
    }
  }

  /**
   * Derive key from password using Argon2ID (matches backend exactly)
   */
  private async deriveKeyFromPassword(password: string, salt: Uint8Array): Promise<Uint8Array> {
    await this.ensureInitialized();

    const passwordBytes = new TextEncoder().encode(password);

    return sodium.crypto_pwhash(
      sodium.crypto_secretbox_KEYBYTES,
      passwordBytes,
      salt,
      EncryptionService.ARGON2_TIME_LIMIT,
      EncryptionService.ARGON2_MEMORY_LIMIT,
      sodium.crypto_pwhash_ALG_ARGON2ID13
    );
  }

  /**
   * Decrypt user's private key using password (matches backend exactly)
   */
  public async decryptUserPrivateKey(
    password: string,
    encryptedPrivateKey: string,
    nonce: string,
    keySalt: string
  ): Promise<string> {
    await this.ensureInitialized();

    try {
      const saltBytes = this.base64ToUint8Array(keySalt);
      const derivedKey = await this.deriveKeyFromPassword(password, saltBytes);

      const decryptedPrivateKey = sodium.crypto_secretbox_open_easy(
        this.base64ToUint8Array(encryptedPrivateKey),
        this.base64ToUint8Array(nonce),
        derivedKey
      );

      return this.uint8ArrayToBase64(decryptedPrivateKey);
    } catch (error) {
      const message = (error as Error).message ?? "";
      if (message.includes("wrong secret key") || message.includes("ciphertext")) {
        throw new Error("Invalid password.");
      }
      throw new Error(`Failed to decrypt user private key: ${message}`);
    }
  }

  /**
   * Decrypt data that was encrypted for user using encryptForUser on backend
   */
  public async decryptDataEncryptedForUser(
    encryptedData: string,
    nonce: string,
    encryptionPublicKey: string,
    userPrivateKey: string
  ): Promise<string> {
    await this.ensureInitialized();

    try {
      const decrypted = sodium.crypto_box_open_easy(
        this.base64ToUint8Array(encryptedData),
        this.base64ToUint8Array(nonce),
        this.base64ToUint8Array(encryptionPublicKey),
        this.base64ToUint8Array(userPrivateKey)
      );

      return sodium.to_string(decrypted);
    } catch (error) {
      throw new Error(`Data decryption failed: ${(error as Error).message}`);
    }
  }

  /**
   * Encrypt credentials for login
   */
  public async encryptCredentials(email: string, password: string): Promise<ClientEncryptedData> {
    await this.ensureInitialized();

    const credentials = { email, password };
    const credentialsJson = JSON.stringify(credentials);
    return this.encryptForServer(credentialsJson);
  }

  /**
   * Encrypt data for the server using the server's public key
   */
  public async encryptForServer(data: string): Promise<ClientEncryptedData> {
    await this.ensureInitialized();

    if (!this.serverPublicKey || !this.keyPair) {
      throw new Error("Server public key or client key pair not available");
    }

    const nonce = sodium.randombytes_buf(sodium.crypto_box_NONCEBYTES);
    const serverPublicKeyBytes = this.base64ToUint8Array(this.serverPublicKey);

    if (serverPublicKeyBytes.length !== sodium.crypto_box_PUBLICKEYBYTES) {
      throw new Error(
        `Invalid server public key length: ${serverPublicKeyBytes.length}, expected: ${sodium.crypto_box_PUBLICKEYBYTES}`
      );
    }

    const clientPrivateKeyBytes = this.base64ToUint8Array(this.keyPair.privateKey);
    const encryptedCredentials = sodium.crypto_box_easy(data, nonce, serverPublicKeyBytes, clientPrivateKeyBytes);

    return {
      encryptedData: this.uint8ArrayToBase64(encryptedCredentials),
      clientPublicKey: this.keyPair.publicKey,
      nonce: this.uint8ArrayToBase64(nonce),
    };
  }

  // ============================
  // PRF-BASED KEY DERIVATION & ENCRYPTION
  // ============================

  /**
   * Derive a 32-byte key from PRF output using HKDF-SHA256 (Web Crypto API)
   */
  public async deriveKeyFromPrf(prfOutput: Uint8Array): Promise<Uint8Array> {
    await this.ensureInitialized();

    const keyMaterial = await crypto.subtle.importKey("raw", prfOutput, "HKDF", false, ["deriveBits"]);

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "HKDF",
        hash: "SHA-256",
        salt: new Uint8Array(0),
        info: new TextEncoder().encode("yapm-private-key-v1"),
      },
      keyMaterial,
      256
    );

    return new Uint8Array(derivedBits);
  }

  /**
   * Decrypt user's private key with a PRF-derived key (no Argon2ID)
   */
  public async decryptUserPrivateKeyWithPrf(
    prfDerivedKey: Uint8Array,
    encryptedPrivateKey: string,
    nonce: string
  ): Promise<string> {
    await this.ensureInitialized();

    try {
      const decryptedPrivateKey = sodium.crypto_secretbox_open_easy(
        this.base64ToUint8Array(encryptedPrivateKey),
        this.base64ToUint8Array(nonce),
        prfDerivedKey
      );

      return this.uint8ArrayToBase64(decryptedPrivateKey);
    } catch (error) {
      throw new Error(`Failed to decrypt private key with PRF key: ${(error as Error).message}`);
    }
  }

  /**
   * Encrypt user's private key with a PRF-derived key (for registration)
   */
  public async encryptPrivateKeyWithPrf(
    privateKey: string,
    prfDerivedKey: Uint8Array
  ): Promise<{ encryptedPrivateKey: string; nonce: string }> {
    await this.ensureInitialized();

    const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
    const encryptedPrivateKey = sodium.crypto_secretbox_easy(this.base64ToUint8Array(privateKey), nonce, prfDerivedKey);

    return {
      encryptedPrivateKey: this.uint8ArrayToBase64(encryptedPrivateKey),
      nonce: this.uint8ArrayToBase64(nonce),
    };
  }

  // ============================
  // PASSWORD CACHING METHODS (for use by auth store)
  // ============================

  /**
   * Encrypt a password for caching (to be used by auth store)
   */
  public async encryptPasswordForCache(password: string): Promise<{ encryptedPassword: string; nonce: string }> {
    await this.ensureInitialized();

    if (!this.passwordCacheKey) {
      throw new Error("Password cache key not available");
    }

    const passwordBytes = sodium.from_string(password);
    const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
    const encryptedPassword = sodium.crypto_secretbox_easy(passwordBytes, nonce, this.passwordCacheKey);

    return {
      encryptedPassword: this.uint8ArrayToBase64(encryptedPassword),
      nonce: this.uint8ArrayToBase64(nonce),
    };
  }

  /**
   * Decrypt a cached password (to be used by auth store)
   */
  public async decryptCachedPassword(encryptedPassword: string, nonce: string): Promise<string> {
    await this.ensureInitialized();

    if (!this.passwordCacheKey) {
      throw new Error("Password cache key not available");
    }

    const encryptedPasswordBytes = this.base64ToUint8Array(encryptedPassword);
    const nonceBytes = this.base64ToUint8Array(nonce);

    const decryptedPasswordBytes = sodium.crypto_secretbox_open_easy(
      encryptedPasswordBytes,
      nonceBytes,
      this.passwordCacheKey
    );

    return sodium.to_string(decryptedPasswordBytes);
  }

  /**
   * Reset the service (useful for logout)
   */
  public reset(): void {
    this.keyPair = null;
    this.serverPublicKey = null;
    this.passwordCacheKey = null;
    this.isInitialized = false;
  }
}

export const encryptionService = EncryptionService.getInstance();
