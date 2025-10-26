/**
 * Verify stored password hash from database
 */

const crypto = require('crypto');

const PBKDF2_ITERATIONS = 100000;
const HASH_LENGTH = 32;

function verifyPassword(password, storedHash) {
  try {
    const parts = storedHash.split('$');
    if (parts.length !== 3) {
      console.error('Invalid hash format. Expected 3 parts, got:', parts.length);
      return false;
    }

    const iterations = parseInt(parts[0], 10);
    const salt = Buffer.from(parts[1], 'hex');
    const hash = parts[2];

    console.log('Iterations:', iterations);
    console.log('Salt (hex):', parts[1]);
    console.log('Stored hash:', hash);
    console.log('');

    // Derive hash from password
    const derivedHash = crypto.pbkdf2Sync(
      password,
      salt,
      iterations,
      HASH_LENGTH,
      'sha256'
    );

    const derivedHashHex = derivedHash.toString('hex');

    console.log('Derived hash:', derivedHashHex);
    console.log('Match:', hash === derivedHashHex);

    return hash === derivedHashHex;
  } catch (error) {
    console.error('Verification error:', error);
    return false;
  }
}

// This will be replaced with the actual hash from database
const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('Usage: node verify-stored-hash.js <password> <stored_hash>');
  console.log('Example: node verify-stored-hash.js "5caycm3P!" "100000$abc...$def..."');
  process.exit(1);
}

const password = args[0];
const storedHash = args[1];

console.log('=== Password Verification ===');
console.log('Password:', password);
console.log('Stored hash:', storedHash);
console.log('');

const isValid = verifyPassword(password, storedHash);
console.log('');
console.log('Result:', isValid ? '✅ VALID' : '❌ INVALID');
