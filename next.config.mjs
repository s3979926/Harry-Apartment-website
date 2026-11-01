/** @type {import('next').NextConfig} */
const config = {
  // A separate generated directory permits isolated builds when .next is locked.
  distDir: process.env.NEXT_BUILD_DIR || '.next',
};

export default config;
