// Executed only by tools/local-preview/start.mjs --check, with a fresh in-memory database.
// Use the real Axios client, browser multipart encoding, refresh cookies and React detail page.
import { env } from 'node:process';
import { expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PlantDetail from '../pages/PlantDetail';
import EditPlant from '../pages/EditPlant';
import api from '../utils/api';

async function login() {
  expect(window.location.origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  expect(api.defaults.baseURL).toBe('/api');
  const { data } = await api.post('/auth/login', {
    email: 'garden@example.invalid', password: env.SAMPLE_PASSWORD,
  });
  expect(typeof data.token).toBe('string');
  localStorage.setItem('token', data.token);
}

it('renews a local session and saves the first photo from the detail form through PostgreSQL', async () => {
  await login();
  // Exercise concurrent requests after an expired access token. Only the HTTP-only
  // cookie from the login request can renew this session.
  localStorage.setItem('token', 'expired-fixture');
  const [profile, list] = await Promise.all([api.get('/auth/profile'), api.get('/plants')]);
  expect(profile.data.email).toBe('garden@example.invalid');
  const plant = list.data.find(p => p.name === 'ZZ Plant');
  expect(plant.imageUrl).toBeNull();
  const path = '/plants/' + plant.id;
  render(<MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Routes><Route path="/plants/:id" element={<PlantDetail />} /></Routes>
  </MemoryRouter>);
  await screen.findByRole('button', { name: 'Add Photo' });
  fireEvent.click(screen.getByText('Care journal'));
  fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
  fireEvent.change(screen.getByLabelText('Journal note'), { target: { value: 'A second shoot' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
  await screen.findByText('A second shoot', { selector: 'p' });
  const afterNote = (await api.get(path)).data;
  expect(afterNote.journalEntries.some(e => e.text === 'A second shoot')).toBe(true);
  expect(afterNote.nextWateringDate).toBe(plant.nextWateringDate);
  const bytes = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR7sAAAAASUVORK5CYII='), c => c.charCodeAt(0));
  const image = new File([bytes], 'leaf.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('Plant photo'), { target: { files: [image] } });
  await screen.findByRole('button', { name: 'Change Photo' }, { timeout: 3000 });
  const saved = (await api.get(path)).data;
  expect(saved.imageUrl).toMatch(/^\/preview-photos\//);
  expect(screen.getByAltText(plant.name)).toHaveAttribute('src', saved.imageUrl);
  expect((await api.get('/plants')).data.find(p => p.id === plant.id).imageUrl).toBe(saved.imageUrl);
  expect(saved.wateringLogs).toHaveLength(1);
  const response = await fetch(window.location.origin + saved.imageUrl);
  expect(response.headers.get('content-type')).toBe('image/png');
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
}, 12000);

it('saves light settings and a soil check through the actual forms without adding water', async () => {
  await login();
  await api.put('/auth/profile', { location: 'Overcast' });
  const { data: { plant } } = await api.post('/plants', {
    name: 'Example ivy', type: 'Pothos', location: 'Office', lightSource: 'window',
    lightLevel: 'Bright indirect light', potSize: 'Medium (6-8 inches)',
  });
  const path = '/plants/' + plant.id;
  await api.put(path, { wateringOverrideDays: 13 });
  await api.post(path + '/water', {});
  const before = (await api.get(path)).data;
  expect(before.wateringFrequency).toBe(14);
  render(<MemoryRouter initialEntries={[path + '/edit']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Routes>
      <Route path="/plants/:id/edit" element={<EditPlant />} />
      <Route path="/plants/:id" element={<PlantDetail />} />
    </Routes>
  </MemoryRouter>);
  const change = (input, value) => fireEvent.change(input, { target: { value } });
  const click = name => fireEvent.click(screen.getByRole('button', { name }));
  change(await screen.findByLabelText('Light source'), 'mixed');
  change(screen.getByLabelText('Grow light hours per day'), '8.5');
  change(screen.getByLabelText('Potting mix'), 'fast');
  click('Save Changes');
  expect(await screen.findByText('13 days')).toBeVisible();
  expect(screen.getByText(/Window \+ grow light · 8.5 h\/day/)).toBeVisible();
  click('Log reading');
  click('Damp');
  change(screen.getByLabelText(/Depth in inches/), '3');
  click('Save reading');
  expect(await screen.findByText('Hold off on watering')).toBeVisible();
  const after = (await api.get(path)).data;
  expect(after).toMatchObject({ wateringFrequency: 13, lightSource: 'mixed', soilMix: 'fast', growLightHours: 8.5 });
  expect(after.moistureReadings).toHaveLength(1);
  expect(after.wateringLogs).toEqual(before.wateringLogs);
}, 12000);
