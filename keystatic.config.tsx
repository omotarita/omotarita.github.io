import { config, collection, fields } from '@keystatic/core';
import { block } from '@keystatic/core/content-components';

// Local (file) storage in dev; GitHub storage in production so edits made on the
// live site are committed to the repo (which triggers a rebuild/deploy).
const isProd = process.env.NODE_ENV === 'production';

export default config({
  storage: isProd
    ? { kind: 'github', repo: { owner: 'omotarita', name: 'omotarita.github.io' } }
    : { kind: 'local' },

  collections: {
    posts: collection({
      label: 'Blog posts',
      slugField: 'title',
      path: 'src/content/posts/*/',
      format: { contentField: 'content' },
      entryLayout: 'content',
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
        category: fields.text({ label: 'Category' }),
        description: fields.text({
          label: 'Card description',
          description: 'Short summary used for meta description / cards.',
          multiline: true,
        }),
        featuredImage: fields.image({
          label: 'Featured image',
          directory: 'public/images/posts',
          publicPath: '/images/posts/',
        }),
        hoverImages: fields.array(
          fields.object({
            key: fields.text({ label: 'Key' }),
            image: fields.image({
              label: 'Image',
              directory: 'public/images/posts',
              publicPath: '/images/posts/',
            }),
          }),
          { label: 'Hover images', itemLabel: (p) => p.fields.key.value || 'Hover image' }
        ),
        content: fields.mdx({
          label: 'Content',
          extension: 'mdx',
          options: {
            image: { directory: 'public/images/posts', publicPath: '/images/posts/' },
          },
          components: {
            LiveCode: block({
              label: 'Live code (runs in the post)',
              schema: {
                language: fields.select({
                  label: 'Language',
                  options: [
                    { label: 'HTML', value: 'html' },
                    { label: 'JSX (React)', value: 'jsx' },
                  ],
                  defaultValue: 'html',
                }),
                code: fields.text({ label: 'Code', multiline: true }),
                editable: fields.checkbox({
                  label: 'Let readers edit the code',
                  defaultValue: true,
                }),
              },
            }),
          },
        }),
      },
    }),
  },
});
