/**
 * Generate admin account with new hash format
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

async function main() {
  console.log('Generating admin account with new hash format...\n');

  const email = 'h.zukic@hotmail.fr';
  const password = '5caycm3P!';
  const firstName = 'Hazim';
  const lastName = 'Zukic';
  const role = 'Admin';

  const passwordHash = await hashPassword(password);

  console.log('Email:', email);
  console.log('Password:', password);
  console.log('First Name:', firstName);
  console.log('Last Name:', lastName);
  console.log('Role:', role);
  console.log('\nPassword Hash:', passwordHash);
  console.log('\nSQL Command to update user:');
  console.log(`
UPDATE users
SET password_hash = '${passwordHash}'
WHERE email = '${email}';
  `.trim());
}

main().catch(console.error);
