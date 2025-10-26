/**
 * Test exact verification with stored hash from database
 */

const PBKDF2_ITERATIONS = 100000;

function hexToUint8Array(hex) {
  const matchResult = hex.match(/.{1,2}/g);
  if (!matchResult) {
    throw new Error('Invalid hex string');
  }
  return new Uint8Array(matchResult.map(byte => parseInt(byte, 16)));
}

async function hashPassword(password, providedSalt) {
  const encoder = new TextEncoder();
  const salt = providedSalt || crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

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

  const exportedKey = await crypto.subtle.exportKey('raw', key);
  const hashBuffer = new Uint8Array(exportedKey);

  const hashHex = Array.from(hashBuffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  const saltHex = Array.from(salt)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return `${saltHex}:${hashHex}`;
}

async function verifyPassword(password, storedHash) {
  try {
    const [saltHex, originalHash] = storedHash.split(':');
    if (!saltHex || !originalHash) {
      throw new Error('Invalid hash format');
    }

    const salt = hexToUint8Array(saltHex);
    const attemptHashWithSalt = await hashPassword(password, salt);
    const [, attemptHash] = attemptHashWithSalt.split(':');

    console.log('Salt:', saltHex);
    console.log('Original hash:', originalHash);
    console.log('Computed hash:', attemptHash);
    console.log('Match:', attemptHash === originalHash);

    return attemptHash === originalHash;
  } catch (error) {
    console.error('Verification error:', error);
    return false;
  }
}

async function test() {
  console.log('Testing verification with stored hash...\n');

  const password = '5caycm3P!';
  const storedHash = '9807bb4cba1043bd0f0e406c429e0ff1:38d1d776f7eaf68f80bb59a3701dc55e7537dc17b8d43f2264d5c7130301c5ae';

  console.log('Password:', password);
  console.log('Stored hash:', storedHash);
  console.log('');

  const isValid = await verifyPassword(password, storedHash);

  console.log('');
  console.log('Result:', isValid ? '✅ VALID' : '❌ INVALID');
}

test().catch(console.error);
