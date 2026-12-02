import { NextResponse } from 'next/server';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

/** Public contract for the read-only launch API. */
export async function GET() {
  const spec = {
    openapi: '3.1.0',
    info: {
      title: `${SITE.name} API`,
      version: '1.0.0',
      description:
        'Read-only access to approved product launches. Voting, reviews and submissions require an authenticated session in the web app.',
      contact: { email: SITE.email },
    },
    servers: [{ url: SITE.url }],
    tags: [
      { name: 'Products', description: 'Approved launches' },
    ],
    paths: {
      '/api/v1/products': {
        get: {
          tags: ['Products'],
          summary: 'List approved products',
          description: 'Returns approved launches ordered by lifetime upvotes.',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Free-text search over name, tagline and category.' },
            {name:'offset',in:'query',schema:{type:'integer',minimum:0,default:0},description:'Continue at nextOffset from the previous response.'},
            { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Category slug.' },
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 200, default: 50 },
            },
          ],
          responses: {
            '200': {
              description: 'A list of products.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      site: { type: 'string' },
                      url: { type: 'string', format: 'uri' },
                      count: { type: 'integer' },
                      hasMore:{type:'boolean'},nextOffset:{type:['integer','null']},
                      categories: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            name: { type: 'string' },
                            slug: { type: 'string' },
                            count: { type: 'integer' },
                          },
                        },
                      },
                      products: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/Product' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/md/{slug}': {
        get: {
          tags: ['Products'],
          summary: 'Markdown twin of a product page',
          parameters: [
            { name: 'slug', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': {
              description: 'Markdown document.',
              content: { 'text/markdown': { schema: { type: 'string' } } },
            },
            '404': { description: 'No product with that slug.' },
          },
        },
      },
    },
    components: {
      schemas: {
        Product: {
          type: 'object',
          required: ['id', 'slug', 'name', 'tagline', 'website', 'upvotes', 'url'],
          properties: {
            id: { type: 'string', format: 'uuid' },
            slug: { type: 'string' },
            name: { type: 'string' },
            tagline: { type: 'string' },
            website: { type: 'string', format: 'uri' },
            logoUrl: { type: 'string' },
            pricing: { type: 'string', enum: ['free', 'freemium', 'paid', 'open_source'] },
            categories: { type: 'array', items: { type: 'string' } },
            upvotes: { type: 'integer' },
            reviews: { type: 'integer' },
            rating: { type: ['number','null'],description:'Null when there are no reviews.' },
            description:{type:'string'},platforms:{type:'array',items:{type:'string'}},audience:{type:'array',items:{type:'string'}},useCases:{type:'array',items:{type:'string'}},alternatives:{type:'array',items:{type:'string'}},updatedAt:{type:'string',format:'date-time'},publishedAt:{type:'string',format:'date-time'},source:{type:'string'},startingPrice:{type:['number','null']},currency:{type:['string','null']},
            premium: { type: 'boolean' },
            launchWeek: { type: 'string', example: '2026-W43' },
            url: { type: 'string', format: 'uri' },
            markdown: { type: 'string', format: 'uri' },
          },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400' },
  });
}
