import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '20s', target: 10 },
    { duration: '40s', target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const response = http.get(`${baseUrl}/dashboard/rooms`);
  check(response, {
    'public room list responds successfully': (result) => result.status === 200,
    'room list returns JSON': (result) => result.headers['Content-Type']?.includes('application/json'),
  });
  sleep(0.5);
}
