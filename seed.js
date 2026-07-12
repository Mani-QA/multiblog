import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const DB_NAME = 'multi-tenant-blog-db';
const BUCKET_NAME = 'multi-tenant-blog-r2';
const BLOG_ID = '11111111-1111-1111-1111-111111111111';
const BLOG_NAME = 'QA Blog';
const BLOG_DOMAIN = 'qablog.net';

// Helper: Run command and log output
function runCmd(cmd) {
  console.log(`Running: ${cmd}`);
  try {
    const out = execSync(cmd, { stdio: 'inherit' });
  } catch (err) {
    console.error(`Command failed: ${cmd}`, err.message);
    process.exit(1);
  }
}

// 1. Initialize schema in local D1
console.log('Initializing D1 schema...');
runCmd(`npx.cmd wrangler d1 execute ${DB_NAME} --local --file=schema.sql`);

// 2. Generate seed SQL
console.log('Generating seed.sql...');
let sql = `
-- Seed Blogs
INSERT OR REPLACE INTO blogs (id, domain, name, tagline, categories, author, author_description, hero_image) VALUES ('${BLOG_ID}', '${BLOG_DOMAIN}', '${BLOG_NAME}', 'The Independent Blueprint for Software Quality Assurance, Automation & Performance Engineering', 'Strategy & Architecture, Test Automation, CI/CD Pipelines, Performance Engineering, Exploratory Testing', 'Mani G.', 'Mani is an expert systems architect and performance engineer who specializes in enterprise-grade test automation architectures, CI/CD reliability, and high-performance load testing.', '/images/qa_ai_hero.png');

-- Seed Articles
`;

const blogDir = path.join('..', 'QABlog.net', 'src', 'content', 'blog');
const files = fs.readdirSync(blogDir).filter(f => f.endsWith('.md'));

files.forEach(file => {
  const slug = file.replace('.md', '');
  const filePath = path.join(blogDir, file);
  const content = fs.readFileSync(filePath, 'utf8');

  // Simple title parser from frontmatter
  let title = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const titleMatch = content.match(/title:\s*["']?([^"\n\r']+)["']?/);
  if (titleMatch && titleMatch[1]) {
    title = titleMatch[1];
  }

  // Escape single quotes for SQL insertion
  const escapedContent = content.replace(/'/g, "''");
  const escapedTitle = title.replace(/'/g, "''");
  const publishedAt = Math.floor(Date.now() / 1000);
  const articleId = crypto.randomUUID ? crypto.randomUUID() : 'art-' + Math.random().toString(36).substr(2, 9);

  sql += `INSERT OR REPLACE INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES ('${articleId}', '${BLOG_ID}', '${slug}', '${escapedTitle}', '${escapedContent}', ${publishedAt}, 'published');\n`;
});

fs.writeFileSync('seed.sql', sql, 'utf8');
console.log('seed.sql generated.');

// 3. Execute seed SQL in local D1
console.log('Executing seed.sql in D1...');
runCmd(`npx.cmd wrangler d1 execute ${DB_NAME} --local --file=seed.sql`);

// 4. Upload default images to local R2
console.log('Uploading image files to R2...');
const imagesDir = path.join('..', 'QABlog.net', 'public', 'images');
if (fs.existsSync(imagesDir)) {
  const images = fs.readdirSync(imagesDir);
  images.forEach(img => {
    const ext = path.extname(img).toLowerCase();
    if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'].includes(ext)) {
      const filePath = path.join(imagesDir, img);
      const r2Key = `${BLOG_ID}/${img}`;
      console.log(`Uploading ${img} as key ${r2Key} to R2...`);
      runCmd(`npx.cmd wrangler r2 object put "${BUCKET_NAME}/${r2Key}" --file="${filePath}" --local`);
    }
  });
}

console.log('Seeding completed successfully!');
