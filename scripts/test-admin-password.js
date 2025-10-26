/**
 * Test password hash verification
 * Verifies if the stored hash matches the password
 */

const crypto = require('crypto');

const PBKDF2_ITERATIONS = 100000;
const HASH_LENGTH = 32;

/**
 * Verify password
 */
function verifyPassword(password, storedHash) {
  try {
    const parts = storedHash.split('$');
    if (parts.length !== 3) {
      console.error('Invalid hash format');
      return false;
    }

    const iterations = parseInt(parts[0], 10);
    const salt = Buffer.from(parts[1], 'hex');
    const hash = parts[2];

    // Derive hash from password
    const derivedHash = crypto.pbkdf2Sync(
      password,
      salt,
      iterations,
      HASH_LENGTH,
      'sha256'
    );

    const derivedHashHex = derivedHash.toString('hex');

    console.log('Stored hash:  ', hash);
    console.log('Derived hash: ', derivedHashHex);
    console.log('Match:', hash === derivedHashHex);

    return hash === derivedHashHex;
  } catch (error) {
    console.error('Verification error:', error);
    return false;
  }
}

const password = '5caycm3P!';
const storedHash = '100000$ac23721be9e613ef4b53666288e73ccd$dc172ec790f7a5bcc859bbc51832427c91543a479f61afb3a812ac31deab207f';

console.log('Testing password verification...');
console.log('Password:', password);
console.log('Stored hash:', storedHash);
console.log('');

const isValid = verifyPassword(password, storedHash);
console.log('');
console.log('Result:', isValid ? '✅ VALID' : '❌ INVALID');
