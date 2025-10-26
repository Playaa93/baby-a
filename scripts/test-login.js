/**
 * Test Login API
 * Script to test login without curl escaping issues
 */

const https = require('https');

const API_URL = 'baby-amalia-api.hzukic.workers.dev';
const email = 'h.zukic@hotmail.fr';
const password = '5caycm3P!';

const postData = JSON.stringify({
  email: email,
  password: password
});

const options = {
  hostname: API_URL,
  port: 443,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

console.log('=== Testing Login API ===');
console.log('URL:', `https://${API_URL}/api/auth/login`);
console.log('Email:', email);
console.log('Password:', password);
console.log('');
console.log('Sending request...');
console.log('');

const req = https.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log('Status Code:', res.statusCode);
    console.log('Response:');
    try {
      const json = JSON.parse(data);
      console.log(JSON.stringify(json, null, 2));

      if (res.statusCode === 200 && json.tokens) {
        console.log('');
        console.log('✅ LOGIN SUCCESSFUL!');
        console.log('Role:', json.user.role);
        console.log('Access Token:', json.tokens.accessToken.substring(0, 50) + '...');
      } else {
        console.log('');
        console.log('❌ LOGIN FAILED');
      }
    } catch (error) {
      console.log(data);
    }
  });
});

req.on('error', (error) => {
  console.error('Error:', error);
});

req.write(postData);
req.end();
