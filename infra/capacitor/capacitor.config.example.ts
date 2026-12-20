// Example configuration ONLY — @capacitor/cli is intentionally NOT installed in web package.json
const config = {
  appId: 'live.qurankareem.app',
  appName: 'القرآن الكريم مباشر',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  plugins: {
    SplashScreen: {
      backgroundColor: '#0E0D0A',
      launchAutoHide: true,
    },
  },
};

export default config;
