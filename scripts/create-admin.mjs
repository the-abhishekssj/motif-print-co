import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

const ENV_LOCAL_PATH = path.join(process.cwd(), '.env.local');

function ask(rl, promptText) {
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => resolve(answer.trim()));
  });
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log('\nMotif Print Co. — Studio Admin Account Setup');
    console.log('This writes hashed credentials strictly to your local .env.local (ignored by Git).\n');

    const email = await ask(rl, 'Admin Email (e.g. you@motifprint.co): ');
    if (!email || !email.includes('@')) {
      console.error('Error: Please provide a valid email address.');
      process.exit(1);
    }

    const password = await ask(rl, 'Choose Password (min 8 characters): ');
    if (!password || password.length < 8) {
      console.error('Error: Password must be at least 8 characters long.');
      process.exit(1);
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const passwordHash = `${salt}:${hash}`;
    const sessionSecret = crypto.randomBytes(32).toString('hex');

    let existing = '';
    if (fs.existsSync(ENV_LOCAL_PATH)) {
      existing = fs.readFileSync(ENV_LOCAL_PATH, 'utf8');
    }

    const lines = existing
      .split(/\r?\n/)
      .filter(
        (line) =>
          line.trim() !== '' &&
          !line.startsWith('STUDIO_ADMIN_EMAIL=') &&
          !line.startsWith('STUDIO_ADMIN_PASSWORD_HASH=') &&
          !line.startsWith('STUDIO_ADMIN_PASSWORD=') &&
          !line.startsWith('ADMIN_SESSION_SECRET='),
      );

    lines.push(`STUDIO_ADMIN_EMAIL=${email.toLowerCase()}`);
    lines.push(`STUDIO_ADMIN_PASSWORD_HASH=${passwordHash}`);
    lines.push(`ADMIN_SESSION_SECRET=${sessionSecret}`);

    fs.writeFileSync(ENV_LOCAL_PATH, `${lines.join('\n')}\n`, 'utf8');
    console.log('\nSaved studio credentials to .env.local.');
    console.log('Restart your dev server (`npm run dev`) and sign in at /admin.\n');
  } finally {
    rl.close();
  }
}

main();
