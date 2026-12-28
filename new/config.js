// The team's Firebase project, the same one the current site uses. These values are public by design;
// what people may read or change is decided by firestore.rules.
const CONFIG = {
  demo: false,
  // the newest videos of the two channels, kept by .github/youtube.mjs; it can be read from any address of the site
  videos: 'https://raw.githubusercontent.com/asfsocialmediabd-tech/asf-dawah-media/youtube-data/channels.json',
  // every video the first of them published since the end of November 2026, for Published Work, kept by .github/published.mjs
  published: 'https://raw.githubusercontent.com/asfsocialmediabd-tech/asf-dawah-media/youtube-data/published.json',
  firebase: {
    apiKey: 'AIzaSyBT9cdbTFwa_ZvpUkpz7InFyMqCC4qhc0c',
    authDomain: 'asf-dawah-media.firebaseapp.com',
    projectId: 'asf-dawah-media',
    storageBucket: 'asf-dawah-media.firebasestorage.app',
    messagingSenderId: '480459742534',
    appId: '1:480459742534:web:487c32f5800f588fb65947'
  }
};
