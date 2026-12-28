// Get the activity form
const activityForm = document.getElementById('activityForm');

// Get the message area
const activityMessage = document.getElementById('activityMessage');

// Handle activity submission
activityForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const formData = new FormData();

    formData.append('category', document.getElementById('category').value);
    formData.append('title', document.getElementById('title').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('activityDate', document.getElementById('activityDate').value);

    const evidenceFile = document.getElementById('evidence').files[0];

    if (evidenceFile) {
        formData.append('evidence', evidenceFile);
    }

    try {
        const response = await fetch('/api/activities/submit', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        activityMessage.textContent = result.message;
        activityMessage.style.color = response.ok ? 'green' : 'red';

        if (response.ok) {
            activityForm.reset();
        }

    } catch (error) {
        activityMessage.textContent =
            'Could not connect to the server. Please try again.';
        activityMessage.style.color = 'red';
    }
});