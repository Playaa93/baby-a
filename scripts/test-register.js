/**
 * Test registration with simple password
 */

const https = require('https');

const email = 'test@example.com';
const password = 'Test1234!';
const name = 'Test User';

const data = JSON.stringify({
  email,
  password,
  name,
  role: 'Viewer'
});

const options = {
  hostname: 'baby-amalia-api.hzukic.workers.dev',
  port: 443,
  path: '/api/auth/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = https.request(options, (res) => {
  let body = '';

  res.on('data', (chunk) => {
    body += chunk;
  });

  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response:', body);

    if (res.statusCode === 200 || res.statusCode === 201) {
      console.log('\n✅ Registration successful!');
      console.log(`Email: ${email}`);
      console.log(`Password: ${password}`);
    }
  });
});

req.on('error', (error) => {
  console.error('Error:', error);
});

req.write(data);
req.end();
