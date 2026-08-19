// lib/github.js
// Uses the GitHub Contents API as a lightweight, free, version-controlled
// "database" for the CV's single JSON record.

const OWNER = process.env.GITHUB_OWNER;
const REPO = process.env.GITHUB_REPO;
const FILE_PATH = process.env.GITHUB_DATA_PATH || "data/cv.json";
const TOKEN = process.env.GITHUB_TOKEN;

const API_BASE = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE_PATH}`;

function authHeaders() {
  return {
    Authorization: `token ${TOKEN}`,
    Accept: "application/vnd.github+json",
  };
}

// Reads the current CV JSON (and its git blob sha, needed to update it later).
export async function readCvData() {
  const res = await fetch(API_BASE, { headers: authHeaders(), cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to read CV data from GitHub (${res.status})`);
  }
  const json = await res.json();
  const content = Buffer.from(json.content, "base64").toString("utf-8");
  return { data: JSON.parse(content), sha: json.sha };
}

// Commits an updated CV JSON back to the repo. Every save becomes a git commit,
// so edit history is free and automatic.
export async function writeCvData(newData, sha) {
  const body = {
    message: `Update CV data — ${new Date().toISOString()}`,
    content: Buffer.from(JSON.stringify(newData, null, 2)).toString("base64"),
    sha,
  };
  const res = await fetch(API_BASE, {
    method: "PUT",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to write CV data to GitHub (${res.status}): ${errText}`);
  }
  return res.json();
}
