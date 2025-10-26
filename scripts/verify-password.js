const bcrypt = require('bcryptjs');

// The stored hash from the database
const storedHash = '$2b$10$QTXjDh2uHX8wj2F3tD6c9Ob0aTBcpX03QqbEaREnZUGMPggERTOQC';

// Test different passwords
const testPasswords = [
  '5caycm3P!',
  'TestPass1234',
  'Admin123!',
  'test1234'
];

console.log('Testing password verification...\n');

testPasswords.forEach(async (password) => {
  try {
    const isValid = await bcrypt.compare(password, storedHash);
    console.log(`Password "${password}": ${isValid ? '✅ MATCH' : '❌ NO MATCH'}`);
  } catch (error) {
    console.log(`Password "${password}": ❌ ERROR - ${error.message}`);
  }
});

// Also test creating a new hash to verify bcrypt is working
console.log('\n--- Testing hash creation ---');
bcrypt.hash('TestNewPassword', 10).then(hash => {
  console.log('New hash created:', hash);
  return bcrypt.compare('TestNewPassword', hash);
}).then(result => {
  console.log('Verification of new hash:', result ? '✅ SUCCESS' : '❌ FAILED');
}).catch(err => {
  console.error('Error:', err.message);
});
