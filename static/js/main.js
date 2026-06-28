let allNotes = [];
let activeCategory = 'all';
let currentSelectedNote = null;

document.addEventListener('DOMContentLoaded', () => {
    loadReleaseNotes();
});

function loadReleaseNotes() {
    const refreshBtnText = document.getElementById('refreshBtnText');
    const refreshSpinner = document.getElementById('refreshSpinner');
    const statusCount = document.getElementById('statusCount');
    const lastUpdatedTime = document.getElementById('lastUpdatedTime');

    // Activate spinner state
    refreshSpinner.classList.add('spinning');
    refreshBtnText.innerText = 'Refreshing...';
    
    fetch('/api/release-notes')
        .then(res => {
            if (!res.ok) throw new Error('Failed to fetch release notes feed');
            return res.json();
        })
        .then(data => {
            if (data.success) {
                allNotes = data.notes;
                renderNotes();
                
                statusCount.innerText = `${data.count} release notes available`;
                const now = new Date();
                lastUpdatedTime.innerText = `Last checked: ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
            } else {
                statusCount.innerText = 'Error loading feed';
            }
        })
        .catch(err => {
            console.error(err);
            statusCount.innerText = 'Failed to connect to backend';
        })
        .finally(() => {
            setTimeout(() => {
                refreshSpinner.classList.remove('spinning');
                refreshBtnText.innerText = 'Refresh Updates';
            }, 500);
        });
}

function renderNotes() {
    const container = document.getElementById('notesList');
    const searchQuery = document.getElementById('searchInput').value.toLowerCase();

    const filtered = allNotes.filter(note => {
        const matchesSearch = note.date.toLowerCase().includes(searchQuery) ||
                              note.full_snippet.toLowerCase().includes(searchQuery);
        
        let matchesCat = true;
        if (activeCategory !== 'all') {
            matchesCat = note.categories.some(c => c.toLowerCase() === activeCategory.toLowerCase());
        }

        return matchesSearch && matchesCat;
    });

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="card" style="text-align: center; padding: 3rem;">
                <p style="color: var(--text-muted); font-size: 1.1rem;">No release notes matched your search criteria.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map((note, index) => {
        const badgesHtml = note.categories.map(cat => {
            const catLower = cat.toLowerCase();
            let badgeClass = 'general';
            if (catLower.includes('feature')) badgeClass = 'feature';
            else if (catLower.includes('change')) badgeClass = 'change';
            else if (catLower.includes('deprecat')) badgeClass = 'deprecation';
            return `<span class="tag-badge ${badgeClass}">${cat}</span>`;
        }).join(' ');

        return `
            <article class="card">
                <div class="card-header">
                    <div class="card-title-group">
                        <h2 class="card-date">${note.date}</h2>
                        <div class="badge-group">${badgesHtml}</div>
                    </div>
                </div>
                <div class="card-body">
                    ${note.content_html}
                </div>
                <div class="card-footer">
                    <a href="${note.link}" target="_blank" class="official-link">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                        View on Google Cloud Docs
                    </a>
                    <button class="btn btn-tweet" onclick="openTweetModal(${allNotes.indexOf(note)})">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        Tweet Update
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

function filterNotes() {
    renderNotes();
}

function setCategoryFilter(category, btnElement) {
    activeCategory = category;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    btnElement.classList.add('active');
    renderNotes();
}

/* Tweet Modal Logic */
function openTweetModal(index) {
    const note = allNotes[index];
    currentSelectedNote = note;
    
    const textarea = document.getElementById('tweetTextarea');
    const modal = document.getElementById('tweetModal');
    
    // Draft default tweet text
    let draft = `🚀 New BigQuery Update (${note.date}):\n\n${note.snippet}\n\n🔗 ${note.link}\n\n#BigQuery #GoogleCloud`;
    textarea.value = draft;
    
    updateCharCount();
    modal.classList.remove('hidden');
}

function closeTweetModal() {
    document.getElementById('tweetModal').classList.add('hidden');
}

function updateCharCount() {
    const textarea = document.getElementById('tweetTextarea');
    const charCounter = document.getElementById('charCounter');
    const len = textarea.value.length;
    
    charCounter.innerText = `${len} / 280`;
    if (len > 280) {
        charCounter.classList.add('over-limit');
    } else {
        charCounter.classList.remove('over-limit');
    }
}

function appendHashtag(tag) {
    const textarea = document.getElementById('tweetTextarea');
    if (!textarea.value.includes(tag)) {
        textarea.value += ` ${tag}`;
        updateCharCount();
    }
}

function launchTweet() {
    const text = document.getElementById('tweetTextarea').value;
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(tweetUrl, '_blank');
    closeTweetModal();
}
