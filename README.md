# Campus Lost & Found

Students post lost or found items, search them, and get possible matches.
Built with HTML, CSS, JavaScript and Firebase.
## Live Demo
https://t-7154.github.io/Lost-and-Found/

## Screenshots
### Home Feed
![Home Feed](./home.jpg)

### Search & Matching
![Search and Matching](./search.jpg)

### Post Lost or Found Item
![Post Item](./post.jpg)

## Run it
Open `index.html` in a browser. It starts in demo mode.

## Make it shared (Firebase)
1. Create a project at console.firebase.google.com and add a Web app.
2. Copy its config into `config.js`: `const FIREBASE_CONFIG = { ... };`
3. Authentication > Sign-in method: enable Google.
4. Firestore Database: create it, then paste `firestore.rules` into Rules and publish.
5. Run a local server (`python -m http.server`) and open http://localhost:8000.
   Google sign-in does not work from a double-clicked file.

## Put it online
Push to GitHub, import the repo on Vercel or Netlify, then add your site's domain
under Authentication > Settings > Authorized domains.

## Limits
Anyone with a Google account who signs in can see posts and contacts.
To restrict it to your college, check the email domain in the rules.
