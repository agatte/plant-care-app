import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';

// Mock the api module
vi.mock('../utils/api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

import api from '../utils/api';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  // Default: no saved session, profile call not needed
  api.get.mockRejectedValue(new Error('No token'));
});

describe('AuthContext', () => {
  it('starts with null user and resolves to not loading', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    // With no token in localStorage, loading resolves to false immediately
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.user).toBeNull();
  });

  it('restores user from localStorage on mount', async () => {
    const savedUser = { id: '1', name: 'Test', email: 'test@example.com' };
    localStorage.setItem('token', 'saved-token');
    localStorage.setItem('user', JSON.stringify(savedUser));
    api.get.mockResolvedValue({ data: savedUser });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.user).toEqual(savedUser);
      expect(result.current.loading).toBe(false);
    });
  });

  it('login stores token and user', async () => {
    const mockResponse = {
      data: {
        token: 'jwt-token',
        user: { id: '1', name: 'Test', email: 'test@example.com' },
      },
    };
    api.post.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.login('test@example.com', 'password');
    });

    expect(result.current.user).toEqual(mockResponse.data.user);
    expect(localStorage.getItem('token')).toBe('jwt-token');
    expect(JSON.parse(localStorage.getItem('user'))).toEqual(mockResponse.data.user);
  });

  it('register stores token and returns emailSent', async () => {
    const mockResponse = {
      data: {
        token: 'jwt-token',
        user: { id: '1', name: 'New User', email: 'new@example.com' },
        emailSent: true,
      },
    };
    api.post.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    let registerResult;
    await act(async () => {
      registerResult = await result.current.register('New User', 'new@example.com', 'Pass123!@', 'NYC');
    });

    expect(registerResult.emailSent).toBe(true);
    expect(result.current.user).toEqual(mockResponse.data.user);
    expect(localStorage.getItem('token')).toBe('jwt-token');
  });

  it('logout clears user and storage', async () => {
    localStorage.setItem('token', 'old-token');
    localStorage.setItem('user', JSON.stringify({ id: '1' }));
    api.get.mockResolvedValue({ data: { id: '1' } });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    api.post.mockRejectedValue(new Error('ignored'));

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('updateUser updates state and storage', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    const updatedUser = { id: '1', name: 'Updated Name' };
    act(() => {
      result.current.updateUser(updatedUser);
    });

    expect(result.current.user).toEqual(updatedUser);
    expect(JSON.parse(localStorage.getItem('user'))).toEqual(updatedUser);
  });

  it('refreshUser fetches latest profile', async () => {
    const freshProfile = { id: '1', name: 'Test', emailVerified: true };
    api.get.mockResolvedValue({ data: freshProfile });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    let refreshed;
    await act(async () => {
      refreshed = await result.current.refreshUser();
    });

    expect(refreshed).toEqual(freshProfile);
    expect(result.current.user).toEqual(freshProfile);
  });

  it('throws when useAuth is used outside AuthProvider', () => {
    // Suppress console.error for expected error
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within AuthProvider');

    spy.mockRestore();
  });
});
