import { channel } from 'node:diagnostics_channel';
import { nativeCiConfiguration } from './native-ci-config.mjs';

nativeCiConfiguration(process.env);

channel('http.server.response.finish').subscribe(({ request, response }) => {
  if (request.method === 'POST' && request.url === '/api/auth/login') {
    console.log(`Native CI login response HTTP ${response.statusCode}`);
  }
});
