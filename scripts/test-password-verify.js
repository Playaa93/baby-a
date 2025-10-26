/**
 * Test password verification
 */

const crypto = require('crypto');

// Test password and hash from database
const testPassword = '5caycm3P!';
const storedHash = '100000$5391f8c5495aebb6574ee27f5cd31cb5$a804331cd502a5834c267fcad115c42f0de02d8f7baabc566c781aa41381dfb0';

console.log('Testing password verification...\n');
console.log('Password:', testPassword);
console.log('Stored hash:', storedHash);
console.log('');

// Parse the stored hash
const [iterations, salt, hash] = storedHash.split('$');

console.log('Iterations:', iterations);
console.log('Salt:', salt);
console.log('Expected hash:', hash);
console.log('');

// Generate hash from the test password
const computedHashBuffer = crypto.pbkdf2Sync(
  testPassword,
  Buffer.from(salt, 'hex'),
  parseInt(iterations),
  32,
  'sha256'
);

const computedHash = computedHashBuffer.toString('hex');

console.log('Computed hash:', computedHash);
console.log('');
console.log('Match:', computedHash === hash ? '✅ YES' : '❌ NO');
