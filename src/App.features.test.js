import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test('switching to Open Library triggers Open Library fetch and shows results', async () => {
  const fakeOL = { docs: [{ key: '/works/OL1W', title: 'OL Book', author_name: ['OL Author'], cover_i: 123 }] , numFound:1 };
  // When we change API and search, ensure the fetch resolves with Open Library data
  fetch.mockResolvedValueOnce({ ok: true, json: async () => fakeOL });

  render(<App />);

  const input = screen.getByPlaceholderText(/enter book title/i);
  const openLibRadio = screen.getByLabelText(/Open Library/i);
  await userEvent.click(openLibRadio);
  await userEvent.type(input, 'OL Test');
  const btn = screen.getByRole('button', { name: /search/i });
  await userEvent.click(btn);

  await waitFor(() => expect(screen.getAllByText('OL Book').length).toBeGreaterThanOrEqual(1));
  expect(screen.getByText('OL Author')).toBeInTheDocument();
});

test('clicking a result opens modal with details', async () => {
  const fakeResponse = {
    items: [
      {
        id: '1',
        volumeInfo: {
          title: 'Test Book',
          authors: ['Jane Doe'],
          publisher: 'Pub House',
          publishedDate: '2020',
          description: 'A story',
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
  userEvent.click(button);

  await waitFor(() => expect(screen.getAllByText('Test Book').length).toBeGreaterThanOrEqual(1));

  // click the visible front title (book-title)
  const frontTitle = document.querySelector('.book-title');
  userEvent.click(frontTitle);

  await waitFor(() => expect(screen.getByText(/Publisher:/i)).toBeInTheDocument());
  const pubs = screen.getAllByText('Pub House');
  expect(pubs.length).toBeGreaterThanOrEqual(1);
  const years = screen.getAllByText('2020');
  expect(years.length).toBeGreaterThanOrEqual(1);
});