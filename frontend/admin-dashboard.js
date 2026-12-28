
// Store the logged-in administrator's ID
let administratorId = null;

// Get current administrator information
async function getCurrentAdministrator() {
    try {
        const response = await fetch('/api/auth/me');

        if (!response.ok) {
            window.location.href = '/';
            return false;
        }

        const result = await response.json();

        if (!result.user || result.user.role !== 'Administrator') {
            window.location.href = '/';
            return false;
        }

        administratorId = Number(result.user.id);

        return true;

    } catch (error) {
        console.error('Administrator identification error:', error);
        alert('Could not identify administrator.');
        return false;
    }
}

// Return current administrator ID
function currentUserId() {
    return administratorId;
}

// Display API response message safely
async function getResponseMessage(response) {
    try {
        const result = await response.json();
        return result.message || 'Operation completed.';
    } catch (error) {
        return response.ok
            ? 'Operation completed successfully.'
            : 'The operation could not be completed.';
    }
}

// Load administrator dashboard information
async function loadDashboard() {
    try {
        const response = await fetch('/api/admin/dashboard');

        if (!response.ok) {
            throw new Error('Could not load dashboard.');
        }

        const result = await response.json();

        document.getElementById('totalUsers').textContent =
            result.totalUsers;

        document.getElementById('totalStudents').textContent =
            result.totalStudents;

        document.getElementById('totalVerifiers').textContent =
            result.totalVerifiers;

        displayUsers(result.users);

    } catch (error) {
        console.error('Dashboard error:', error);

        document.getElementById('userList').textContent =
            'Could not load user information.';
    }
}

// Display registered users
function displayUsers(users) {
    const userList = document.getElementById('userList');

    userList.innerHTML = '';

    if (!users || users.length === 0) {
        userList.textContent = 'No users found.';
        return;
    }

    users.forEach(user => {
        const card = document.createElement('div');
        card.className = 'summary-card';

        const isCurrentUser =
            Number(user.id) === currentUserId();
        console.log(
    'Account ID:', user.id,
    'Administrator ID:', currentUserId(),
    'Disabled:', isCurrentUser
    );
        card.innerHTML = `
            <h3>${escapeHTML(user.name)}</h3>
            <p><strong>Email:</strong> ${escapeHTML(user.email)}</p>
            <p><strong>Role:</strong> ${escapeHTML(user.role)}</p>
            <p><strong>Status:</strong> ${escapeHTML(user.status)}</p>
        `;

        // Activate or deactivate account
        const statusButton = document.createElement('button');

        statusButton.textContent = user.status === 'Active'
            ? 'Deactivate Account'
            : 'Activate Account';

        statusButton.disabled = isCurrentUser;

        if (isCurrentUser) {
            statusButton.title =
                'You cannot deactivate your own account.';
        }

        statusButton.addEventListener('click', async () => {
            const newStatus = user.status === 'Active'
                ? 'Deactivated'
                : 'Active';

            await updateUserStatus(user.id, newStatus);
        });

        card.appendChild(statusButton);

        // Select user role
        const roleSelect = document.createElement('select');

        ['Student', 'Verifier', 'Administrator'].forEach(role => {
            const option = document.createElement('option');

            option.value = role;
            option.textContent = role;

            if (user.role === role) {
                option.selected = true;
            }

            roleSelect.appendChild(option);
        });

        roleSelect.disabled = isCurrentUser;

        // Update role button
        const roleButton = document.createElement('button');

        roleButton.textContent = 'Update Role';
        roleButton.disabled = isCurrentUser;

        roleButton.addEventListener('click', async () => {
            await updateUserRole(user.id, roleSelect.value);
        });

        card.appendChild(roleSelect);
        card.appendChild(roleButton);

        userList.appendChild(card);
    });
}

// Activate or deactivate a user
async function updateUserStatus(userId, newStatus) {
    const confirmation = confirm(
        `Are you sure you want to set this account to ${newStatus}?`
    );

    if (!confirmation) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        const message = await getResponseMessage(response);

        alert(message);

        await loadDashboard();

    } catch (error) {
        console.error('User status update error:', error);

        alert('Could not update user account.');

        await loadDashboard();
    }
}

// Change a user's role
async function updateUserRole(userId, newRole) {
    const confirmation = confirm(
        `Are you sure you want to change this user's role to ${newRole}?`
    );

    if (!confirmation) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}/role`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ role: newRole })
        });

        const message = await getResponseMessage(response);

        alert(message);

        await loadDashboard();

    } catch (error) {
        console.error('Role update error:', error);

        alert('Could not update user role.');

        await loadDashboard();
    }
}

// Load activity categories
async function loadCategories() {
    const categoryList = document.getElementById('categoryList');

    try {
        const response = await fetch('/api/admin/categories');

        if (!response.ok) {
            throw new Error('Could not load categories.');
        }

        const result = await response.json();

        displayCategories(result.categories);

    } catch (error) {
        console.error('Category loading error:', error);

        categoryList.textContent = 'Could not load categories.';
    }
}

// Display categories
function displayCategories(categories) {
    const categoryList = document.getElementById('categoryList');

    categoryList.innerHTML = '';

    if (!categories || categories.length === 0) {
        categoryList.textContent = 'No categories found.';
        return;
    }

    categories.forEach(category => {
        const item = document.createElement('div');
        item.className = 'summary-card';

        const name = document.createElement('p');
        name.textContent = category.name;

        // Edit category
        const editButton = document.createElement('button');

        editButton.textContent = 'Edit';

        editButton.addEventListener('click', () => {
            editCategory(category.id, category.name);
        });

        // Delete category
        const deleteButton = document.createElement('button');

        deleteButton.textContent = 'Delete';

        deleteButton.addEventListener('click', () => {
            deleteCategory(category.id, category.name);
        });

        item.appendChild(name);
        item.appendChild(editButton);
        item.appendChild(deleteButton);

        categoryList.appendChild(item);
    });
}

// Add a new category
document.getElementById('categoryForm').addEventListener(
    'submit',
    async event => {
        event.preventDefault();

        const categoryName =
            document.getElementById('categoryName').value.trim();

        if (!categoryName) {
            alert('Please enter a category name.');
            return;
        }

        const submitButton = event.target.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
        }

        try {
            const response = await fetch('/api/admin/categories', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name: categoryName })
            });

            const message = await getResponseMessage(response);

            alert(message);

            if (response.ok) {
                event.target.reset();
                await loadCategories();
            }

        } catch (error) {
            console.error('Category creation error:', error);

            alert('Could not add category.');

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    }
);

// Edit a category
async function editCategory(categoryId, oldName) {
    const newName = prompt(
        'Enter the new category name:',
        oldName
    );

    if (newName === null || !newName.trim()) {
        return;
    }

    try {
        const response = await fetch(
            `/api/admin/categories/${categoryId}`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name: newName.trim() })
            }
        );

        const message = await getResponseMessage(response);

        alert(message);

        if (response.ok) {
            await loadCategories();
        }

    } catch (error) {
        console.error('Category editing error:', error);

        alert('Could not edit category.');
    }
}

// Delete a category
async function deleteCategory(categoryId, categoryName) {
    const confirmation = confirm(
        `Are you sure you want to delete "${categoryName}"?`
    );

    if (!confirmation) {
        return;
    }

    try {
        const response = await fetch(
            `/api/admin/categories/${categoryId}`,
            {
                method: 'DELETE'
            }
        );

        const message = await getResponseMessage(response);

        alert(message);

        if (response.ok) {
            await loadCategories();
        }

    } catch (error) {
        console.error('Category deletion error:', error);

        alert('Could not delete category.');
    }
}

// Logout administrator
document.getElementById('logoutBtn').addEventListener(
    'click',
    async () => {
        try {
            await fetch('/api/auth/logout', {
                method: 'POST'
            });

        } catch (error) {
            console.error('Logout error:', error);

        } finally {
            window.location.href = '/';
        }
    }
);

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

// Initialize administrator dashboard
async function initializeDashboard() {
    const isAdministrator = await getCurrentAdministrator();

    if (!isAdministrator) {
        return;
    }

    await loadDashboard();
    await loadCategories();
}

// Start dashboard
initializeDashboard();