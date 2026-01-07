import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [api, setApi] = useState('google'); // 'google' or 'openlibrary'
  const [mode, setMode] = useState('pagination'); // 'pagination' or 'infinite'
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [totalResults, setTotalResults] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);

  const loadingRef = useRef(false);
  const containerRef = useRef(null);

  // Theme (dark / light) persisted
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('bf_theme') || 'dark';
    } catch (e) {
      return 'dark';
    }
  });

  useEffect(() => {
    try { localStorage.setItem('bf_theme', theme); } catch (e) {}
  }, [theme]);

  useEffect(() => {
    if (mode === 'infinite') {
      const onScroll = () => {
        if (loadingRef.current) return;
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
          // near bottom
          if (totalResults === null || results.length < totalResults) {
            loadMore();
          }
        }
      };

      window.addEventListener('scroll', onScroll);
      return () => window.removeEventListener('scroll', onScroll);
    }
  }, [mode, results, totalResults]);

  function normalizeGoogle(items = []) {
    return items.map((item) => {
      const v = item.volumeInfo || {};
      return {
        id: item.id,
        title: v.title || 'No title',
        authors: v.authors || [],
        thumbnail: v.imageLinks?.thumbnail?.replace('http://', 'https://') || null,
        description: v.description || null,
        publisher: v.publisher || null,
        publishedDate: v.publishedDate || null,
        infoLink: v.previewLink || v.infoLink || null,
      };
    });
  }

  function normalizeOpenLibrary(docs = []) {
    return docs.map((doc) => {
      const id = doc.key || doc.cover_edition_key || (doc.edition_key && doc.edition_key[0]) || doc.title;
      const cover = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null;
      return {
        id,
        title: doc.title || 'No title',
        authors: doc.author_name || [],
        thumbnail: cover,
        description: doc.first_sentence ? (typeof doc.first_sentence === 'string' ? doc.first_sentence : doc.first_sentence.join(' ')) : null,
        publisher: doc.publisher ? (Array.isArray(doc.publisher) ? doc.publisher[0] : doc.publisher) : null,
        publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : null,
        infoLink: `https://openlibrary.org${doc.key}`,
      };
    });
  }

  async function fetchBooks(q, p = 1, append = false) {
    if (!q.trim()) return;

    setLoading(true);
    loadingRef.current = true;
    setError(null);

    try {
      let url = '';
      if (api === 'google') {
        const startIndex = (p - 1) * pageSize;
        url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=${pageSize}&startIndex=${startIndex}`;
      } else {
        url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&page=${p}&limit=${pageSize}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error('Network response was not ok');
      const data = await res.json();

      let books = [];
      let total = null;
      if (api === 'google') {
        const items = data.items || [];
        books = normalizeGoogle(items);
        total = typeof data.totalItems === 'number' ? data.totalItems : null;
      } else {
        const docs = data.docs || [];
        books = normalizeOpenLibrary(docs);
        total = typeof data.numFound === 'number' ? data.numFound : null;
      }

      setTotalResults(total);
      setResults((prev) => (append ? [...prev, ...books] : books));
    } catch (err) {
      setError(err.message || 'Fetch error');
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }

  async function handleSearch(e) {
    e && e.preventDefault();
    if (!query.trim()) return;

    setPage(1);
    setResults([]);
    setTotalResults(null);
    await fetchBooks(query, 1, false);

    if (mode === 'infinite') {
      // nothing else — scroll handler will load more
    }
  }

  async function loadMore() {
    const next = page + 1;
    setPage(next);
    await fetchBooks(query, next, true);
  }

  function handlePrev() {
    if (page <= 1) return;
    const prev = page - 1;
    setPage(prev);
    fetchBooks(query, prev, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNext() {
    const next = page + 1;
    setPage(next);
    fetchBooks(query, next, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  useEffect(() => {
    // If API or mode is changed mid-search, re-run the search to refresh results
    if (!query.trim()) return;
    setPage(1);
    fetchBooks(query, 1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedBook(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function snippet(text, n = 140) {
    if (!text) return null;
    return text.length > n ? text.slice(0, n).trim() + '…' : text;
  }

  return (
    <div className="App book-finder" ref={containerRef} data-api={api} data-theme={theme}>
      <header className="App-header">
        <div className="hero">
        <div className="brand">
          <div className="brand-icon" aria-hidden>
            <span className="sq sq1" />
            <span className="sq sq2" />
            <span className="sq sq3" />
          </div>
          <h1>Book Finder</h1>
        </div>

        <p className="subtitle">Search for books by title or author ({api === 'google' ? 'Google Books' : 'Open Library'}).</p>

        <div className="search-card">
          <form className="search-form" onSubmit={handleSearch}>
            <label htmlFor="query" className="visually-hidden">Search books</label>
            <input
              id="query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter book title or author"
              aria-label="Search books"
              className="search-input"
            />
            <button type="submit" className="search-button" disabled={loading}>
              Search
            </button>
          </form>

          <div className="selectors">
            <label className="radio-label">
              <input type="radio" name="api" value="google" checked={api === 'google'} onChange={() => setApi('google')} />
              <span className="radio-text">Google</span>
            </label>
            <label className="radio-label">
              <input type="radio" name="api" value="openlibrary" checked={api === 'openlibrary'} onChange={() => setApi('openlibrary')} />
              <span className="radio-text">Open Library</span>
            </label>

            <label className="mode">
              <select value={mode} onChange={(e) => setMode(e.target.value)} aria-label="Mode selector" className="mode-select">
                <option value="pagination">Pagination</option>
                <option value="infinite">Infinite scroll</option>
              </select>
            </label>

            <button
              className="theme-toggle"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              {theme === 'dark' ? '🌙' : '☀️'}
            </button>
          </div>
        </div>
      </div>

        {loading && <p className="info">Loading…</p>}
        {error && <p className="error">Error: {error}</p>}
        {!loading && !error && results.length === 0 && (
          <p className="info">No results yet — try a search above.</p>
        )}

        <div className="results">
          {results.map((book) => (
            <div
              key={String(book.id)}
              className="book-card"
              onClick={() => setSelectedBook(book)}
              role="button"
              tabIndex={0}
            >
              <div className="card-inner">
                <div className="card-front">
                  {book.thumbnail ? (
                    <img src={book.thumbnail} alt={`Cover of ${book.title}`} className="book-cover" />
                  ) : (
                    <div className="book-cover placeholder" aria-hidden />
                  )}

                  <div className="book-info">
                    <h3 className="book-title">{book.title}</h3>
                    <p className="book-authors">{book.authors.length ? book.authors.join(', ') : 'Unknown author'}</p>
                    {book.publisher && <p className="book-publisher">{book.publisher}</p>}
                    {book.publishedDate && <p className="book-date">{book.publishedDate}</p>}
                  </div>
                </div>

                <div className="card-back" aria-hidden>
                  <div className="back-content">
                    <h4 className="back-title">{book.title}</h4>
                    {book.description ? (
                      <p className="back-desc">{snippet(book.description, 160)}</p>
                    ) : (
                      <p className="back-desc">No description available.</p>
                    )}
                    <p className="back-meta">{book.publisher || 'Unknown publisher'} • {book.publishedDate || 'N/A'}</p>
                    {book.infoLink && (
                      <p className="back-link"><a href={book.infoLink} target="_blank" rel="noopener noreferrer">Open details</a></p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="paging">
          {mode === 'pagination' && results.length > 0 && (
            <div className="page-controls">
              <button onClick={handlePrev} disabled={page <= 1}>Prev</button>
              <span>Page {page}{totalResults ? ` of ${Math.max(1, Math.ceil(totalResults / pageSize))}` : ''}</span>
              <button onClick={handleNext} disabled={totalResults !== null && results.length >= totalResults}>Next</button>
            </div>
          )}

          {mode === 'infinite' && results.length > 0 && (
            <div className="load-more">
              <button onClick={loadMore} disabled={loading}>Load more</button>
            </div>
          )}
        </div>

        {selectedBook && (
          <div className="modal" onClick={() => setSelectedBook(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={() => setSelectedBook(null)}>✕</button>
              <div className="modal-body">
                {selectedBook.thumbnail ? (
                  <img src={selectedBook.thumbnail} alt={`Cover of ${selectedBook.title}`} className="modal-cover" />
                ) : (
                  <div className="modal-cover placeholder">No cover</div>
                )}
                <div className="modal-info">
                  <h2>{selectedBook.title}</h2>
                  <p className="book-authors">{selectedBook.authors.length ? selectedBook.authors.join(', ') : 'Unknown author'}</p>
                  {selectedBook.publisher && <p><strong>Publisher:</strong> {selectedBook.publisher}</p>}
                  {selectedBook.publishedDate && <p><strong>Published:</strong> {selectedBook.publishedDate}</p>}
                  {selectedBook.description && <p className="description">{selectedBook.description}</p>}
                  {selectedBook.infoLink && (
                    <p><a href={selectedBook.infoLink} target="_blank" rel="noopener noreferrer">Open preview / details</a></p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}

export default App;
