// === STATE & LOCAL STORAGE ===
let notes = JSON.parse(localStorage.getItem('smartNotes')) || [];

function saveNotes() {
    localStorage.setItem('smartNotes', JSON.stringify(notes));
}

// === DOM ELEMENTS ===
const htmlEl = document.documentElement;
const themeToggleBtn = document.getElementById('themeToggleBtn');
const searchInput = document.getElementById('searchInput');
const sortDropdown = document.getElementById('sortDropdown');
const exportBtn = document.getElementById('exportBtn');
const addNoteBtn = document.getElementById('addNoteBtn');
const notesGrid = document.getElementById('notesGrid');

// Note Modal
const noteModal = document.getElementById('noteModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelNoteBtn = document.getElementById('cancelNoteBtn');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const modalTitle = document.getElementById('modalTitle');
const noteIdInput = document.getElementById('noteId');
const noteTitleInput = document.getElementById('noteTitle');
const noteContentInput = document.getElementById('noteContent');
const notePinnedInput = document.getElementById('notePinned');

// Export Modal
const exportModal = document.getElementById('exportModal');
const closeExportModalBtn = document.getElementById('closeExportModalBtn');
const exportJsonBtn = document.getElementById('exportJsonBtn');
const exportTxtBtn = document.getElementById('exportTxtBtn');

// === INITIALIZATION ===
function init() {
    // Theme setup
    const savedTheme = localStorage.getItem('smartNotesTheme') || 'light';
    htmlEl.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    renderNotes();
}

// === THEME TOGGLE ===
themeToggleBtn.addEventListener('click', () => {
    const currentTheme = htmlEl.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    htmlEl.setAttribute('data-theme', newTheme);
    localStorage.setItem('smartNotesTheme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    themeToggleBtn.innerHTML = theme === 'light' 
        ? '<i class="fa-solid fa-moon"></i>' 
        : '<i class="fa-solid fa-sun"></i>';
}

// === MOCK AI FEATURES ===
function generateAIFeatures(content) {
    // Mock Summarization (first sentence or max 50 chars)
    let summary = content.split('.')[0];
    if (summary.length > 50) summary = summary.substring(0, 50) + '...';
    if (!summary) summary = "No content";

    // Mock Tags Extraction
    const commonWords = ['the', 'is', 'at', 'which', 'on', 'and', 'a', 'to', 'in', 'of', 'for', 'it', 'with'];
    const words = content.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 3 && !commonWords.includes(w));
    const uniqueWords = [...new Set(words)];
    const tags = uniqueWords.slice(0, 3); // Take up to 3 'keywords'
    if (tags.length === 0) tags.push('note');

    // Mock Mood Analysis
    const textLower = content.toLowerCase();
    let mood = 'neutral';
    let moodEmoji = '😐';
    
    if (textLower.includes('happy') || textLower.includes('great') || textLower.includes('excited') || textLower.includes('good')) {
        mood = 'happy'; moodEmoji = '😊';
    } else if (textLower.includes('sad') || textLower.includes('bad') || textLower.includes('angry') || textLower.includes('frustrated')) {
        mood = 'sad'; moodEmoji = '😔';
    } else if (textLower.includes('idea') || textLower.includes('think') || textLower.includes('plan')) {
        mood = 'thoughtful'; moodEmoji = '🤔';
    } else if (textLower.includes('urgent') || textLower.includes('important') || textLower.includes('deadline')) {
        mood = 'urgent'; moodEmoji = '🚨';
    }

    return { summary, tags, moodEmoji };
}

// === MODAL LOGIC ===
function openNoteModal(editId = null) {
    noteModal.classList.remove('hidden');
    if (editId) {
        modalTitle.textContent = 'Edit Note';
        const note = notes.find(n => n.id === editId);
        if (note) {
            noteIdInput.value = note.id;
            noteTitleInput.value = note.title;
            noteContentInput.value = note.content;
            notePinnedInput.checked = note.isPinned;
        }
    } else {
        modalTitle.textContent = 'Add Note';
        noteIdInput.value = '';
        noteTitleInput.value = '';
        noteContentInput.value = '';
        notePinnedInput.checked = false;
    }
}

function closeNoteModal() {
    noteModal.classList.add('hidden');
}

addNoteBtn.addEventListener('click', () => openNoteModal());
closeModalBtn.addEventListener('click', closeNoteModal);
cancelNoteBtn.addEventListener('click', closeNoteModal);

// === SAVE NOTE ===
saveNoteBtn.addEventListener('click', () => {
    const title = noteTitleInput.value.trim() || 'Untitled Note';
    const content = noteContentInput.value.trim();
    const isPinned = notePinnedInput.checked;
    const id = noteIdInput.value;

    if (!content && title === 'Untitled Note') {
        alert("Cannot save an empty note.");
        return;
    }

    const { summary, tags, moodEmoji } = generateAIFeatures(content);

    if (id) {
        // Edit existing
        const noteIndex = notes.findIndex(n => n.id === id);
        if (noteIndex !== -1) {
            notes[noteIndex] = {
                ...notes[noteIndex],
                title,
                content,
                isPinned,
                summary,
                tags,
                moodEmoji,
                updatedAt: Date.now()
            };
        }
    } else {
        // Add new
        const newNote = {
            id: Date.now().toString(),
            title,
            content,
            isPinned,
            summary,
            tags,
            moodEmoji,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        notes.push(newNote);
    }

    saveNotes();
    renderNotes();
    closeNoteModal();
});

// === DELETE NOTE ===
function deleteNote(id) {
    if (confirm("Are you sure you want to delete this note?")) {
        notes = notes.filter(n => n.id !== id);
        saveNotes();
        renderNotes();
    }
}

window.editNote = (id) => openNoteModal(id);
window.deleteNote = deleteNote;
window.togglePin = (id) => {
    const note = notes.find(n => n.id === id);
    if(note) {
        note.isPinned = !note.isPinned;
        saveNotes();
        renderNotes();
    }
};

// === RENDER LOGIC ===
function highlightText(text, query) {
    if (!query) return text;
    // Escape regex characters in query
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${safeQuery})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
}

function renderNotes() {
    const searchQuery = searchInput.value.toLowerCase().trim();
    const sortBy = sortDropdown.value;

    // Filter
    let filteredNotes = notes.filter(note => {
        return note.title.toLowerCase().includes(searchQuery) || 
               note.content.toLowerCase().includes(searchQuery) ||
               note.tags.some(tag => tag.toLowerCase().includes(searchQuery));
    });

    // Sort
    filteredNotes.sort((a, b) => {
        // Always pinned first
        if (a.isPinned !== b.isPinned) {
            return a.isPinned ? -1 : 1;
        }
        
        // Then sort by date
        if (sortBy === 'newest') {
            return b.createdAt - a.createdAt;
        } else {
            return a.createdAt - b.createdAt;
        }
    });

    // Render
    notesGrid.innerHTML = '';

    if (filteredNotes.length === 0) {
        notesGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 3rem;">
            <h3>No notes found</h3>
            <p>Try a different search or create a new note.</p>
        </div>`;
        return;
    }

    filteredNotes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'note-card';

        // Markdown Parsing
        const rawHtml = marked.parse(note.content);
        
        // Highlighting
        const highlightedTitle = highlightText(note.title, searchQuery);
        // Highlight raw HTML string (careful with tags, but simple approach here)
        let highlightedHtml = rawHtml;
        if(searchQuery) {
            // Very basic HTML safe highlight - replace text outside of tags
            const regex = new RegExp(`(?<!<[^>]*?)(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
            highlightedHtml = highlightedHtml.replace(regex, '<mark>$1</mark>');
        }

        const dateStr = new Date(note.createdAt).toLocaleDateString();

        card.innerHTML = `
            <div class="note-header">
                <h3 class="note-title">${highlightedTitle}</h3>
                <i class="fa-solid fa-thumbtack pin-icon ${note.isPinned ? 'pinned' : ''}" onclick="togglePin('${note.id}')" title="${note.isPinned ? 'Unpin' : 'Pin'} Note"></i>
            </div>
            <div class="note-content">
                ${highlightedHtml}
            </div>
            <div class="note-meta">
                <div class="note-ai-features">
                    <span class="mood-emoji" title="AI detected mood">${note.moodEmoji}</span>
                    ${note.tags.map(tag => `<span class="tag">#${highlightText(tag, searchQuery)}</span>`).join('')}
                </div>
                <div class="note-footer">
                    <span>${dateStr}</span>
                    <div class="note-actions">
                        <button class="edit-btn" onclick="editNote('${note.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                        <button class="delete-btn" onclick="deleteNote('${note.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            </div>
        `;
        
        notesGrid.appendChild(card);
    });
}

// === EVENT LISTENERS ===
searchInput.addEventListener('input', renderNotes);
sortDropdown.addEventListener('change', renderNotes);

// Export Logic
exportBtn.addEventListener('click', () => {
    exportModal.classList.remove('hidden');
});

closeExportModalBtn.addEventListener('click', () => {
    exportModal.classList.add('hidden');
});

exportJsonBtn.addEventListener('click', () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(notes, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "smart_notes.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    exportModal.classList.add('hidden');
});

exportTxtBtn.addEventListener('click', () => {
    let textContent = "SMART NOTES EXPORT\n\n";
    notes.forEach(note => {
        const dateStr = new Date(note.createdAt).toLocaleString();
        textContent += `--- ${note.title} ---\n`;
        textContent += `Date: ${dateStr}\n`;
        textContent += `Tags: ${note.tags.join(', ')}\n`;
        textContent += `Mood: ${note.moodEmoji}\n\n`;
        textContent += `${note.content}\n\n`;
    });
    
    const dataStr = "data:text/plain;charset=utf-8," + encodeURIComponent(textContent);
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "smart_notes.txt");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    exportModal.classList.add('hidden');
});

// Close modals when clicking outside
window.addEventListener('click', (e) => {
    if (e.target === noteModal) closeNoteModal();
    if (e.target === exportModal) exportModal.classList.add('hidden');
});

// Init
init();
