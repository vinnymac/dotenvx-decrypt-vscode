export const CONSTANTS = {
  EXTENSION_NAME: 'dotenvx-decrypt-vscode',
  DOTENVX_SCHEME: 'dotenvx',

  COMMANDS: {
    SHOW_DECRYPTED: 'dotenvx.showDecryptedDotenv',
    CHECK_VERSION: 'dotenvx.checkVersion',
    TOGGLE_VISIBILITY: 'dotenvx.toggleSecretVisibility',
    HIDE_SECRETS: 'dotenvx.hideSecrets',
    SHOW_SECRETS: 'dotenvx.showSecrets',
    TOGGLE_TOUCHBAR: 'dotenvx.toggleSecretVisibilityTouchbar',
    ENCRYPT_DOTENV: 'dotenvx.encryptDotenv',
    SET_SECRET: 'dotenvx.setSecretForKey',
    COPY_SECRET: 'dotenvx.copySecretForKey',
    COPY_SECRET_LINE: 'dotenvx.copySecretOnLine',
    DECRYPT_SECRET_LINE: 'dotenvx.decryptSecretOnLine',
    ENCRYPT_SECRET_LINE: 'dotenvx.encryptSecretOnLine',
  },

  MESSAGES: {
    NO_ACTIVE_EDITOR: 'No active editor found',
    DOTENVX_NOT_FOUND:
      'dotenvx binary not found. Please install dotenvx globally or in your project, then try again.',
    UNSUPPORTED_VERSION: 'Unsupported dotenvx version, must be 1.0.0 or higher',
    INCORRECT_SCHEME: 'Incorrect scheme: ',
    FILE_NOT_SUPPORTED: 'The open document is not supported, try a .env file.',
    NO_KEY_PROVIDED: 'No key provided unable to proceed.',
    NO_SECRET_PROVIDED: 'No secret provided unable to proceed.',
    NOTHING_TO_COPY: 'Nothing to copy.',
    NOTHING_TO_DECRYPT: 'Nothing to decrypt.',
    NOTHING_TO_ENCRYPT: 'Nothing to encrypt.',
    PUBLIC_KEY_NO_DECRYPT: 'The public key cannot be decrypted.',
    PUBLIC_KEY_NO_ENCRYPT: 'The public key should never be encrypted.',
    SECRET_NOT_ENCRYPTED: 'The secret is not encrypted.',
    SECRET_ALREADY_ENCRYPTED: 'The secret is already encrypted.',
    FILE_ENCRYPTED: 'File has been encrypted using dotenvx',
  },

  REGEX: {
    ENV_KEY: /^[a-zA-Z_][a-zA-Z_0-9]*$/,
    ENV_VAR: /([a-zA-Z_][a-zA-Z_0-9]*)=/,
    ENV_VAR_WITH_VALUE: /([a-zA-Z_][a-zA-Z_0-9]*)=['"]?([^'"]+)['"]?/,
    ENCRYPTED_VALUE: /^encrypted:.+/,
    PUBLIC_KEY: /^DOTENV_PUBLIC_KEY/,
  },

  FILE_PATTERNS: {
    ENV_FILE_PREFIX: '.env',
    EXCLUDED_FILES: ['.env.keys', '.env.vault'],
  },

  DECORATIONS: {
    DECRYPTED_COLOR: '#328f8f',
    MASK_OPACITY: '0',
    LETTER_SPACING: '-1ch',
  },

  TIMEOUTS: {
    VERSION_CHECK_DELAY: 1000,
    DEBOUNCE_DELAY: 300,
  },

  BINARY_PATHS: {
    GLOBAL: 'dotenvx',
    LOCAL_NODE_MODULES: 'node_modules/.bin/dotenvx',
    MODULE_PATH: 'node_modules/@dotenvx/dotenvx/src/lib/main.js',
  },
} as const;

export type CommandName = (typeof CONSTANTS.COMMANDS)[keyof typeof CONSTANTS.COMMANDS];
export type MessageKey = keyof typeof CONSTANTS.MESSAGES;
