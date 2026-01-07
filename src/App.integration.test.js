import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test('searches and displays results', async () => {
  const fakeResponse = {
    items: [
      {
        id: '1',
        volumeInfo: {
          title: 'Test Book',
          authors: ['Jane Doe'],
          imageLinks: { thumbnail: 'https://example.com/cover.jpg' },
        },
      },
    ],
  };

  fetch.mockResolvedValueOnce({
    ok: true,
    json: async () => fakeResponse,
  });

  render(<App />);
  const input = screen.getByPlaceholderText(/enter book title/i);
  const button = screen.getByRole('button', { name: /search/i });

  await userEvent.type(input, 'Test');
  userEvent.click(button);

  await waitFor(() => expect(screen.getAllByText('Test Book').length).toBeGreaterThanOrEqual(1));
  expect(screen.getByText('Jane Doe')).toBeInTheDocument();
});