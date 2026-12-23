export default function manifest() {
  return {
    name: 'Robo English',
    short_name: 'Robo',
    description: 'English from A1 to B2',
    start_url: '/',
    display: 'standalone',
    background_color: '#1E3FD0',
    theme_color: '#1E3FD0',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
