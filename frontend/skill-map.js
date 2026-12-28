// Load skills from approved activities
async function loadSkillMap() {
    const skillList = document.getElementById('skillList');

    try {
        const response = await fetch('/api/activities/my-activities');

        if (!response.ok) {
            window.location.href = '/';
            return;
        }

        const result = await response.json();

        const approvedActivities = result.activities.filter(
            activity => activity.status === 'Approved'
        );

        if (approvedActivities.length === 0) {
            skillList.innerHTML = '<p>No approved activities yet.</p>';
            return;
        }

        const activityIds = approvedActivities.map(activity => activity.id);

        const skillsResponse = await fetch(
            '/api/activities/my-skills'
        );

        if (!skillsResponse.ok) {
            throw new Error('Could not load skills.');
        }

        const skillsResult = await skillsResponse.json();

        if (skillsResult.skills.length === 0) {
            skillList.innerHTML = '<p>No skills associated with approved activities yet.</p>';
            return;
        }

        skillList.innerHTML = '<h2>Skills Developed</h2>';

        skillsResult.skills.forEach(skill => {
            const card = document.createElement('div');
            card.className = 'summary-card';

            card.innerHTML = `
                <h3>${escapeHTML(skill.name)}</h3>
                <p>Developed through: ${escapeHTML(skill.activities)}</p>
            `;

            skillList.appendChild(card);
        });

    } catch (error) {
        console.error('Skill Map error:', error);
        skillList.textContent = 'Could not load your skills.';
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

loadSkillMap();