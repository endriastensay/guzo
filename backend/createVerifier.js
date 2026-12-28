const bcrypt = require('bcrypt');
const db = require('./db');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function createVerifier() {
    rl.question('Enter verifier name: ', async (name) => {
        rl.question('Enter verifier email: ', async (email) => {
            rl.question('Enter verifier password: ', async (password) => {

                try {
                    if (!name || !email || !password) {
                        console.log('All fields are required.');
                        return;
                    }

                    const [existing] = await db.promise().query(
                        'SELECT id FROM users WHERE email = ?',
                        [email]
                    );

                    if (existing.length > 0) {
                        console.log('This email is already registered.');
                        return;
                    }

                    const passwordHash = await bcrypt.hash(password, 12);

                    await db.promise().query(
                        `INSERT INTO users
                        (name, email, password_hash, role, status)
                        VALUES (?, ?, ?, 'Verifier', 'Active')`,
                        [name, email, passwordHash]
                    );

                    console.log('Verifier account created successfully!');

                } catch (error) {
                    console.error('Error:', error.message);

                } finally {
                    rl.close();
                    db.end();
                }
            });
        });
    });
}

createVerifier();