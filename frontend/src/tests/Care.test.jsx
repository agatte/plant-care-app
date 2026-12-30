import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AddPlant from '../pages/AddPlant';
import EditPlant from '../pages/EditPlant';
import Dashboard from '../pages/Dashboard';
import PlantDetail from '../pages/PlantDetail';
import FindPlant from '../pages/FindPlant';
import PlantCard from '../components/PlantCard';
import SoilMoisture from '../components/SoilMoisture';
import WeatherWidget from '../components/WeatherWidget';
import lightMeterService, { lightPeriod } from '../utils/lightMeterService';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { daysUntil, gardenDay } from '../utils/plantHelpers';

vi.mock('../utils/api', () => ({ default: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../context/ThemeContext', () => ({ useTheme: () => ({}) }));
vi.mock('../utils/notificationService', () => ({ default: { isEnabled: () => false } }));
vi.mock('../components/DashboardHeader', () => ({ default: () => null }));

const button = name => screen.getByRole('button', { name });
const change = (input, value) => fireEvent.change(input, { target: { value } });
const sample = {
  id: 'a', name: 'Sample vine', type: 'Monstera', location: 'Living room', potSize: 'Medium (6-8 inches)',
  lightLevel: 'Bright indirect light', nextWateringDate: new Date().toISOString(), wateringFrequency: 7,
  baseWateringFrequency: 7, healthChecks: [], wateringLogs: [], moistureReadings: [],
  healthAnalysisAvailable: false,
  carePlan: { season: 'spring', seasonalDays: 7, potFactor: 1, lightFactor: 1, soilApplicable: true, tip: 'Check a second spot.' },
};
const mountDetail = async () => {
  render(
    <MemoryRouter initialEntries={['/plants/a']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes><Route path="/plants/:id" element={<PlantDetail />} /></Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('heading', { name: sample.name });
};
const mount = content => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{content}</MemoryRouter>);

beforeEach(() => {
  vi.resetAllMocks();
  api.get.mockResolvedValue({ data: sample });
  useAuth.mockReturnValue({ user: { emailVerified: true } });
});
afterEach(cleanup);

describe('Watering on a phone', () => {
  it.each(['card', 'detail'])('uses a full row in the %s and retries an unchanged garden date', async source => {
    const refresh = vi.fn();
    if (source === 'card') mount(<PlantCard plant={sample} onUpdate={refresh} />);
    else await mountDetail();
    fireEvent.click(button(source === 'card' ? 'Set custom watering date' : 'Log a watering'));
    const input = screen.getByLabelText('When did you water?');
    expect(input).toHaveAttribute('type', 'date');
    expect(input).toHaveAttribute('max', gardenDay());
    expect(input).toHaveClass('garden-date');
    expect(input.parentElement).toBe(input.form);
    expect(input.form).toHaveClass('min-w-0', 'w-full');
    expect(button('Save').parentElement).toHaveClass('grid-cols-2');
    expect(button('Save')).toBeDisabled();
    api.post.mockRejectedValueOnce({ response: { data: { error: 'Try this date again' } } }).mockResolvedValueOnce({});
    change(input, '2025-03-09');
    fireEvent.click(button('Save'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Try this date again');
    expect(input).toHaveValue('2025-03-09');
    fireEvent.click(button('Save'));
    await waitFor(() => expect(input).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Watering saved for Mar 9, 2025.');
    expect(api.post).toHaveBeenCalledTimes(2);
    expect(api.post).toHaveBeenLastCalledWith('/plants/a/water', { wateredAt: '2025-03-09' });
    if (source === 'card') expect(refresh).toHaveBeenCalledOnce();
    else expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('reveals imported history and identifies an existing date on a repeat entry', async () => {
    const wateringLogs = [7,6,5,4,3,2].map(day => ({ id: String(day), wateredAt: `2025-09-0${day}T12:00:00Z` }));
    api.get.mockResolvedValue({ data: { ...sample, wateringLogs } });
    api.post.mockResolvedValue({ data: { alreadyLogged: true } });
    await mountDetail();
    expect(screen.queryByText('Sep 2, 2025')).toBeNull();
    fireEvent.click(button('Show all 6 waterings'));
    expect(screen.getByText('Sep 2, 2025')).toBeVisible();
    fireEvent.click(button('Log a watering'));
    change(screen.getByLabelText('When did you water?'), '2025-09-02');
    fireEvent.click(button('Save'));
    expect(await screen.findByRole('status')).toHaveTextContent('Watering already logged for Sep 2, 2025.');
    expect(screen.getAllByText('Sep 2, 2025')).toHaveLength(1);
  });

  it('uses the same Eastern day through midnight and both clock changes', () => {
    expect(gardenDay('2026-01-01T04:50:00Z')).toBe('2025-12-31');
    expect(daysUntil('2026-03-09T04:01:00Z', '2026-03-08T05:01:00Z')).toBe(1);
    expect(daysUntil('2026-11-02T05:01:00Z', '2026-11-01T04:01:00Z')).toBe(1);
    expect(daysUntil(null)).toBeNull();
  });
});

describe('Growing conditions', () => {
  it('submits a fractional timer and a known mix from the photo step', async () => {
    api.post.mockResolvedValue({});
    mount(<AddPlant />);
    change(screen.getByPlaceholderText(/Charlie/), 'Sample starter');
    fireEvent.click(button(/Pothos/));
    fireEvent.click(button('Continue'));
    fireEvent.click(button(/Medium \(6-8 inches\)/));
    fireEvent.click(button(/Living room/));
    fireEvent.click(button('Continue'));
    fireEvent.click(button(/Bright indirect light/));
    change(screen.getByLabelText('Light source'), 'mixed');
    const timer = screen.getByLabelText('Grow light hours per day');
    change(timer, '25');
    expect(button('Continue')).toBeDisabled();
    change(timer, '9.5');
    change(screen.getByLabelText('Potting mix'), 'retentive');
    fireEvent.click(button('Continue'));
    expect(screen.getByText('Window + grow light · 9.5 h/day')).toBeVisible();
    fireEvent.click(button('Add Plant'));
    await waitFor(() => expect(api.post).toHaveBeenCalledOnce());
    expect(Object.fromEntries(api.post.mock.calls[0][1])).toMatchObject({
      growLightHours: '9.5', soilMix: 'retentive', lightSource: 'mixed',
    });
  });

  it.each(['Tillandsia spp.', 'Air Plant'])('recognizes %s and retains the original name', async type => {
    api.get.mockResolvedValue({ data: { ...sample, type } });
    api.put.mockResolvedValue({});
    render(<MemoryRouter initialEntries={['/plants/a/edit']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/plants/:id/edit" element={<EditPlant />} />
        <Route path="*" element={<p>Saved</p>} />
      </Routes>
    </MemoryRouter>);
    expect(await screen.findByRole('button', { name: /Tillandsia/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByLabelText('Potting mix')).toBeNull();
    fireEvent.click(button('Save Changes'));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/plants/a', expect.objectContaining({ type, soilMix: null })));
  });

  it('reviews overlaps before importing only the selected notes', async () => {
    const note = { day: '2025-03-01', kind: 'Observation', text: 'New bud' };
    const fresh = { ...note, day: '2025-03-02', text: 'Larger bud' };
    api.get.mockResolvedValue({ data: { ...sample, wateringLogs: [{ wateredAt: '2025-03-02T01:00:00Z' }] } });
    api.post.mockResolvedValue({ data: { added: 1, skipped: 0 } });
    await mountDetail();
    fireEvent.click(screen.getByText('Care journal'));
    const text = async () => JSON.stringify({ version: 1, plant: 'Vine', entries: [note, fresh, fresh] });
    fireEvent.change(screen.getByLabelText('Import notes'), { target: { files: [{ text }] } });
    expect(await screen.findByText(/Existing · Watered/)).toBeInTheDocument();
    expect(screen.getByText(/Duplicate/)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(/These notes belong/));
    fireEvent.click(button('Import 1'));
    expect(await screen.findByText(/1 saved/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/plants/a/journal', { entries: [fresh] });
  });

  it('adds and edits journal notes and offers a private summary with sharing off', async () => {
    const note = { day: gardenDay(), kind: 'Observation', text: 'New leaf' };
    api.post.mockResolvedValue({ data: { added: 1, skipped: 0 } });
    await mountDetail();
    fireEvent.click(screen.getByText('Care journal'));
    fireEvent.click(button('Add note'));
    change(screen.getByLabelText('Journal note'), note.text);
    api.get.mockResolvedValue({ data: { ...sample, healthAnalysisAvailable: true, journalEntries: [{ ...note, id: 'n' }] } });
    fireEvent.click(button('Save note'));
    expect(await screen.findByText('New leaf', { selector: 'p' })).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/plants/a/journal', { entries: [note] });
    expect(screen.getByLabelText(/Include plant notes/)).not.toBeChecked();
    fireEvent.click(button('Review summary'));
    expect(screen.getByLabelText('Plant summary').value).toContain(note.text);
    fireEvent.click(button('Close summary'));
    fireEvent.click(button('Edit note'));
    change(screen.getByLabelText('Journal note'), 'Second leaf');
    fireEvent.click(button('Save note'));
    expect(await screen.findByText('Note updated.')).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledWith('/plants/a/journal/n', { ...note, text: 'Second leaf' });
  });

  it('shows the saved lamp schedule and clears obsolete timer and mix settings on edit', async () => {
    api.get.mockResolvedValue({ data: { ...sample, lightSource: 'mixed', growLightHours: 10, soilMix: 'fast' } });
    api.put.mockResolvedValue({});
    render(<MemoryRouter initialEntries={['/plants/a/edit']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/plants/:id/edit" element={<EditPlant />} />
        <Route path="*" element={<p>Saved</p>} />
      </Routes>
    </MemoryRouter>);
    expect(await screen.findByLabelText('Grow light hours per day')).toHaveValue(10);
    change(screen.getByLabelText('Light source'), 'window');
    expect(screen.queryByLabelText('Grow light hours per day')).toBeNull();
    change(screen.getByLabelText('Potting mix'), '');
    fireEvent.click(button('Save Changes'));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/plants/a', expect.objectContaining({
      lightSource: 'window', growLightHours: null, soilMix: null,
    })));
  });

  it('shows how daylight and indoor air can shift a date in opposite directions', async () => {
    api.get.mockResolvedValue({ data: {
      ...sample, lightSource: 'window', soilMix: 'fast', carePlan: {
        ...sample.carePlan, skyDays: 1, daylightCloudPercent: 89,
        mixDays: -1, climateDays: -1, climate: 'room', humidity: 18,
      },
    } });
    await mountDetail();
    expect(screen.getByText(/Window light · Fast-draining mix/)).toBeVisible();
    fireEvent.click(screen.getByText('Why this date?'));
    expect(screen.getByText(/89% average cloud/)).toHaveTextContent('1 day later');
    expect(screen.getByText(/Room reading/)).toHaveTextContent('1 day earlier');
  });

  it('explains the lamp buffer while a deeper damp check keeps priority', async () => {
    api.get.mockResolvedValue({ data: {
      ...sample, lightSource: 'mixed', growLightHours: 10, carePlan: {
        ...sample.carePlan, daylightCloudPercent: 93, lampSupported: true, lampDays: -1,
        signal: 'damp', signalDepth: 2, signalAt: new Date().toISOString(),
      },
    } });
    await mountDetail();
    expect(screen.getByText('Hold off on watering')).toBeVisible();
    fireEvent.click(screen.getByText('Why this date?'));
    expect(screen.getByText(/93% average cloud/)).toHaveTextContent('lamp schedule');
    expect(screen.getByText(/The lamp shortens/)).toBeVisible();
  });

  it('distinguishes present cloud cover, daylight length and a zero-cloud forecast', async () => {
    useAuth.mockReturnValue({ user: { location: 'Example' } });
    api.get.mockResolvedValue({ data: { city: 'Example', temperature: 30, observedAt: new Date().toISOString(),
      cloudPercent: 99, daylightMinutes: 573, daylightCloudPercent: 0 } });
    render(<WeatherWidget />);
    expect(await screen.findByText(/99% clouds now/)).toBeVisible();
    expect(screen.getByText('9h 33m of daylight today')).toBeVisible();
    expect(screen.getByText(/^0% average cloud cover during daylight/)).toBeVisible();
  });
});

describe('Plant finder', () => {
  it.each([true, false])('distinguishes OpenAI explanations from catalog tips when signed in is %s', async signedIn => {
    useAuth.mockReturnValue({ user: signedIn ? { emailVerified: true } : null });
    api.post.mockResolvedValueOnce({ data: { recommendations: [{
      name: 'Sample vine', goals: ['stress_relief'], careHighlights: ['Check soil'],
      aiBlurb: signedIn ? 'A good match for your desk.' : null, catalogTip: 'Check soil',
    }] } });
    mount(<FindPlant />);
    for (const label of ['Beginner', 'None', 'Minimal', 'Medium light', 'Desk / Shelf']) {
      fireEvent.click(screen.getByText(label));
      fireEvent.click(button('Continue'));
    }
    fireEvent.click(screen.getByText('Stress relief'));
    expect(Boolean(screen.queryByText(/send your answers and top matches to OpenAI/))).toBe(signedIn);
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(button('Find My Plants'));
    expect(await screen.findByText(signedIn ? 'OpenAI · Why it may fit' : 'Catalog care tip')).toBeVisible();
    expect(api.post).toHaveBeenCalledOnce();
  });
});

describe('Plant details', () => {
  it('discloses OpenAI before a health photo is chosen and sends nothing on page load', async () => {
    api.get.mockResolvedValueOnce({ data: { ...sample, healthAnalysisAvailable: true } });
    await mountDetail();
    expect(screen.getByText(/OpenAI analyzes your photo/)).toBeVisible();
    expect(button('Analyze Health')).toBeEnabled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('opens the first photo picker, displays a failed upload and retries the very same file', async () => {
    await mountDetail();
    const input = screen.getByLabelText('Plant photo');
    const open = vi.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.click(button('Add Photo'));
    expect(open).toHaveBeenCalledOnce();
    expect(screen.getByText(/Photo analysis is unavailable/)).toBeVisible();
    expect(screen.queryByText('Analyze Health')).toBeNull();
    const file = new File(['synthetic'], 'leaf.png', { type: 'image/png' });
    api.put.mockRejectedValueOnce({ response: { data: { error: 'Photo service unavailable' } } }).mockResolvedValueOnce({});
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Photo service unavailable');
    expect(input.value).toBe('');
    expect(button('Add Photo')).toBeEnabled();
    api.get.mockResolvedValueOnce({ data: { ...sample, imageUrl: '/example.jpg' } });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByRole('button', { name: 'Change Photo' })).toBeVisible();
    expect(screen.getByAltText(sample.name)).toHaveAttribute('src', '/example.jpg');
    expect(api.put).toHaveBeenCalledTimes(2);
    const [url, data] = api.put.mock.calls[1];
    expect(url).toBe('/plants/a/photo');
    expect(data.get('image').name).toBe(file.name);
    expect(api.post).not.toHaveBeenCalled();
  });

  it('shows actual saved light on devices without a camera and preserves a zero reading', async () => {
    api.get.mockResolvedValue({ data: { ...sample, measuredLightData: {
      analysis: { average: { averageLux: 0 }, timeOfDay: { evening: { lux: 0 } } },
    } } });
    await mountDetail();
    expect(screen.getByText('Evening')).toBeVisible();
    expect(screen.getByText('0 lux')).toBeVisible();
    expect(screen.queryByText('Remeasure Light')).toBeNull();
  });

  it('requires confirmation for light changes and lets the grower retry a failed save', async () => {
    const timestamp = '2026-08-01T13:30:00Z';
    vi.spyOn(lightMeterService, 'isCameraSupported').mockReturnValue(true);
    vi.spyOn(lightMeterService, 'measureLight').mockResolvedValue({ timeOfDay: 'morning', lightLevel: 160, timestamp, luxEstimate: 3600 });
    api.put.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({});
    await mountDetail();
    fireEvent.click(button('Measure Light'));
    fireEvent.click(button('Measure now'));
    await screen.findByText('Save estimate');
    expect(api.put).not.toHaveBeenCalled();
    fireEvent.click(button('Save estimate'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not confirm');
    expect(api.get).toHaveBeenCalledTimes(1);
    const [path, data] = api.put.mock.calls[0];
    expect(path).toBe('/plants/a');
    expect(data.lightLevel).toBe('Bright light with some direct sun');
    api.get.mockResolvedValueOnce({ data: { ...sample, ...data } });
    fireEvent.click(button('Save estimate'));
    await screen.findByText('Remeasure Light');
    expect(screen.getByText('3600 lux')).toBeVisible();
    expect(api.put).toHaveBeenCalledTimes(2);
  });

  it('uses the same guide as the calculator for a botanical name', async () => {
    api.get.mockResolvedValue({ data: { ...sample, type: 'Pachira aquatica',
      carePlan: { ...sample.carePlan, guideKey: 'money tree' } } });
    await mountDetail();
    fireEvent.click(button('Common Issues'));
    expect(screen.getByText(/Drooping can occur in dry or wet soil/)).toBeVisible();
    fireEvent.click(button('Light'));
    expect(screen.getByText(/how close the lamp is/)).toBeVisible();
  });

  it('explains an unknown last watering and a damp reading independently', async () => {
    const observedAt = new Date().toISOString();
    api.get.mockResolvedValue({ data: { ...sample, carePlan: { ...sample.carePlan, signal: 'damp', signalDepth: 3, signalAt: observedAt },
      moistureReadings: [{ method: 'touch', observedAt, condition: 'damp', depthInches: 3 }] } });
    await mountDetail();
    expect(screen.getByText('Last watered').parentElement).toHaveTextContent('Unknown');
    expect(screen.getByText('Hold off on watering')).toBeVisible();
    expect(screen.getByText(/damp soil at 3 inches/)).toHaveTextContent('Check a second spot.');
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe('Soil readings', () => {
  it('preserves the draft on failure, including surface depth, 0% and device time', async () => {
    const refresh = vi.fn();
    render(<SoilMoisture plant={sample} onUpdate={refresh} />);
    fireEvent.click(button('Log reading'));
    expect(button('Save reading')).toBeDisabled();
    fireEvent.click(screen.getByLabelText('% sensor'));
    change(screen.getByLabelText(/Sensor reading/), '0');
    change(screen.getByLabelText(/Depth in inches/), '0');
    change(screen.getByLabelText(/Checked at/), '2025-06-01T09:02');
    fireEvent.click(screen.getByText(/Add room conditions/));
    change(screen.getByLabelText('Room °F'), '73.5');
    change(screen.getByLabelText('Humidity %'), '45');
    change(screen.getByLabelText(/Note \(optional\)/), '  near rim  ');
    api.post.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({});
    fireEvent.click(button('Save reading'));
    expect(await screen.findByRole('alert')).toHaveTextContent('not saved');
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Sensor reading/)).toHaveValue(0);
    fireEvent.click(button('Save reading'));
    expect(await screen.findByRole('status')).toHaveTextContent('Watering history unchanged');
    expect(refresh).toHaveBeenCalledOnce();
    expect(api.post).toHaveBeenCalledTimes(2);
    for (const call of api.post.mock.calls) expect(call).toEqual(['/plants/a/moisture', {
      method: 'sensor', value: 0, depthInches: 0, temperatureF: 73.5, humidityPercent: 45,
      note: 'near rim', observedAt: new Date('2025-06-01T09:02').toISOString(),
    }]);
  });

  it('flags comparable damp observations without inferring continuous wetness or a disease', async () => {
    const now = new Date().toISOString();
    const at = days => new Date(Date.now() - days * 86400000).toISOString();
    const item = { method: 'touch', condition: 'damp', depthInches: 3 };
    api.get.mockResolvedValue({ data: {
      ...sample, carePlan: { ...sample.carePlan, signal: 'damp', signalDepth: 3, signalAt: now, dryAbove: true },
      moistureReadings: [{ ...item, id: '1', observedAt: now }, { ...item, id: '2', observedAt: at(4) }],
    } });
    await mountDetail();
    expect(screen.getByText(/checks several days apart/)).toHaveTextContent('check drainage');
    expect(screen.getByText(/shallower dry spot/)).toHaveTextContent('Recheck at the same depth');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('keeps a touch check separate from water and a numeric reading', async () => {
    const refresh = vi.fn();
    render(<SoilMoisture plant={sample} onUpdate={refresh} />);
    fireEvent.click(button('Log reading'));
    fireEvent.click(button('Wet'));
    fireEvent.click(button('Save reading'));
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/plants/a/moisture', { method: 'touch', condition: 'wet' });
  });

  it('compares the previous reading at the same depth on the same scale only', () => {
    const row = { method: 'meter', unit: '1-10', depthInches: 2, observedAt: '2026-04-18T13:00:00Z' };
    const moistureReadings = [
      { ...row, id: 'a', value: 2 },
      { ...row, id: 'b', method: 'sensor', unit: '%', value: 26 },
      { ...row, id: 'c', depthInches: 5, value: 6 },
      { ...row, id: 'd', value: 4 },
    ];
    render(<SoilMoisture plant={{ ...sample, moistureReadings }} />);
    const previous = screen.getByText(/Previous on this scale/);
    expect(previous).toHaveTextContent('4/10');
    expect(previous).not.toHaveTextContent(/6\/10|26%/);
  });
});

describe('Dashboard reality checks', () => {
  it('shows a failed request instead of an empty garden and counts checks separately from health', async () => {
    api.get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ data: [
      sample,
      { ...sample, id: 'b', name: 'Two', healthChecks: [{ status: 'Healthy' }, { status: 'Critical' }] },
      { ...sample, id: 'c', name: 'Three', healthChecks: [{ status: 'Needs Attention' }], nextWateringDate: '2099-01-01T12:00:00Z' },
    ] });
    mount(<Dashboard />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your garden');
    expect(screen.queryByText('Garden overview')).toBeNull();
    fireEvent.click(button('Retry'));
    const overview = within((await screen.findByText('Garden overview')).closest('section'));
    expect(overview.getByText('Checks due').parentElement).toHaveTextContent('2');
    for (const label of ['Healthy', 'Attention', 'Unchecked']) {
      expect(overview.getByText(label).querySelector('strong')).toHaveTextContent('1');
    }
  });

  it('refreshes weather and checks when the phone returns across an Eastern midnight', async () => {
    const time = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-03-01T04:58:00Z'));
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    useAuth.mockReturnValue({ user: { location: 'Portland, OR' } });
    let temperature = 50;
    api.get.mockImplementation(async path => ({ data: path === '/plants' ? [sample] : {
      temperature, observedAt: new Date(Date.now()).toISOString(), city: 'Portland',
    } }));
    mount(<Dashboard />);
    await screen.findByText('50°F');
    const changeVisibility = state => {
      visibility.mockReturnValue(state);
      fireEvent(document, new Event('visibilitychange'));
    };
    changeVisibility('hidden');
    changeVisibility('visible');
    expect(api.get).toHaveBeenCalledTimes(2);
    temperature = 37;
    time.mockReturnValue(Date.parse('2026-03-01T05:01:00Z'));
    changeVisibility('hidden');
    expect(api.get).toHaveBeenCalledTimes(2);
    changeVisibility('visible');
    expect(await screen.findByText('37°F')).toBeVisible();
    expect(api.get.mock.calls.filter(([path]) => path === '/plants')).toHaveLength(2);
    expect(api.get.mock.calls.filter(([path]) => path === '/weather')).toHaveLength(2);
  });

  it('saves a garden city and requests new dates', async () => {
    const updateUser = vi.fn(), refresh = vi.fn();
    useAuth.mockReturnValue({ user: {}, updateUser });
    api.put.mockResolvedValue({ data: { user: { location: 'Portland, OR' } } });
    render(<WeatherWidget onRefresh={refresh} />);
    fireEvent.click(button('Set garden city'));
    change(screen.getByLabelText('Garden city'), ' Portland, OR ');
    fireEvent.click(button('Save'));
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(api.put).toHaveBeenCalledWith('/auth/profile', { location: 'Portland, OR' });
    expect(updateUser).toHaveBeenCalledWith({ location: 'Portland, OR' });
  });

  it('shows real zero values and removes old weather after a failed refresh', async () => {
    const refresh = vi.fn();
    useAuth.mockReturnValue({ user: { location: 'Portland, OR' } });
    api.get.mockResolvedValueOnce({ data: { city: 'Portland', temperature: 0, humidity: 0, observedAt: new Date().toISOString() } })
      .mockRejectedValueOnce(new Error());
    render(<WeatherWidget onRefresh={refresh} />);
    expect(await screen.findByText('0°F')).toBeVisible();
    expect(screen.getByText('0% humidity')).toBeVisible();
    fireEvent.click(button('Refresh weather and check dates'));
    expect(await screen.findByText(/No current weather/)).toBeVisible();
    expect(screen.queryByText('0°F')).toBeNull();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('accepts the entire intermediate light band and fails honestly on a camera error', () => {
    for (const value of [150, 175, 199]) expect(lightMeterService.getLightRecommendation(value).level).toBe('Bright light with some direct sun');
    expect(() => lightMeterService.analyzeCanvasBrightness({ getImageData() { throw Error('No pixels'); } }, 1, 1)).toThrow();
    expect(lightMeterService.analyzeCanvasBrightness({ getImageData: () => ({ data: [0,0,0,255] }) }, 1, 1)).toBe(0);
  });

  it('respects an early winter sunset and avoids averaging a dark frame into daytime', () => {
    const day = { sunriseAt: '2026-12-20T13:00:00Z', sunsetAt: '2026-12-20T22:15:00Z' };
    const dark = '2026-12-20T23:00:00Z';
    expect(lightPeriod(dark, day)).toBe('night');
    expect(lightPeriod('2026-12-20T12:59:59Z', day)).toBe('night');
    expect(lightPeriod('2026-12-20T13:00:00Z', day)).toBe('morning');
    expect(lightPeriod('2026-12-20T22:14:59Z', day)).toBe('evening');
    expect(lightPeriod('2026-12-21T17:15:00Z', day)).toBe('midday');
    const sunny = lightMeterService.summarize({ timestamp: '2026-12-20T18:00:00Z', timeOfDay: 'midday', lightLevel: 120 });
    const lamp = lightMeterService.summarize({ timestamp: dark, timeOfDay: 'night', lightLevel: 10 }, sunny, day);
    expect(lamp.analysis.average.averageBrightness).toBe(10);
    expect(lamp.analysis.average.measurementCount).toBe(1);
  });

  it.each(['window', 'mixed'])('checks the lamp before a night estimate for %s light', async lightSource => {
    api.get.mockResolvedValue({ data: { ...sample, lightSource } });
    vi.spyOn(lightMeterService, 'isCameraSupported').mockReturnValue(true);
    vi.spyOn(lightMeterService, 'measureLight').mockResolvedValue({
      timeOfDay: 'night', lightLevel: 100, timestamp: '2026-12-20T23:00:00Z', luxEstimate: 750,
    });
    await mountDetail();
    fireEvent.click(button('Measure Light'));
    fireEvent.click(button('Measure now'));
    if (lightSource === 'window') {
      expect(await screen.findByRole('alert')).toHaveTextContent('Try during daylight');
      expect(screen.queryByText('Save estimate')).toBeNull();
    } else {
      expect(await screen.findByRole('button', { name: 'Save estimate' })).toBeDisabled();
      fireEvent.click(screen.getByLabelText(/grow light is on/));
      expect(button('Save estimate')).toBeEnabled();
    }
    expect(api.put).not.toHaveBeenCalled();
  });

  it('counts retakes once per period and keeps measurements local to the plant and day', () => {
    const take = (timestamp, lightLevel, previous) => lightMeterService.summarize({
      timestamp, lightLevel, timeOfDay: lightPeriod(timestamp), luxEstimate: lightMeterService.convertBrightnessToLux(lightLevel),
    }, previous);
    const first = take('2026-05-03T13:00:00Z', 70);
    const retaken = take('2026-05-03T13:01:00Z', 150, first);
    expect(retaken.analysis.average.measurementCount).toBe(1);
    expect(retaken.analysis.timeOfDay.morning.lux).toBe(2000);
    expect(retaken.lightLevel).toBe('Bright light with some direct sun');
    const second = take('2026-05-03T17:10:00Z', 160, retaken);
    expect(second.analysis.average.measurementCount).toBe(2);
    expect(second.analysis.average.averageBrightness).toBe(155);
    expect(take('2026-05-03T21:30:00Z', 20).analysis.average.measurementCount).toBe(1);
    expect(take('2026-05-04T19:10:00Z', 85, second).analysis.average.measurementCount).toBe(1);
  });
});
