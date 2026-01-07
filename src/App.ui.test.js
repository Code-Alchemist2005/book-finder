import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn();
  Storage.prototype.setItem = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test('theme toggle sets localStorage and data-theme attribute', async () => {
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ items: [] }) });
  render(<App />);

  const toggle = screen.getByRole('button', { name: /toggle theme/i });
  expect(document.querySelector('.App')).toHaveAttribute('data-theme', 'dark');

  await userEvent.click(toggle);
  expect(Storage.prototype.setItem).toHaveBeenCalledWith('bf_theme', 'light');
  expect(document.querySelector('.App')).toHaveAttribute('data-theme', 'light');
});

test('selecting open library updates data-api', async () => {
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ items: [] }) });
  render(<App />);

  const openLibRadio = screen.getByLabelText(/Open Library/i);
  await userEvent.click(openLibRadio);
  expect(document.querySelector('.App')).toHaveAttribute('data-api', 'openlibrary');
});

test('back content includes description snippet', async () => {
  const fakeResponse = {
    items: [
      {
        id: '1',
        volumeInfo: {
          title: 'Test Book',
          authors: ['Jane Doe'],
          description: 'This is a long description that should be truncated in the back of the card to a short snippet for preview purposes.',
          imageLinks: { thumbnail: 'https://example.com/cover.jpg' },
        },
      },
    ],
    totalItems:1,
  };

  fetch.mockResolvedValueOnce({ ok: true, json: async () => fakeResponse });
  render(<App />);
  const input = screen.getByPlaceholderText(/enter book title/i);
  const button = screen.getByRole('button', { name: /search/i });

  await userEvent.type(input, 'Test');
  await userEvent.click(button);

  const desc = await screen.findByText(/This is a long description/i);
  expect(desc).toBeInTheDocument();
});