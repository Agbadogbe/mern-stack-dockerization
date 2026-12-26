import { render, screen } from '@testing-library/react';
import App from './App';

const jeton = (role) => {
  const partie = (objet) => btoa(JSON.stringify(objet));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `${partie({ alg: 'HS256' })}.${partie({ user: { id: '1', role }, exp })}.signature`;
};

vi.mock('./utils/axios', () => ({
  default: { get: vi.fn(async () => ({ data: [] })), defaults: { headers: { common: {} } } },
}));

const ouvrir = (chemin) => {
  window.history.pushState({}, '', chemin);
  render(<App />);
};

beforeEach(() => localStorage.clear());

test('sans jeton, le tableau de bord renvoie à la connexion', async () => {
  ouvrir('/dashboard');
  expect(await screen.findByRole('button', { name: /se connecter/i })).toBeInTheDocument();
  expect(window.location.pathname).toBe('/login');
});

test("un compte ordinaire n'accède pas à la page d'administration", async () => {
  localStorage.setItem('token', jeton('user'));
  ouvrir('/admin');
  await vi.waitFor(() => expect(window.location.pathname).toBe('/dashboard'));
});
