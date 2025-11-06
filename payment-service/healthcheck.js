const http = require('http');

const options = {
  host: 'localhost',
  port: process.env.PORT || 3003,
  path: '/health',
  timeout: 2000,
  method: 'GET'
};

const request = http.request(options, (res) => {
  console.log(`Payment service health check status: ${res.statusCode}`);
  if (res.statusCode === 200) {
    process.exit(0);
  } else {
    process.exit(1);
  }
});

request.on('error', (err) => {
  console.error('Payment service health check error:', err.message);
  process.exit(1);
});

request.on('timeout', () => {
  console.error('Payment service health check timeout');
  request.destroy();
  process.exit(1);
});

request.end();