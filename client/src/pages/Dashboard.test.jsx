import { fireEvent, render, screen } from '@testing-library/react';
import axios from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import Dashboard from './Dashboard';

vi.mock('../utils/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const notes = [
  { _id: 'b', title: 'Seconde', content: 'Texte B', category: 'Travail', createdAt: '2026-01-02' },
  { _id: 'a', title: 'Première', content: 'Texte A', category: 'Idée', createdAt: '2026-01-01' },
];

const modifierPremiere = async () => {
  render(
    <AuthContext.Provider value={{ user: { username: 'awa', role: 'user' }, logout: vi.fn() }}>
      <Dashboard />
    </AuthContext.Provider>,
  );
  await screen.findByText('Première');
  fireEvent.click(screen.getAllByTitle('Modifier')[1]);
  fireEvent.change(screen.getByPlaceholderText(/titre/i), { target: { value: 'Relue' } });
  fireEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));
};

const titres = () => screen.getAllByRole('heading', { level: 3 }).slice(1).map((h) => h.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
  window.alert = vi.fn();
  axios.get.mockResolvedValue({ data: notes });
});

test('modifier une note la met à jour sur place, sans la supprimer', async () => {
  axios.put.mockResolvedValue({ data: { ...notes[1], title: 'Relue' } });
  await modifierPremiere();
  await screen.findByText('Relue');

  expect(axios.put).toHaveBeenCalledWith('/notes/a', { title: 'Relue', content: 'Texte A', category: 'Idée' });
  expect(axios.delete).not.toHaveBeenCalled();
  expect(axios.post).not.toHaveBeenCalled();
  expect(titres()).toEqual(['Seconde', 'Relue']);
});

test("si la modification échoue, la note et le texte saisi restent là", async () => {
  axios.put.mockRejectedValue(new Error('réseau coupé'));
  await modifierPremiere();
  await vi.waitFor(() => expect(window.alert).toHaveBeenCalled());

  expect(titres()).toEqual(['Seconde', 'Première']);
  expect(screen.getByPlaceholderText(/titre/i)).toHaveValue('Relue');
  expect(axios.delete).not.toHaveBeenCalled();
});
