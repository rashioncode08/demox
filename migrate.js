const pool = require('./db');

const migrate = async () => {
  const usersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) NOT NULL,
      team_name VARCHAR(255) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      UNIQUE(email, team_name)
    );
  `;

  const submissionsTable = `
    CREATE TABLE IF NOT EXISTS submissions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) NOT NULL,
      team_name VARCHAR(255) NOT NULL,
      github_url TEXT NOT NULL,
      project_description TEXT NOT NULL,
      project_url TEXT,
      tech_stack TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;

  try {
    await pool.query(usersTable);
    console.log('✅ Table "users" created successfully (or already exists).');
    await pool.query(submissionsTable);
    console.log('✅ Table "submissions" created successfully (or already exists).');
  } catch (err) {
    console.error('❌ Error creating tables:', err.message);
  } finally {
    await pool.end();
  }
};

migrate();
