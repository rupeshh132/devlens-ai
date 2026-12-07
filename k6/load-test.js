import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8081';

export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 200 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const healthRes = http.get(`${BASE_URL}/actuator/health`);
  check(healthRes, { 'health 200': (r) => r.status === 200 });

  const pyqRes = http.get(`${BASE_URL}/api/v1/learn/pyq`);
  check(pyqRes, { 'pyq list 200/401': (r) => r.status === 200 || r.status === 401 });

  sleep(1);
}
