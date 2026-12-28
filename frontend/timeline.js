// Load student achievement timeline
async function loadTimeline() {
    const timelineList = document.getElementById('timelineList');

    try {
        const response = await fetch('/api/activities/my-activities');

        if (!response.ok) {
            window.location.href = '/';
            return;
        }

        const result = await response.json();

        // Show approved activities only
        const approvedActivities = result.activities
            .filter(activity => activity.status === 'Approved')
            .sort((a, b) =>
                new Date(b.activity_date) - new Date(a.activity_date)
            );

        if (approvedActivities.length === 0) {
            timelineList.innerHTML = `
                <p>No approved achievements yet.</p>
                <p>Your approved activities will appear here.</p>
            `;
            return;
        }

        timelineList.innerHTML = '<h2>My Achievements</h2>';

        approvedActivities.forEach(activity => {
            const item = document.createElement('div');

            item.className = 'summary-card';

            item.innerHTML = `
                <h3>${escapeHTML(activity.title)}</h3>
                <p>${escapeHTML(activity.category)}</p>
                <p>${escapeHTML(activity.description)}</p>
                <small>
                    ${new Date(activity.activity_date).toLocaleDateString()}
                </small>
                <p>Status: Approved</p>
            `;

            timelineList.appendChild(item);
        });

    } catch (error) {
        console.error('Timeline error:', error);
        timelineList.textContent = 'Could not load your timeline.';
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

loadTimeline();