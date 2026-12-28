const logoutButton = document.getElementById('logoutButton');
const studentName = document.getElementById('studentName');

// Load student information
async function loadStudentInfo() {
    try {
        const response = await fetch('/api/auth/me');

        if (!response.ok) {
            window.location.href = '/';
            return;
        }

        const result = await response.json();
        studentName.textContent = result.user.name;

    } catch (error) {
        alert('Could not load student information.');
    }
}

// Load student activities
async function loadStudentActivities() {
    try {
        const response = await fetch('/api/activities/my-activities');

        if (!response.ok) {
            throw new Error('Could not load activities.');
        }

        const result = await response.json();
        const activities = result.activities;

        const total = activities.length;
        const pending = activities.filter(a => a.status === 'Pending').length;
        const approved = activities.filter(a => a.status === 'Approved').length;
        const rejected = activities.filter(a => a.status === 'Rejected').length;

        const cards = document.querySelectorAll('.summary-card p');

        cards[0].textContent = total;
        cards[1].textContent = pending;
        cards[2].textContent = approved;
        cards[3].textContent = rejected;

        // Display submitted activities
        const list = document.getElementById('myActivitiesList');

        if (activities.length === 0) {
            list.innerHTML = '<p>No activities submitted yet.</p>';
        } else {
            list.innerHTML = '';

            activities.forEach(activity => {
                const item = document.createElement('div');

                item.className = 'summary-card';

                item.innerHTML = `
                    <h3>${escapeHTML(activity.title)}</h3>
                    <p>Category: ${escapeHTML(activity.category)}</p>
                    <p>Status: ${escapeHTML(activity.status)}</p>
                    <p>Date: ${escapeHTML(activity.activity_date)}</p>

                    ${activity.evidence_id ? `
                        <p>
                            <a href="/api/activities/evidence/${activity.evidence_id}"
                               target="_blank">View Evidence</a>
                        </p>
                    ` : '<p>No evidence uploaded.</p>'}

                    ${activity.status === 'Pending' && activity.evidence_id ? `
                        <label>Select replacement file:</label>
                        <input type="file"
                               id="file-${activity.evidence_id}"
                               accept=".pdf,.jpg,.jpeg,.png">

                        <button type="button"
                                onclick="replaceEvidence(${activity.evidence_id})">
                            Replace File
                        </button>
                    ` : ''}
                `;

                list.appendChild(item);
            });
        }

        // Display recent approved activities
        const recentSection = document.querySelector('.recent-activities');

        const approvedActivities = activities.filter(
            activity => activity.status === 'Approved'
        );

        if (approvedActivities.length === 0) {
            recentSection.innerHTML = `
                <h2>Recent Approved Activities</h2>
                <p>No approved activities yet.</p>
            `;
        } else {
            recentSection.innerHTML = '<h2>Recent Approved Activities</h2>';

            approvedActivities.slice(0, 5).forEach(activity => {
                recentSection.innerHTML += `
                    <div class="summary-card">
                        <h3>${escapeHTML(activity.title)}</h3>
                        <p>${escapeHTML(activity.category)}</p>
                    </div>
                `;
            });
        }

    } catch (error) {
        console.error('Activity loading error:', error);
    }
}

// Replace existing evidence
async function replaceEvidence(evidenceId) {

    const fileInput = document.getElementById(`file-${evidenceId}`);
    const file = fileInput.files[0];

    if (!file) {
        alert('Please select a replacement file.');
        return;
    }

    const formData = new FormData();
    formData.append('evidence', file);

    try {
        const response = await fetch(`/api/activities/evidence/${evidenceId}`, {
            method: 'PUT',
            body: formData
        });

        const result = await response.json();

        alert(result.message);

        if (response.ok) {
            loadStudentActivities();
        }

    } catch (error) {
        alert('Could not replace the file. Please try again.');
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

// Logout
logoutButton.addEventListener('click', async function() {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (response.ok) {
            window.location.href = '/';
        } else {
            alert('Logout failed.');
        }

    } catch (error) {
        alert('Could not connect to the server.');
    }
});

// Load dashboard
loadStudentInfo();
loadStudentActivities();