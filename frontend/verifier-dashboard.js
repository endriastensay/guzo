// Get dashboard elements
const logoutButton = document.getElementById('logoutButton');
const verifierName = document.getElementById('verifierName');
const pendingActivities = document.getElementById('pendingActivities');

// Load verifier information
async function loadVerifierInfo() {
    try {
        const response = await fetch('/api/auth/me');

        if (!response.ok) {
            window.location.href = '/';
            return false;
        }

        const result = await response.json();

        if (result.user.role !== 'Verifier') {
            window.location.href = '/';
            return false;
        }

        verifierName.textContent = result.user.name;
        return true;

    } catch (error) {
        alert('Could not load verifier information.');
        return false;
    }
}

// Load pending activities
async function loadPendingActivities() {
    try {
        const response = await fetch('/api/verifications/pending');

        const result = await response.json();

        if (!response.ok) {
            pendingActivities.textContent = result.message;
            return;
        }

        const activities = result.activities;

        if (activities.length === 0) {
            pendingActivities.innerHTML = `
                <p class="empty-message">
                    There are no activities awaiting verification.
                </p>
            `;
            return;
        }

        pendingActivities.innerHTML = '';

        activities.forEach(activity => {
            const activityCard = document.createElement('div');
            activityCard.className = 'summary-card';

            const title = document.createElement('h3');
            title.textContent = activity.title;

            const student = document.createElement('p');
            student.textContent = 'Student: ' + activity.student_name;

            const category = document.createElement('p');
            category.textContent = 'Category: ' + activity.category;

            const description = document.createElement('p');
            description.textContent = activity.description;

            const date = document.createElement('p');
            date.textContent = 'Activity Date: ' + activity.activity_date;

            const approveButton = document.createElement('button');
            approveButton.textContent = 'Approve';
            approveButton.type = 'button';
            approveButton.addEventListener('click', () => {
                makeDecision(activity.id, 'Approved');
            });

            const rejectButton = document.createElement('button');
            rejectButton.textContent = 'Reject';
            rejectButton.type = 'button';
            rejectButton.addEventListener('click', () => {
                makeDecision(activity.id, 'Rejected');
            });

            activityCard.append(
                title,
                student,
                category,
                description,
                date,
                approveButton,
                rejectButton
            );

            pendingActivities.appendChild(activityCard);
        });

    } catch (error) {
        pendingActivities.textContent =
            'Could not load activities. Please try again.';
    }
}

// Approve or reject an activity
async function makeDecision(activityId, decision) {

    let reason = '';

    if (decision === 'Rejected') {
        reason = prompt('Please enter the reason for rejection:');

        if (reason === null || reason.trim() === '') {
            alert('A rejection reason is required.');
            return;
        }
    }

    try {
        const response = await fetch(
            `/api/verifications/${activityId}/decision`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    decision: decision,
                    reason: reason
                })
            }
        );

        const result = await response.json();

        alert(result.message);

        if (response.ok) {
            loadPendingActivities();
        }

    } catch (error) {
        alert('Could not connect to the server.');
    }
}

// Handle verifier logout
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

// Initialize verifier dashboard
async function initializeDashboard() {
    const isVerifier = await loadVerifierInfo();

    if (isVerifier) {
        loadPendingActivities();
    }
}

initializeDashboard();