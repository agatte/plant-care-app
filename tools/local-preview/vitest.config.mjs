import config from '../../frontend/vitest.config.js'

const url = process.env.SAMPLE_ORIGIN
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(url)) throw new Error('Run through the local preview check')

export default {
  ...config,
  envFile: false,
  define: { 'import.meta.env.VITE_API_URL': '""' },
  test: {
    ...config.test,
    include: ['src/tests/localPreview.flow.jsx'],
    environmentOptions: { jsdom: { url } },
  },
}
