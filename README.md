# Life Story Recorder

A simple, guided web application for recording life stories one question at a time. Designed specifically for non-tech-savvy users with large buttons and clear instructions.

## Features

- 📱 **Mobile-friendly**: Works great on iPad and iPhone
- 🎤 **Audio & Video Recording**: Choose between audio-only or video recording
- ☁️ **Cloud Storage**: Multiple free storage options (Supabase, Email, Download)
- 📊 **Progress Tracking**: Shows progress and allows resuming interrupted sessions
- 🎯 **Guided Questions**: Pre-set life story questions, one at a time
- 🤖 **AI Conversations** (Optional): Adaptive AI-powered questions with automatic transcription
- ♿ **Accessible**: Large buttons and text for easy use

## Setup Instructions

### 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project" or select an existing project
3. Follow the setup wizard
4. Enable **Firebase Storage**:
   - Go to "Storage" in the left menu
   - Click "Get Started"
   - Start in test mode (you can secure it later)
   - Choose a location for your storage bucket

### 2. Get Your Firebase Configuration

1. In Firebase Console, click the gear icon ⚙️ next to "Project Overview"
2. Select "Project settings"
3. Scroll down to "Your apps" section
4. Click the web icon `</>` to add a web app
5. Register your app (you can name it "Life Story Recorder")
6. Copy the `firebaseConfig` object

### 3. Configure the App

1. Open `config.js` in this project
2. Replace the placeholder values with your Firebase config:

```javascript
const firebaseConfig = {
    apiKey: "your-actual-api-key",
    authDomain: "your-project-id.firebaseapp.com",
    projectId: "your-project-id",
    storageBucket: "your-project-id.appspot.com",
    messagingSenderId: "your-sender-id",
    appId: "your-app-id"
};
```

### 4. Set Up Firebase Storage Rules (Optional but Recommended)

For better security, update your Firebase Storage rules:

1. Go to Firebase Console → Storage → Rules
2. Replace with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /recordings/{allPaths=**} {
      allow write: if request.resource.size < 100 * 1024 * 1024; // 100MB max
      allow read: if false; // Only you can read via console
    }
  }
}
```

### 5. Host the Application

You have several options:

#### Option A: GitHub Pages (Free & Easy)

1. Create a GitHub repository
2. Upload these files to the repository
3. Go to Settings → Pages
4. Select your branch and folder
5. Your app will be available at `https://yourusername.github.io/repository-name`

#### Option B: Netlify (Free & Easy)

1. Go to [Netlify](https://www.netlify.com/)
2. Drag and drop the folder containing these files
3. Your app will be live instantly!

#### Option C: Your Own Server

Upload the files to any web hosting service.

### 6. Add to iPad Home Screen

1. Open the app in Safari on the iPad
2. Tap the Share button
3. Select "Add to Home Screen"
4. Name it "Life Story" or similar
5. Now it works like a native app!

## AI Conversation Features (Optional)

The app now supports **AI-powered conversational interviews** that make the experience more natural:

- 🤖 **Adaptive Questions**: AI asks follow-up questions based on answers
- 📝 **Automatic Transcription**: Converts speech to text
- 💬 **Natural Flow**: Feels like a conversation, not a form

**Setup:** See `AI_SETUP.md` for detailed instructions.

**Cost:** ~$0.50-$1.00 per complete interview (very affordable!)

## Customizing Questions

### Pre-set Questions (Standard Mode)

Edit the `questions` array in `app.js` to customize the interview questions:

```javascript
const questions = [
    "Your custom question 1",
    "Your custom question 2",
    // ... add more questions
];
```

### AI Questions (AI Mode)

When AI is enabled, questions are generated automatically based on the conversation. You can customize the AI's behavior by editing the `systemPrompt` in the `generateAIQuestion()` function in `app.js`.

## Accessing Recordings

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to "Storage" in the left menu
4. Navigate to the `recordings/` folder
5. Download any recording file

## File Naming

Recordings are automatically named with:
- Question number
- Timestamp
- Format: `question-01_2024-01-15T10-30-00-000Z.webm`

## Troubleshooting

### Recording doesn't work
- Make sure you're using HTTPS (required for microphone access)
- Check browser permissions for microphone/camera
- Try a different browser (Safari on iPad works best)

### Files not uploading
- Check Firebase configuration in `config.js`
- Verify Firebase Storage is enabled
- Check browser console for errors (F12 → Console)

### Can't resume session
- Clear browser cache and try again
- Progress is stored locally, so clearing data will reset progress

## Browser Support

- ✅ Safari (iOS/iPadOS) - Recommended
- ✅ Chrome
- ✅ Firefox
- ✅ Edge
- ⚠️ Older browsers may have limited support

## Privacy & Security

- All recordings are stored in your chosen storage (Supabase/Email/Download)
- Only you have access (with proper security rules)
- No data is shared with third parties
- **API keys are protected:** `config.js` is gitignored and never committed
- See `SECURITY.md` for detailed security information

## Support

If you encounter any issues, check:
1. Browser console for error messages
2. Firebase Console for upload errors
3. Network connectivity
4. Firebase Storage quota/limits

