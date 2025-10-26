/**
 * Create Super Admin Account
 * Script to hash password and generate SQL for admin account creation
 */

// Simulate Web Crypto API for password hashing
const crypto = require('crypto');

const PBKDF2_ITERATIONS = 100000;
const HASH_LENGTH = 32; // 256 bits
const SALT_LENGTH = 16; // 128 bits

/**
 * Generate random salt
 */
function generateSalt() {
  return crypto.randomBytes(SALT_LENGTH);
}

/**
 * Convert buffer to hex string
 */
function bufferToHex(buffer) {
  return buffer.toString('hex');
}

/**
 * Hash password using PBKDF2
 */
function hashPassword(password) {
  const salt = generateSalt();
  const hash = crypto.pbkdf2Sync(
    password,
    salt,
    PBKDF2_ITERATIONS,
    HASH_LENGTH,
    'sha256'
  );

  // Format: iterations$salt$hash
  return `${PBKDF2_ITERATIONS}$${bufferToHex(salt)}$${bufferToHex(hash)}`;
}

// Admin credentials
const ADMIN_EMAIL = 'h.zukic@hotmail.fr';
const ADMIN_PASSWORD = '5caycm3P!';
const ADMIN_NAME = 'Hazim Zukic';
const ADMIN_ROLE = 'Admin';

// Generate password hash
const passwordHash = hashPassword(ADMIN_PASSWORD);
const adminId = crypto.randomUUID();
const now = Math.floor(Date.now() / 1000);

console.log('=== Super Admin Account Details ===');
console.log('');
console.log('Email:', ADMIN_EMAIL);
console.log('Password:', ADMIN_PASSWORD);
console.log('Name:', ADMIN_NAME);
console.log('Role:', ADMIN_ROLE);
console.log('ID:', adminId);
console.log('');
console.log('Password Hash:', passwordHash);
console.log('');
console.log('=== SQL Insert Statement ===');
console.log('');

const sqlStatement = `INSERT INTO users (id, email, password_hash, first_name, last_name, role, created_at, updated_at)
VALUES (
  '${adminId}',
  '${ADMIN_EMAIL}',
  '${passwordHash}',
  'Hazim',
  'Zukic',
  '${ADMIN_ROLE}',
  ${now},
  ${now}
);`;

console.log(sqlStatement);
console.log('');
console.log('=== Execution Instructions ===');
console.log('');
console.log('Run this command to create the admin account:');
console.log('');
console.log(`cd workers && wrangler d1 execute baby-amalia-db --remote --command "${sqlStatement.replace(/\n/g, ' ')}"`);
