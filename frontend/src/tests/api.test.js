import { afterEach, describe, expect, it, vi } from 'vitest';
import api from '../utils/api';

const originalAdapter = api.defaults.adapter;
const ok = (config, data) => ({ config, data, status: 200, headers: {} });
const expired = config => Promise.reject({ config, response: { status: 401 } });
afterEach(() => { api.defaults.adapter = originalAdapter; });

describe('Plant Care HTTP client', () => {
  it('rejects a successful HTML fallback on a write', async () => {
    api.defaults.adapter = async config => ok(config, '<!doctype html><title>Plant Care</title>');
    await expect(api.post('/plants/example/water', {})).rejects.toThrow(/confirm/);
  });

  it('does not refresh an unsuccessful sign-in', async () => {
    api.defaults.adapter = vi.fn(expired);
    await expect(api.post('/auth/login', {})).rejects.toMatchObject({ response: { status: 401 } });
    expect(api.defaults.adapter).toHaveBeenCalledOnce();
  });

  it('preserves the session through renewal outages and retries on the next read', async () => {
    localStorage.setItem('token', 'expired');
    localStorage.setItem('user', '{"name":"Sample"}');
    let failures = 0;
    api.defaults.adapter = async config => {
      if (config.url === '/auth/refresh') {
        failures++;
        if (failures === 1) throw new Error('Offline');
        if (failures === 2) return Promise.reject({ config, response: { status: 500 } });
        return ok(config, { token: 'fresh' });
      }
      return config.headers.Authorization === 'Bearer fresh' ? ok(config, []) : expired(config);
    };
    await expect(api.get('/plants')).rejects.toThrow('Offline');
    expect(localStorage.getItem('token')).toBe('expired');
    expect(localStorage.getItem('user')).toBe('{"name":"Sample"}');
    await expect(api.get('/plants')).rejects.toMatchObject({ response: { status: 500 } });
    expect(localStorage.getItem('token')).toBe('expired');
    expect(localStorage.getItem('user')).toBe('{"name":"Sample"}');
    await expect(api.get('/plants')).resolves.toMatchObject({ data: [] });
    expect(localStorage.getItem('token')).toBe('fresh');
  });

  it('clears a session when the API explicitly rejects the refresh credential', async () => {
    localStorage.setItem('token', 'expired');
    localStorage.setItem('user', '{"name":"Sample"}');
    api.defaults.adapter = vi.fn(expired);
    await expect(api.get('/plants')).rejects.toMatchObject({ response: { status: 401 } });
    expect(api.defaults.adapter).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('shares one refresh for concurrent reads without attaching it to later guest requests', async () => {
    localStorage.setItem('token', 'old');
    let refresh = 0;
    api.defaults.adapter = async config => {
      if (config.url === '/auth/refresh') {
        refresh++;
        return ok(config, { token: 'new' });
      }
      if (config.headers.Authorization === 'Bearer old') return expired(config);
      return ok(config, { signedIn: !!config.headers.Authorization });
    };
    const reads = await Promise.all([api.get('/plants'), api.get('/weather')]);
    expect(reads.map(r => r.data.signedIn)).toEqual([true, true]);
    expect(refresh).toBe(1);
    localStorage.removeItem('token');
    const guest = await api.post('/recommendations/recommend', {});
    expect(guest.data.signedIn).toBe(false);
  });
});
