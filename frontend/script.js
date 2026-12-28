// Get the message area
const message = document.getElementById('message');

// Get both sections
const loginSection = document.getElementById('loginSection');
const registerSection = document.getElementById('registerSection');

// Switch to Registration Form
document.getElementById('showRegister').addEventListener('click', function(event) {
    event.preventDefault();

    loginSection.style.display = 'none';
    registerSection.style.display = 'block';

    message.style.display = 'none';
});

// Switch to Login Form
document.getElementById('showLogin').addEventListener('click', function(event) {
    event.preventDefault();

    registerSection.style.display = 'none';
    loginSection.style.display = 'block';

    message.style.display = 'none';
});

// Handle login form
const loginForm = document.getElementById('loginForm');

loginForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const result = await response.json();

        if (response.ok) {

            if (result.user.role === 'Student') {
                window.location.href = '/dashboard.html';

            } else if (result.user.role === 'Verifier') {
                window.location.href = '/verifier-dashboard.html';

            } else if (result.user.role === 'Administrator') {
                window.location.href = '/admin-dashboard.html';
            }

        } else {
            message.innerHTML = result.message;
            message.style.color = "red";
            message.style.display = "block";
        }

    } catch (error) {
        message.innerHTML = "Could not connect to the server. Please try again.";
        message.style.color = "red";
        message.style.display = "block";
    }
});

// Handle registration form
const registerForm = document.getElementById('registerForm');

registerForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const name = document.getElementById('name').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })
        });

        const result = await response.json();

        message.innerHTML = result.message;
        message.style.color = response.ok ? "green" : "red";
        message.style.display = "block";

        if (response.ok) {
            registerForm.reset();
        }

    } catch (error) {
        message.innerHTML = "Could not connect to the server. Please try again.";
        message.style.color = "red";
        message.style.display = "block";
    }
});