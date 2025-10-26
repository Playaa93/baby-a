/**
 * Test new password hashing implementation
 */

async function deriveKey(password, salt) {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);

  // Import password as key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

  // Derive key using PBKDF2 with AES-GCM
  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  // Export the derived key as raw ArrayBuffer
  return crypto.subtle.exportKey('raw', derivedKey);
}

function arrayBufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await deriveKey(password, salt);

  const saltHex = arrayBufferToHex(salt);
  const hashHex = arrayBufferToHex(hash);

  return `100000$${saltHex}$${hashHex}`;
}

async function test() {
  try {
    console.log('Testing new password hashing...\n');

    const password = 'Test1234!';
    const hash = await hashPassword(password);

    console.log('Password:', password);
    console.log('Hash:', hash);
    console.log('\nHash length:', hash.length);
    console.log('✅ Password hashing successful!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

test();
