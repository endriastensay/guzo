// Load shared student profile
async function loadSharedProfile() {
    const profileContainer = document.getElementById('sharedProfile');

    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!token) {
        profileContainer.textContent = 'No sharing token provided.';
        return;
    }

    try {
        const response = await fetch(
            `/api/sharing/profile/${encodeURIComponent(token)}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Could not load profile.');
        }

        profileContainer.innerHTML = `
            <div class="summary-card">
                <h3>${escapeHTML(result.student.name)}</h3>
                <p>Student Achievement Profile</p>
            </div>

            <h2>Approved Activities</h2>
        `;

        if (result.activities.length === 0) {
            profileContainer.innerHTML +=
                '<p>No approved activities available yet.</p>';
            return;
        }

        result.activities.forEach(activity => {
            const card = document.createElement('div');
            card.className = 'summary-card';

            card.innerHTML = `
                <h3>${escapeHTML(activity.title)}</h3>
                <p>${escapeHTML(activity.description)}</p>
                <p><strong>Category:</strong> ${escapeHTML(activity.category)}</p>
                <p><strong>Date:</strong> ${escapeHTML(
                    new Date(activity.activity_date).toLocaleDateString()
                )}</p>
                <p><strong>Status:</strong> Approved</p>
            `;

            profileContainer.appendChild(card);
        });

    } catch (error) {
        profileContainer.textContent = error.message;
    }
}

// Prevent HTML injection
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

loadSharedProfile();