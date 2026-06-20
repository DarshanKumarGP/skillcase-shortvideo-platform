/**
 * scripts/downloadVideos.js
 *
 * Downloads the 3 provided assignment videos from Google Drive directly
 * into backend/uploads/, then registers each one in the database via
 * POST /videos (so they show up in the feed immediately).
 *
 * USAGE:
 *   1. Open the Google Drive folder link from the assignment.
 *   2. For EACH of the 3 videos, right-click → "Get link" → make sure
 *      sharing is "Anyone with the link" → copy the file's individual
 *      share link (looks like https://drive.google.com/file/d/FILE_ID/view).
 *   3. Paste the 3 FILE_IDs into the VIDEOS array below.
 *   4. Run:  npm run download-videos
 *
 * WHY THIS APPROACH:
 * Google Drive serves small files directly, but for anything above ~25MB
 * (typical for short videos) it first returns an HTML "can't scan this
 * file for viruses" confirmation page instead of the raw file. This
 * script handles both cases: it requests the file, detects the
 * confirmation page if one appears, extracts the confirm token, and
 * re-requests with that token to get the actual binary stream.
 *
 * If a video fails to auto-download (Drive does change this flow
 * occasionally), the fallback is manual: download it yourself in the
 * browser and drop it into backend/uploads/ with the same filename
 * listed below, then re-run this script — it will skip re-downloading
 * existing files and still register them in the DB.
 */

const fs = require("fs");
const path = require("path");
const https = require("https");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const UPLOADS_DIR = path.join(__dirname, "..", "uploads");
const API_BASE = `http://localhost:${process.env.PORT || 5000}`;

// ---------------------------------------------------------------------
// 1) File IDs filled in from the assignment's Google Drive links.
//    fileId = the id segment from the Drive share URL
//             https://drive.google.com/file/d/THIS_PART/view
// ---------------------------------------------------------------------
const VIDEOS = [
  {
    fileId: "10br8y4PPUPzL4BqXEsbuAyn5xCHerHgW",
    filename: "video1.mp4",
    title: "Sample Short 1",
    description: "Provided assignment video #1.",
    category: "general",
  },
  {
    fileId: "18vdJPBYpAPVw8dh5l-rmkPk7Q5yOOJcq",
    filename: "video2.mp4",
    title: "Sample Short 2",
    description: "Provided assignment video #2.",
    category: "general",
  },
  {
    fileId: "11-gONeyX5MujWktOI4FFm4xA2gMKadg2",
    filename: "video3.mp4",
    title: "Sample Short 3",
    description: "Provided assignment video #3.",
    category: "general",
  },
];

// ---------------------------------------------------------------------
// 2) Auth — registration credentials used to obtain a JWT so the script
//    can call the protected POST /videos endpoint. Change if you like;
//    the script will register this user automatically if it doesn't exist.
// ---------------------------------------------------------------------
const UPLOADER_CREDENTIALS = {
  name: "Seed Uploader",
  email: "seed-uploader@example.com",
  password: "seedpassword123",
};

function httpsGetFollowingRedirects(url, cookieJar = "", redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 10) {
      return reject(new Error("Too many redirects while contacting Google Drive."));
    }

    const req = https.get(url, { headers: { Cookie: cookieJar } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const newCookie = res.headers["set-cookie"]
          ? res.headers["set-cookie"].join("; ")
          : cookieJar;
        // Drain the redirect response so the socket is freed before retrying.
        res.resume();
        return resolve(
          httpsGetFollowingRedirects(res.headers.location, newCookie, redirectCount + 1)
        );
      }
      resolve({ res, cookieJar });
    });
    req.on("error", reject);
  });
}

function streamToString(res) {
  return new Promise((resolve, reject) => {
    let data = "";
    res.on("data", (chunk) => (data += chunk));
    res.on("end", () => resolve(data));
    res.on("error", reject);
  });
}

function streamToFile(res, destPath) {
  return new Promise((resolve, reject) => {
    const fileStream = fs.createWriteStream(destPath);
    res.pipe(fileStream);
    fileStream.on("finish", () => resolve());
    fileStream.on("error", reject);
    res.on("error", reject);
  });
}

/**
 * Downloads a single Google Drive file by id, handling the large-file
 * confirmation-page interstitial automatically.
 */
async function downloadDriveFile(fileId, destPath) {
  const directUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;

  let { res, cookieJar } = await httpsGetFollowingRedirects(directUrl);
  const contentType = res.headers["content-type"] || "";

  if (contentType.includes("text/html")) {
    // Large file — Drive returned the confirmation interstitial instead
    // of the binary. Parse out the confirm token and retry.
    const html = await streamToString(res);
    const tokenMatch = html.match(/confirm=([0-9A-Za-z_-]+)/);
    const idMatch = html.match(/id=([0-9A-Za-z_-]+)/);

    if (!tokenMatch) {
      throw new Error(
        `Could not extract confirm token for file ${fileId}. ` +
          `Drive's interstitial format may have changed — download manually ` +
          `and place it at ${destPath}, then re-run this script.`
      );
    }

    const confirmUrl = `https://drive.google.com/uc?export=download&confirm=${tokenMatch[1]}&id=${idMatch ? idMatch[1] : fileId}`;
    const retry = await httpsGetFollowingRedirects(confirmUrl, cookieJar);
    res = retry.res;

    // After following the confirm link, Drive should now stream the
    // actual video. If it's STILL html, something is wrong (bad id,
    // permissions not public, quota exceeded, etc.) — fail loudly
    // instead of silently saving an HTML page as a ".mp4" file.
    const retryContentType = res.headers["content-type"] || "";
    if (retryContentType.includes("text/html")) {
      throw new Error(
        `Drive returned a page instead of the video for file ${fileId}. ` +
          `Check that the file's sharing is set to "Anyone with the link", ` +
          `then download it manually and place it at ${destPath}.`
      );
    }
  }

  await streamToFile(res, destPath);
}

async function apiRequest(endpoint, method, body, token) {
  const fetchFn = global.fetch; // Node 18+ has fetch built in
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetchFn(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

/**
 * Logs in with the seed uploader account, registering it first if needed.
 */
async function getUploaderToken() {
  const loginRes = await apiRequest("/auth/login", "POST", {
    email: UPLOADER_CREDENTIALS.email,
    password: UPLOADER_CREDENTIALS.password,
  });

  if (loginRes.status === 200) {
    return loginRes.data.data.token;
  }

  console.log("Seed uploader not found — registering...");
  const registerRes = await apiRequest("/auth/register", "POST", UPLOADER_CREDENTIALS);

  if (registerRes.status !== 201) {
    throw new Error(
      `Failed to register seed uploader: ${JSON.stringify(registerRes.data)}`
    );
  }

  return registerRes.data.data.token;
}

async function main() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const unfilled = VIDEOS.filter((v) => v.fileId.startsWith("PASTE_"));
  if (unfilled.length > 0) {
    console.error(
      "❌ Please fill in the real Google Drive file IDs in scripts/downloadVideos.js " +
        "(see the VIDEOS array) before running this script."
    );
    process.exit(1);
  }

  console.log("Step 1/2: Downloading videos from Google Drive...");
  for (const video of VIDEOS) {
    const destPath = path.join(UPLOADS_DIR, video.filename);

    if (fs.existsSync(destPath)) {
      console.log(`  ⏭  ${video.filename} already exists locally, skipping download.`);
      continue;
    }

    console.log(`  ⬇  Downloading ${video.filename} (fileId: ${video.fileId})...`);
    try {
      await downloadDriveFile(video.fileId, destPath);

      // Sanity check: a real video file should be at least a few KB.
      // If Drive silently saved an error page, the file will be tiny.
      const stats = fs.statSync(destPath);
      if (stats.size < 10 * 1024) {
        console.warn(
          `  ⚠️  ${video.filename} downloaded but is suspiciously small ` +
            `(${stats.size} bytes). Open it to check it's a real video, not an error page.`
        );
      } else {
        console.log(`  ✅ Saved to uploads/${video.filename} (${(stats.size / (1024 * 1024)).toFixed(1)} MB)`);
      }
    } catch (err) {
      console.error(`  ❌ Failed to download ${video.filename}: ${err.message}`);
      // Remove any partial/broken file so a re-run doesn't skip it thinking it's valid.
      if (fs.existsSync(destPath)) {
        fs.unlinkSync(destPath);
      }
    }
  }

  console.log("\nStep 2/2: Registering videos in the database via the API...");
  console.log("  (Make sure the backend server is already running on", API_BASE, ")");

  try {
    const token = await getUploaderToken();

    for (const video of VIDEOS) {
      const destPath = path.join(UPLOADS_DIR, video.filename);
      if (!fs.existsSync(destPath)) {
        console.log(`  ⏭  Skipping DB registration for ${video.filename} (file missing).`);
        continue;
      }

      const result = await apiRequest("/videos", "POST", {
        title: video.title,
        description: video.description,
        category: video.category,
        file_path: `/uploads/${video.filename}`,
      }, token);

      if (result.status === 201) {
        console.log(`  ✅ Registered "${video.title}" in the database.`);
      } else {
        console.log(`  ⚠️  Could not register "${video.title}": ${JSON.stringify(result.data)}`);
      }
    }
  } catch (err) {
    console.error("  ❌ Could not reach the API to register videos:", err.message);
    console.error("     Make sure `npm run dev` is running in another terminal, then re-run:");
    console.error("     npm run download-videos");
  }

  console.log("\nDone.");
}

main();