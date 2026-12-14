import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCvData, CV_DEFAULT_LOCATION, CV_FULL_NAME } from "../src/js/cv/cv.js";
import { buildAtsCvPdfBytes } from "../src/js/cv/pdf-builder.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = { outDir: path.join(ROOT_DIR, "dist", "cv") };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--out" && argv[i + 1]) {
      args.outDir = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    }
  }
  return args;
}

function extractBullets(item) {
  return Object.keys(item || {})
    .filter((key) => /^b\d+$/.test(key))
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
    .map((key) => item[key])
    .filter(Boolean);
}

function extractLinksFromHtml(html) {
  const links = [];
  const linkedinMatch = /href="(https:\/\/(?:www\.)?linkedin\.com\/in\/[^"]+)"/i.exec(html);
  if (linkedinMatch) {
    links.push({ label: "LinkedIn", url: linkedinMatch[1] });
  }
  const githubMatch = /href="(https:\/\/(?:www\.)?github\.com\/haruchanz64)"/i.exec(html);
  if (githubMatch) {
    links.push({ label: "GitHub", url: githubMatch[1] });
  }
  return links;
}

async function loadCvData() {
  const [enRaw, indexHtml] = await Promise.all([
    readFile(path.join(ROOT_DIR, "src", "locales", "en_us.json"), "utf8"),
    readFile(path.join(ROOT_DIR, "index.html"), "utf8"),
  ]);
  const en = JSON.parse(enRaw);

  const experience = Object.keys(en.experience?.items || {})
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => {
      const item = en.experience.items[key];
      return {
        role: item.role || "",
        date: item.date || "",
        company: item.company || "",
        location: item.location || "",
        bullets: extractBullets(item),
      };
    });

  const education = Object.keys(en.education?.items || {})
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => {
      const item = en.education.items[key];
      return {
        degree: item.degree || "",
        major: item.major || "",
        date: item.date || "",
        school: item.school || "",
        location: item.location || "",
        bullets: extractBullets(item),
      };
    });

  const links = extractLinksFromHtml(indexHtml);

  return buildCvData({
    fullName: CV_FULL_NAME,
    location: CV_DEFAULT_LOCATION,
    links,
    experience,
    education,
  });
}

async function main() {
  const { outDir } = parseArgs(process.argv.slice(2));
  const cvData = await loadCvData();
  const pdfBytes = buildAtsCvPdfBytes(cvData);

  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, cvData.filename);
  await writeFile(outPath, pdfBytes);
  console.log(`Exported CV: ${outPath} (${pdfBytes.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
