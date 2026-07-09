// =============================================================================
// BCRYPT SIMULATION – Password hashing without native modules
// In production this would use the real 'bcrypt' npm package on the Node backend.
// This browser-safe version uses a simple but consistent hashing approach
// suitable for academic demonstration purposes.
// =============================================================================

const SALT = 'edulearn$salt$2024$';

// Simple hash using djb2 algorithm (for demo purposes)
function simpleHash(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36) + str.length.toString(36);
}

// Produces a deterministic "hash" suitable for demo storage
function hashSync(password: string): string {
  const salted = SALT + password + SALT;
  const h1 = simpleHash(salted);
  const h2 = simpleHash(h1 + password);
  const h3 = simpleHash(h2 + SALT);
  return `$edu$10$${h1}${h2}${h3}`;
}

// Compare a plain-text password to a stored hash
function compareSync(password: string, hash: string): boolean {
  return hashSync(password) === hash;
}

export default { hashSync, compareSync };
