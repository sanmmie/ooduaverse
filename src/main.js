import './style.css';

const apiKey = import.meta.env.VITE_API_KEY;

if (!apiKey) {
  throw new Error("API_KEY environment variable is not set");
}

// Display API key for testing (remove in production)
document.getElementById('apiKeyDisplay').textContent = `API_KEY: ${apiKey}`;

console.log("Your API key:", apiKey);
