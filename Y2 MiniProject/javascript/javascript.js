// Main App Object
const app = {
    books: [],

    init() {
        this.loadBooks();
        this.updateNavCount();
        this.bindEvents();
        if (document.getElementById('allBooksContainer')) {
            this.render();
        }
    },

    bindEvents() {
        // Add book form
        const bookForm = document.getElementById('bookForm');
        if (bookForm) {
            bookForm.addEventListener('submit', (e) => {
                e.preventDefault();
                if (this.validateForm()) {
                    const formData = new FormData(bookForm);
                    this.addBook({
                        title: formData.get('title'),
                        author: formData.get('author'),
                        genre: formData.get('genre'),
                        status: formData.get('status'),
                        favorite: formData.has('favorite') && formData.get('favorite') === 'on',
                        review: formData.get('review')
                    });
                    bookForm.reset();
                    this.showSuccess();
                }
            });
        }

        // Search books in collection
        const searchInput = document.getElementById('searchBooks');
        if (searchInput) {
            searchInput.addEventListener('input', () => this.render());
        }

        // Sort books
        const sortSelect = document.getElementById('sortBooks');
        if (sortSelect) {
            sortSelect.addEventListener('change', () => this.render());
        }

        // API search
        const apiBtn = document.getElementById('searchApiBtn');
        const apiInput = document.getElementById('apiSearch');
        if (apiBtn && apiInput) {
            apiBtn.addEventListener('click', () => {
                const query = apiInput.value.trim();
                if (query) this.searchAPI(query);
            });
            apiInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const query = apiInput.value.trim();
                    if (query) this.searchAPI(query);
                }
            });
        }
    },

    validateForm() {
        let valid = true;
        const title = document.getElementById('bookTitle');
        const author = document.getElementById('bookAuthor');
        const genre = document.getElementById('bookGenre');

        // Reset errors
        ['titleError', 'authorError', 'genreError'].forEach(id => document.getElementById(id).textContent = '');
        [title, author, genre].forEach(el => el.classList.remove('error-input'));

        if (!title.value.trim()) {
            document.getElementById('titleError').textContent = 'Title is required';
            title.classList.add('error-input');
            valid = false;
        }
        if (!author.value.trim()) {
            document.getElementById('authorError').textContent = 'Author is required';
            author.classList.add('error-input');
            valid = false;
        }
        if (!genre.value) {
            document.getElementById('genreError').textContent = 'Genre is required';
            genre.classList.add('error-input');
            valid = false;
        }
        return valid;
    },

    addBook(book) {
        book.id = Date.now();
        this.books.push(book);
        this.saveBooks();
        this.updateNavCount();
        this.render();
    },

    showSuccess() {
        const msg = document.getElementById('successMessage');
        if (msg) {
            msg.classList.add('show');
            setTimeout(() => msg.classList.remove('show'), 3000);
        }
    },

    saveBooks() {
        localStorage.setItem('books', JSON.stringify(this.books));
    },

    loadBooks() {
        const data = localStorage.getItem('books');
        if (data) this.books = JSON.parse(data);
    },

    updateNavCount() {
        const countEl = document.getElementById('navBookCount');
        if (countEl) countEl.textContent = this.books.length;
    },

    render() {
        const container = document.getElementById('allBooksContainer');
        if (!container) return;

        let filtered = this.books;

        // Filter
        const search = document.getElementById('searchBooks')?.value.toLowerCase();
        if (search) {
            filtered = filtered.filter(b =>
                b.title.toLowerCase().includes(search) ||
                b.author.toLowerCase().includes(search)
            );
        }

        // Sort
        const sort = document.getElementById('sortBooks')?.value;
        if (sort === 'title') {
            filtered.sort((a, b) => a.title.localeCompare(b.title));
        } else {
            filtered.sort((a, b) => b.id - a.id);
        }

        // Render
        container.innerHTML = '';
        filtered.forEach(book => {
            const card = document.createElement('div');
            card.className = 'book-card';
            card.innerHTML = `
                <h3>${book.title} ${book.favorite ? '⭐' : ''}</h3>
                <p><strong>Author:</strong> ${book.author}</p>
                <p><strong>Genre:</strong> ${book.genre}</p>
                <p><strong>Status:</strong> ${book.status}</p>
                ${book.review ? `<p><strong>Notes:</strong> ${book.review}</p>` : ''}
                <button onclick="app.removeBook(${book.id})" class="secondary">Remove</button>
            `;
            container.appendChild(card);
        });

        // Update stats
        const totalEl = document.getElementById('totalBooks');
        const favEl = document.getElementById('favoriteCount');
        if (totalEl) totalEl.textContent = this.books.length;
        if (favEl) favEl.textContent = this.books.filter(b => b.favorite).length;
    },

    removeBook(id) {
        this.books = this.books.filter(b => b.id !== id);
        this.saveBooks();
        this.updateNavCount();
        this.render();
    },

    async searchAPI(query) {
        const resultsDiv = document.getElementById('apiResults');
        resultsDiv.innerHTML = '<p>Searching...</p>';

        try {
            const response = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5`);
            const data = await response.json();

            if (data.docs && data.docs.length) {
                resultsDiv.innerHTML = data.docs.map(doc => {
                    const title = doc.title || 'Unknown';
                    const author = doc.author_name ? doc.author_name[0] : 'Unknown';
                    const year = doc.first_publish_year ? ` (${doc.first_publish_year})` : '';
                    return `<div class="api-result-item">
                        <p><strong>${title}</strong>${year}</p>
                        <p>by ${author}</p>
                        <button onclick="app.addBookFromAPI('${title.replace(/'/g,"\\'")}', '${author.replace(/'/g,"\\'")}')">+ Add to Collection</button>
                    </div>`;
                }).join('');
            } else {
                resultsDiv.innerHTML = '<p>No books found.</p>';
            }
        } catch (err) {
            resultsDiv.innerHTML = '<p style="color:red;">Error fetching data.</p>';
        }
    },

    addBookFromAPI(title, author) {
        this.addBook({
            title,
            author,
            genre: 'Other',
            status: 'Want to Read',
            favorite: false,
            review: ''
        });
        document.getElementById('apiSearch').value = '';
        document.getElementById('apiResults').innerHTML = '';
        this.showSuccess();
    }
};

// Initialize
window.addEventListener('DOMContentLoaded', () => app.init());
