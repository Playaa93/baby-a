/**
 * Test final password hashing implementation
 */

const PBKDF2_ITERATIONS = 100000;
const SALT_LENGTH = 16;

function hexToUint8Array(hex) {
  const matchResult = hex.match(/.{1,2}/g);
  if (!matchResult) {
    throw new Error('Invalid hex string');
  }
  return new Uint8Array(matchResult.map(byte => parseInt(byte, 16)));
}

async function hashPassword(password, providedSalt) {
  const encoder = new TextEncoder();
  const salt = providedSalt || crypto.getRandomValues(new Uint8Array(SALT_LENGTH));

  // Import password as key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

  // Derive key using PBKDF2
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  // Export the key as raw ArrayBuffer
  const exportedKey = await crypto.subtle.exportKey('raw', key);
  const hashBuffer = new Uint8Array(exportedKey);

  // Convert to hex
  const hashHex = Array.from(hashBuffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  const saltHex = Array.from(salt)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return `${saltHex}:${hashHex}`;
}

async function verifyPassword(password, storedHash) {
  const [saltHex, originalHash] = storedHash.split(':');
  if (!saltHex || !originalHash) {
    throw new Error('Invalid hash format');
  }

  const salt = hexToUint8Array(saltHex);
  const attemptHashWithSalt = await hashPassword(password, salt);
  const [, attemptHash] = attemptHashWithSalt.split(':');

  return attemptHash === originalHash;
}

async function test() {
  try {
    console.log('Testing password hashing and verification...\n');

    const password = 'Test1234!';

    // Hash the password
    const hash = await hashPassword(password);
    console.log('Password:', password);
    console.log('Hash:', hash);
    console.log('Hash length:', hash.length);
    console.log('');

    // Verify correct password
    const isValid = await verifyPassword(password, hash);
    console.log('Verify correct password:', isValid ? '✅ PASS' : '❌ FAIL');

    // Verify wrong password
    const isInvalid = await verifyPassword('WrongPassword123!', hash);
    console.log('Verify wrong password:', !isInvalid ? '✅ PASS' : '❌ FAIL');

    if (isValid && !isInvalid) {
      console.log('\n✅ All tests passed!');
    } else {
      console.log('\n❌ Tests failed!');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

test();
