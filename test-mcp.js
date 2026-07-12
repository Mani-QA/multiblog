import { execSync } from 'child_process';

const URL = 'http://localhost:8787/mcp';
const TOKEN = 'testtoken';

async function testMcp() {
  console.log('--- STARTING MCP TOOLS VERIFICATION TESTS ---');

  // Helper to send JSON-RPC request
  const sendRequest = async (method, params = {}) => {
    console.log(`\n>> Testing method: ${method} with params:`, JSON.stringify(params));
    const response = await fetch(URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method,
        params,
        id: Math.floor(Math.random() * 1000)
      })
    });

    const result = await response.json();
    console.log('<< Status:', response.status);
    console.log('<< Response:', JSON.stringify(result, null, 2));
    return result;
  };

  try {
    // 1. List tools
    const listRes = await sendRequest('tools/list');
    if (!listRes.result || !listRes.result.tools) {
      throw new Error('Failed to list tools');
    }

    // 2. Call list_blogs
    const blogsRes = await sendRequest('tools/call', {
      name: 'list_blogs',
      arguments: {}
    });
    const blogs = JSON.parse(blogsRes.result.content[0].text);
    console.log(`Found ${blogs.length} blogs.`);
    if (blogs.length === 0) {
      throw new Error('No blogs found - did you run node seed.js?');
    }
    const blogId = blogs[0].id;

    // 2.1 Call create_blog
    const newDomain = 'mcp-test-blog-' + Date.now() + '.com';
    const createBlogRes = await sendRequest('tools/call', {
      name: 'create_blog',
      arguments: { name: 'MCP Test Blog', domain: newDomain }
    });
    const createBlogObj = JSON.parse(createBlogRes.result.content[0].text);
    console.log('Successfully created test blog with ID:', createBlogObj.blog_id);

    // 2.5 Call list_articles
    const listArticlesRes = await sendRequest('tools/call', {
      name: 'list_articles',
      arguments: { blog_id: blogId }
    });
    const articlesList = JSON.parse(listArticlesRes.result.content[0].text);
    console.log(`Found ${articlesList.length} articles for blog ${blogId}.`);

    // 2.6 Call get_article by slug and blog_id
    if (articlesList.length > 0) {
      const firstArticle = articlesList[0];
      const getRes = await sendRequest('tools/call', {
        name: 'get_article',
        arguments: { slug: firstArticle.slug, blog_id: blogId }
      });
      const getArticleObj = JSON.parse(getRes.result.content[0].text);
      console.log(`Successfully fetched article by slug "${firstArticle.slug}": "${getArticleObj.title}"`);
    }

    // 3. Call create_article
    const articleSlug = 'mcp-test-article-' + Date.now();
    const createRes = await sendRequest('tools/call', {
      name: 'create_article',
      arguments: {
        blog_id: blogId,
        title: 'MCP Verification Article',
        slug: articleSlug,
        markdown_content: '---\ntitle: "MCP Verification Article"\ndescription: "Created via automated MCP tool tests."\ncategory: "Architecture"\nauthor: "Tester"\n---\n\n### This is a test article\n\nVerified successfully!',
        status: 'published'
      }
    });
    const createData = JSON.parse(createRes.result.content[0].text);
    if (!createData.success || !createData.article_id) {
      throw new Error('Failed to create article');
    }
    const articleId = createData.article_id;

    // 4. Call update_article
    const updateRes = await sendRequest('tools/call', {
      name: 'update_article',
      arguments: {
        article_id: articleId,
        markdown_content: '---\ntitle: "MCP Verification Article (Updated)"\ndescription: "Created and updated via automated MCP tool tests."\ncategory: "Architecture"\nauthor: "Tester"\n---\n\n### This is an updated test article\n\nVerified and updated successfully!',
        title: 'MCP Verification Article (Metadata Updated)',
        status: 'draft'
      }
    });
    const updateData = JSON.parse(updateRes.result.content[0].text);
    if (!updateData.success) {
      throw new Error('Failed to update article');
    }

    // 4.5 Verify the updates using get_article
    const verifyGetRes = await sendRequest('tools/call', {
      name: 'get_article',
      arguments: {
        article_id: articleId
      }
    });
    const verifyGetObj = JSON.parse(verifyGetRes.result.content[0].text);
    if (verifyGetObj.title !== 'MCP Verification Article (Metadata Updated)') {
      throw new Error('Title update was not saved in DB!');
    }
    if (verifyGetObj.status !== 'draft') {
      throw new Error('Status update was not saved in DB!');
    }
    console.log('Successfully verified title and status updates via get_article!');

    // 5. Call upload_image
    // 1x1 transparent PNG in base64
    const base64Png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const uploadRes = await sendRequest('tools/call', {
      name: 'upload_image',
      arguments: {
        blog_id: blogId,
        filename: 'test_pixel.png',
        base64_data: base64Png
      }
    });
    const imageUrl = uploadRes.result.content[0].text;
    console.log('Uploaded image URL:', imageUrl);
    if (!imageUrl.startsWith('/images/')) {
      throw new Error('Invalid image URL returned');
    }

    console.log('\n--- ALL MCP TOOLS VERIFICATION TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('\n!!! MCP TOOLS VERIFICATION TEST FAILED !!!');
    console.error(error);
    process.exit(1);
  }
}

testMcp();
