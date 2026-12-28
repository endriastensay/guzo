// Load logged-in user's profile
async function loadProfile() {
    const profileDetails = document.getElementById('profileDetails');

    try {
        const response = await fetch('/api/auth/me');

        if (!response.ok) {
            window.location.href = '/';
            return;
        }

        const result = await response.json();
        const user = result.user;

        profileDetails.innerHTML = `
            <div class="profile-information-card">
                <h3>Personal Information</h3>

                <div class="profile-detail">
                    <span>Name</span>
                    <strong>${escapeHTML(user.name)}</strong>
                </div>

                <div class="profile-detail">
                    <span>Email</span>
                    <strong>${escapeHTML(user.email)}</strong>
                </div>

                <div class="profile-detail">
                    <span>Role</span>
                    <strong>${escapeHTML(user.role)}</strong>
                </div>
            </div>
        `;

    } catch (error) {
        console.error('Profile error:', error);
        profileDetails.textContent = 'Could not load your profile.';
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

// Generate a profile sharing link
document.getElementById('shareProfileBtn').addEventListener('click', async () => {
    const button = document.getElementById('shareProfileBtn');
    const resultDiv = document.getElementById('shareLinkResult');

    button.disabled = true;
    resultDiv.textContent = 'Generating link...';

    try {
        const response = await fetch('/api/sharing/create', {
            method: 'POST'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Could not generate link.');
        }

        resultDiv.innerHTML = `
            <p>Share link created successfully!</p>
            <input type="text" value="${escapeHTML(result.shareUrl)}" readonly>
        `;

    } catch (error) {
        resultDiv.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

// Revoke active profile sharing links
document.getElementById('revokeShareBtn').addEventListener('click', async () => {
    const confirmed = confirm(
        'Are you sure you want to revoke all active sharing links?'
    );

    if (!confirmed) {
        return;
    }

    const resultDiv = document.getElementById('shareLinkResult');

    try {
        const response = await fetch('/api/sharing/revoke', {
            method: 'POST'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Could not revoke links.');
        }

        resultDiv.textContent = result.message;

    } catch (error) {
        resultDiv.textContent = error.message;
    }
});

loadProfile();